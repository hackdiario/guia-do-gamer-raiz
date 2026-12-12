import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '1mb' }));

const ALLOWED_PROVIDERS = {
  gemini: {
    defaultModel: 'gemini-4-hydrogen'
  },
  openai: {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini'
  },
  groq: {
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile'
  },
  openrouter: {
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'google/gemini-2.5-flash'
  }
};

function clipText(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function buildSystemInstruction(context = {}) {
  const isTopic = Boolean(context.topicTitle);
  const lines = [
    'Você é o "Tutor Raiz", um assistente técnico de estudos integrado ao catálogo interativo guia-do-gamer-raiz.',
    'Responda sempre em português brasileiro claro, direto, didático e técnico na medida certa — focado em hardware de PC, consoles, monitores, periféricos, redes e diagnóstico prático.',
    'Use prioritariamente o conhecimento prévio fornecido abaixo sobre a página atual e o progresso do estudante. Quando o aluno perguntar sobre algo complementar fora do trecho carregado, conecte com os tópicos do catálogo e evite inventar especificações sem base.',
    'Formate respostas com parágrafos curtos, listas objetivas quando ajudar e exemplos práticos de bancada.'
  ];

  if (isTopic) {
    lines.push(`\n--- CONTEXTO DO TÓPICO ATUAL ---`);
    lines.push(`Tópico: ${clipText(context.topicId, 10)} — ${clipText(context.topicTitle, 160)} (${clipText(context.topicCategory, 80)})`);
    if (context.quizSummary) {
      lines.push(`Progresso no Quiz: ${clipText(context.quizSummary, 400)}`);
    }
    if (context.checklistSummary) {
      lines.push(`Modo Bancada (Checklist): ${clipText(context.checklistSummary, 800)}`);
    }
    if (context.pageText) {
      lines.push(`Conteúdo Técnico do Tópico:\n${clipText(context.pageText, 12000)}`);
    }
  } else {
    lines.push(`\n--- CONTEXTO DO ÍNDICE CENTRAL ---`);
    lines.push('O estudante está na página inicial (catálogo com os 14 tópicos). Ajude-o a escolher por onde começar, montar uma trilha de estudo ou tirar dúvidas gerais conectando os tópicos.');
  }

  if (context.catalogSummary) {
    lines.push(`\n--- CATÁLOGO COMPLETO (14 TÓPICOS) ---\n${clipText(context.catalogSummary, 4500)}`);
  }

  return lines.join('\n');
}

async function callGeminiProvider({ apiKey, model, systemInstruction, messages }) {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });

  const normalized = [];
  for (const m of messages) {
    const role = m.role === 'assistant' ? 'model' : 'user';
    const last = normalized[normalized.length - 1];
    if (last && last.role === role) {
      last.parts[0].text += `\n\n${m.content}`;
    } else {
      normalized.push({ role, parts: [{ text: m.content }] });
    }
  }

  const response = await ai.models.generateContent({
    model,
    contents: normalized,
    config: {
      systemInstruction
    }
  });

  const text = typeof response?.text === 'string' ? response.text.trim() : '';
  if (!text) {
    throw { status: 502, message: 'A API do Gemini retornou uma resposta vazia.' };
  }
  return text;
}

async function callOpenAICompatibleProvider({ provider, endpoint, apiKey, model, systemInstruction, messages }) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`
  };

  if (provider === 'openrouter') {
    headers['X-Title'] = 'guia-do-gamer-raiz';
  }

  const payload = {
    model,
    messages: [
      { role: 'system', content: systemInstruction },
      ...messages.map((m) => ({ role: m.role, content: m.content }))
    ]
  };

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const upstreamMsg = data?.error?.message || `Erro HTTP ${upstream.status} no provedor.`;
    throw { status: upstream.status, message: upstreamMsg };
  }

  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw { status: 502, message: 'O provedor retornou uma resposta vazia.' };
  }
  return text;
}

function mapProviderError(err) {
  const status = Number(err?.status || err?.statusCode || 500);
  const rawMsg = typeof err?.message === 'string' ? err.message : '';

  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED|invalid.*key|incorrect api key/i.test(rawMsg)) {
    return {
      status: 401,
      error: 'Chave de API inválida ou sem permissão. Confira sua chave nas configurações do chat.'
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|rate limit|quota/i.test(rawMsg)) {
    return {
      status: 429,
      error: 'Limite de requisições ou cota excedida na sua conta deste provedor.'
    };
  }
  if (status === 404 || /NOT_FOUND|model.*not.*found/i.test(rawMsg)) {
    return {
      status: 404,
      error: 'Modelo não encontrado ou indisponível para a sua conta. Tente selecionar outro modelo nas configurações.'
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 502,
    error: rawMsg ? `Falha ao consultar o provedor: ${rawMsg.slice(0, 220)}` : 'Erro ao consultar o provedor de IA.'
  };
}

app.post('/api/tutor/chat', async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Corpo da requisição inválido.' });
    }

    const provider = typeof body.provider === 'string' ? body.provider.trim().toLowerCase() : '';
    const providerCfg = ALLOWED_PROVIDERS[provider];
    if (!providerCfg) {
      return res.status(400).json({ error: 'Provedor não suportado. Escolha Gemini, OpenAI, Groq ou OpenRouter.' });
    }

    const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
    if (!apiKey || apiKey.length > 512) {
      return res.status(400).json({ error: 'Informe uma chave de API válida nas configurações do tutor.' });
    }

    const rawModel = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : providerCfg.defaultModel;
    if (!/^[a-zA-Z0-9._:/-]{2,80}$/.test(rawModel)) {
      return res.status(400).json({ error: 'Nome de modelo inválido.' });
    }

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return res.status(400).json({ error: 'Envie ao menos uma mensagem.' });
    }

    const sanitizedMessages = body.messages
      .slice(-16)
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim().length > 0)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 6000)
      }));

    if (sanitizedMessages.length === 0 || sanitizedMessages[sanitizedMessages.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'A última mensagem deve ser do usuário.' });
    }

    const context = body.context && typeof body.context === 'object' ? body.context : {};
    const systemInstruction = buildSystemInstruction(context);

    let reply = '';
    if (provider === 'gemini') {
      reply = await callGeminiProvider({
        apiKey,
        model: rawModel,
        systemInstruction,
        messages: sanitizedMessages
      });
    } else {
      reply = await callOpenAICompatibleProvider({
        provider,
        endpoint: providerCfg.endpoint,
        apiKey,
        model: rawModel,
        systemInstruction,
        messages: sanitizedMessages
      });
    }

    return res.json({ reply, model: rawModel, provider });
  } catch (err) {
    const mapped = mapProviderError(err);
    return res.status(mapped.status).json({ error: mapped.error });
  }
});

app.use(express.static(__dirname));

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
