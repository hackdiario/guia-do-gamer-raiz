(() => {
  const SESSION_CONFIG_KEY = "ggr-tutor-config-v1";
  const SESSION_HISTORY_KEY = "ggr-tutor-history-v1";

  const PROVIDER_PRESETS = {
    gemini: {
      label: "Google Gemini",
      defaultModel: "gemini-4-hydrogen",
      models: [
        { value: "gemini-4-hydrogen", label: "gemini-4-hydrogen (Padrão)" },
        { value: "gemini-3.5-flash-lite", label: "gemini-3.5-flash-lite (Rápido)" },
        { value: "gemini-2.5-flash", label: "gemini-2.5-flash (Conta Google AI)" },
        { value: "gemini-2.5-pro", label: "gemini-2.5-pro (Conta Google AI)" }
      ],
      placeholder: "AIza..."
    },
    openai: {
      label: "OpenAI",
      defaultModel: "gpt-4o-mini",
      models: [
        { value: "gpt-4o-mini", label: "gpt-4o-mini (Rápido)" },
        { value: "gpt-4o", label: "gpt-4o" },
        { value: "gpt-4.1-mini", label: "gpt-4.1-mini" }
      ],
      placeholder: "sk-..."
    },
    groq: {
      label: "Groq",
      defaultModel: "llama-3.3-70b-versatile",
      models: [
        { value: "llama-3.3-70b-versatile", label: "llama-3.3-70b-versatile" },
        { value: "llama-3.1-8b-instant", label: "llama-3.1-8b-instant" }
      ],
      placeholder: "gsk_..."
    },
    openrouter: {
      label: "OpenRouter",
      defaultModel: "google/gemini-2.5-flash",
      models: [
        { value: "google/gemini-2.5-flash", label: "google/gemini-2.5-flash" },
        { value: "openai/gpt-4o-mini", label: "openai/gpt-4o-mini" },
        { value: "anthropic/claude-3.5-sonnet", label: "anthropic/claude-3.5-sonnet" }
      ],
      placeholder: "sk-or-..."
    }
  };

  const ROBOT_SVG = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="12" y1="2" x2="12" y2="6"></line>
      <circle cx="12" cy="2" r="1"></circle>
      <rect x="4" y="6" width="16" height="12" rx="3"></rect>
      <circle cx="9" cy="11.5" r="1.2" fill="currentColor"></circle>
      <circle cx="15" cy="11.5" r="1.2" fill="currentColor"></circle>
      <path d="M9 15h6"></path>
      <path d="M2 11v2"></path>
      <path d="M22 11v2"></path>
    </svg>`;

  const MINI_ROBOT_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="4" y="6" width="16" height="12" rx="3"></rect>
      <circle cx="9" cy="12" r="1.3" fill="currentColor"></circle>
      <circle cx="15" cy="12" r="1.3" fill="currentColor"></circle>
    </svg>`;

  function readSessionConfig() {
    try {
      const raw = sessionStorage.getItem(SESSION_CONFIG_KEY);
      if (!raw) return { provider: "gemini", model: "gemini-4-hydrogen", apiKey: "" };
      const parsed = JSON.parse(raw);
      return {
        provider: PROVIDER_PRESETS[parsed.provider] ? parsed.provider : "gemini",
        model: typeof parsed.model === "string" && parsed.model.trim() ? parsed.model.trim() : "gemini-4-hydrogen",
        apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : ""
      };
    } catch {
      return { provider: "gemini", model: "gemini-4-hydrogen", apiKey: "" };
    }
  }

  function saveSessionConfig(cfg) {
    try {
      sessionStorage.setItem(SESSION_CONFIG_KEY, JSON.stringify(cfg));
    } catch {
      // ignore storage failure
    }
  }

  function clearSessionConfig() {
    try {
      sessionStorage.removeItem(SESSION_CONFIG_KEY);
    } catch {
      // ignore
    }
  }

  function getContextKey() {
    const core = window.GGRTopicCore;
    const slug = core ? core.getCurrentSlug() : "";
    return slug || "__hub__";
  }

  function readAllHistory() {
    try {
      const raw = sessionStorage.getItem(SESSION_HISTORY_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function readPageHistory(key) {
    const all = readAllHistory();
    return Array.isArray(all[key]) ? all[key] : [];
  }

  function savePageHistory(key, messages) {
    try {
      const all = readAllHistory();
      all[key] = messages.slice(-24);
      sessionStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(all));
    } catch {
      // ignore
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatSafeMarkdown(text) {
    const safe = escapeHtml(text || "");
    const blocks = safe.split(/```([\s\S]*?)```/g);

    return blocks
      .map((part, idx) => {
        if (idx % 2 === 1) {
          return `<pre>${part.trim()}</pre>`;
        }

        const lines = part.split("\n");
        let html = "";
        let inList = false;

        const inlineFormat = (line) =>
          line
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/`([^`]+)`/g, "<code>$1</code>");

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (/^[-*•]\s+/.test(line)) {
            if (!inList) {
              html += "<ul>";
              inList = true;
            }
            html += `<li>${inlineFormat(line.replace(/^[-*•]\s+/, ""))}</li>`;
          } else {
            if (inList) {
              html += "</ul>";
              inList = false;
            }
            if (line.length > 0) {
              html += `<p>${inlineFormat(line)}</p>`;
            }
          }
        }
        if (inList) html += "</ul>";
        return html;
      })
      .join("");
  }

  function extractStudyContext() {
    const core = window.GGRTopicCore;
    const slug = core ? core.getCurrentSlug() : "";
    const catalog = core?.TOPICS_CATALOG || window.GGRTopicsList || [];

    const catalogSummary = catalog
      .map((t) => `${t.id}. ${t.titulo} [${t.categoria}]`)
      .join("\n");

    if (!slug) {
      return {
        isTopic: false,
        topicId: "",
        topicTitle: "",
        topicCategory: "",
        pageText: "",
        quizSummary: "",
        checklistSummary: "",
        catalogSummary
      };
    }

    const topicMeta = catalog.find((t) => t.slug === slug);
    const topicTitle =
      topicMeta?.titulo ||
      document.querySelector(".editorial-header .site-title")?.textContent?.trim() ||
      slug;

    const mainEl = document.querySelector(".topic-main");
    const textChunks = [];
    if (mainEl) {
      const sections = mainEl.querySelectorAll("section[id]");
      sections.forEach((sec) => {
        const id = sec.id;
        if (["sec-quiz", "sec-referencias", "sec-conexoes"].includes(id)) return;

        const clone = sec.cloneNode(true);
        clone.querySelectorAll("canvas, svg, select, input, button, .actions-row, .lab-grid-2").forEach((el) => el.remove());
        const txt = clone.innerText.replace(/\n{3,}/g, "\n\n").trim();
        if (txt) textChunks.push(txt);
      });
    }

    const prog = core ? core.getTopicProgress(slug) : {};
    const quizAnswered = prog.quizAnswers ? Object.keys(prog.quizAnswers).length : 0;
    const quizSummary =
      prog.quizScore !== null && prog.quizTotal > 0
        ? `${prog.quizScore}/${prog.quizTotal} acertos (${quizAnswered} respondidas)`
        : "Ainda não finalizado";

    const checkedCount = prog.checklist ? Object.values(prog.checklist).filter(Boolean).length : 0;
    const checklistSummary = `${checkedCount} itens verificados no Modo Bancada`;

    return {
      isTopic: true,
      topicId: topicMeta?.id || "",
      topicTitle,
      topicCategory: topicMeta?.categoria || "",
      pageText: textChunks.join("\n\n").slice(0, 11500),
      quizSummary,
      checklistSummary,
      catalogSummary
    };
  }

  function init() {
    if (document.getElementById("ggr-tutor-fab")) return;

    const ctxKey = getContextKey();
    const isTopicPage = ctxKey !== "__hub__";

    const fab = document.createElement("button");
    fab.id = "ggr-tutor-fab";
    fab.type = "button";
    fab.className = "ggr-tutor-fab";
    fab.setAttribute("aria-label", "Abrir Tutor de Estudos IA");
    fab.setAttribute("aria-expanded", "false");
    fab.title = "Tutor de Estudos IA";
    fab.innerHTML = `${ROBOT_SVG}<span class="ggr-tutor-fab-dot" id="ggr-tutor-fab-dot"></span>`;

    const dialog = document.createElement("section");
    dialog.id = "ggr-tutor-dialog";
    dialog.className = "ggr-tutor-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-label", "Tutor de Estudos IA");
    dialog.hidden = true;

    const quickPrompts = isTopicPage
      ? [
          "Resuma os pontos principais deste tópico",
          "Explique este assunto com uma analogia simples",
          "Quais erros comuns devo evitar na bancada?"
        ]
      : [
          "Por qual tópico devo começar a estudar?",
          "Como escolher peças sem gargalo?",
          "Qual tópico explica travamentos e tela azul?"
        ];

    dialog.innerHTML = `
      <header class="ggr-tutor-header">
        <div class="ggr-tutor-brand">
          <div class="ggr-tutor-avatar">
            ${ROBOT_SVG}
            <span class="ggr-tutor-avatar-dot" id="ggr-tutor-avatar-dot"></span>
          </div>
          <div class="ggr-tutor-titles">
            <span class="ggr-tutor-title">Tutor Raiz · Estudos</span>
            <span class="ggr-tutor-status" id="ggr-tutor-status">Conecte sua chave LLM</span>
          </div>
        </div>
        <div class="ggr-tutor-header-actions">
          <button type="button" class="ggr-tutor-icon-btn" id="ggr-tutor-gear-btn" title="Configurar Chave LLM" aria-label="Configurar Chave LLM">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </button>
          <button type="button" class="ggr-tutor-icon-btn" id="ggr-tutor-close-btn" title="Fechar" aria-label="Fechar Tutor">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </header>

      <div class="ggr-tutor-context-bar">
        <span class="ggr-tutor-context-label" id="ggr-tutor-ctx-label">Contexto carregado</span>
        <span class="ggr-tutor-context-badge">sessionStorage</span>
      </div>

      <form class="ggr-tutor-config" id="ggr-tutor-config" hidden>
        <div class="ggr-tutor-notice">
          Conecte sua própria conta de LLM. Sua chave fica salva apenas em <code>sessionStorage</code> (é apagada ao fechar a aba/navegador) e o guia envia o contexto técnico da página junto com a sua dúvida.
        </div>

        <div class="ggr-tutor-field">
          <label for="ggr-cfg-provider">Provedor da LLM</label>
          <select id="ggr-cfg-provider">
            <option value="gemini">Google Gemini</option>
            <option value="openai">OpenAI (ChatGPT API)</option>
            <option value="groq">Groq</option>
            <option value="openrouter">OpenRouter</option>
          </select>
        </div>

        <div class="ggr-tutor-field">
          <label for="ggr-cfg-model-select">Modelo Recomendado</label>
          <select id="ggr-cfg-model-select"></select>
        </div>

        <div class="ggr-tutor-field">
          <label for="ggr-cfg-model-custom">Ou digite outro modelo (opcional)</label>
          <input id="ggr-cfg-model-custom" type="text" placeholder="Ex: gemini-2.5-flash ou gpt-4o-mini" autocomplete="off">
        </div>

        <div class="ggr-tutor-field">
          <label for="ggr-cfg-key">Sua Chave de API (API Key)</label>
          <div class="ggr-tutor-key-wrap">
            <input id="ggr-cfg-key" type="password" placeholder="AIza..." autocomplete="off" spellcheck="false">
            <button type="button" class="ggr-tutor-btn-mini" id="ggr-cfg-toggle-vis">Ver</button>
          </div>
        </div>

        <div class="ggr-tutor-config-actions">
          <button type="submit" class="ggr-tutor-btn-primary">Salvar na Sessão &amp; Abrir Chat</button>
          <button type="button" class="ggr-tutor-btn-ghost" id="ggr-cfg-clear">Limpar Chave</button>
        </div>
        <div class="ggr-tutor-config-feedback" id="ggr-cfg-feedback" aria-live="polite"></div>
      </form>

      <div class="ggr-tutor-chat" id="ggr-tutor-chat">
        <div class="ggr-tutor-messages" id="ggr-tutor-messages" role="log" aria-live="polite"></div>

        <div class="ggr-tutor-quick" id="ggr-tutor-quick">
          ${quickPrompts.map((p) => `<button type="button" class="ggr-tutor-chip" data-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join("")}
        </div>

        <div class="ggr-tutor-composer">
          <div class="ggr-tutor-input-row">
            <textarea id="ggr-tutor-input" rows="1" placeholder="Pergunte sobre este tópico..."></textarea>
            <button type="button" class="ggr-tutor-send-btn" id="ggr-tutor-send">Enviar</button>
          </div>
          <div class="ggr-tutor-footer-bar">
            <button type="button" class="ggr-tutor-link-btn" id="ggr-tutor-clear-chat">Limpar conversa</button>
            <button type="button" class="ggr-tutor-link-btn" id="ggr-tutor-open-cfg">Alterar provedor/chave</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(dialog);

    // Elements
    const fabDot = document.getElementById("ggr-tutor-fab-dot");
    const avatarDot = document.getElementById("ggr-tutor-avatar-dot");
    const statusEl = document.getElementById("ggr-tutor-status");
    const ctxLabel = document.getElementById("ggr-tutor-ctx-label");
    const gearBtn = document.getElementById("ggr-tutor-gear-btn");
    const closeBtn = document.getElementById("ggr-tutor-close-btn");

    const configForm = document.getElementById("ggr-tutor-config");
    const providerSel = document.getElementById("ggr-cfg-provider");
    const modelSel = document.getElementById("ggr-cfg-model-select");
    const modelCustom = document.getElementById("ggr-cfg-model-custom");
    const keyInput = document.getElementById("ggr-cfg-key");
    const toggleVisBtn = document.getElementById("ggr-cfg-toggle-vis");
    const clearKeyBtn = document.getElementById("ggr-cfg-clear");
    const cfgFeedback = document.getElementById("ggr-cfg-feedback");

    const chatPane = document.getElementById("ggr-tutor-chat");
    const messagesEl = document.getElementById("ggr-tutor-messages");
    const quickEl = document.getElementById("ggr-tutor-quick");
    const inputEl = document.getElementById("ggr-tutor-input");
    const sendBtn = document.getElementById("ggr-tutor-send");
    const clearChatBtn = document.getElementById("ggr-tutor-clear-chat");
    const openCfgBtn = document.getElementById("ggr-tutor-open-cfg");

    let isOpen = false;
    let showingConfig = false;
    let isBusy = false;
    let messages = readPageHistory(ctxKey);

    function syncModelSelect(provider, selectedModel) {
      const preset = PROVIDER_PRESETS[provider] || PROVIDER_PRESETS.gemini;
      modelSel.innerHTML = preset.models
        .map((m) => `<option value="${escapeHtml(m.value)}">${escapeHtml(m.label)}</option>`)
        .join("");

      const matchesPreset = preset.models.some((m) => m.value === selectedModel);
      if (matchesPreset) {
        modelSel.value = selectedModel;
        modelCustom.value = "";
      } else {
        modelSel.value = preset.defaultModel;
        modelCustom.value = selectedModel || "";
      }
      keyInput.placeholder = preset.placeholder;
    }

    function updateStatusUi() {
      const cfg = readSessionConfig();
      const connected = Boolean(cfg.apiKey.trim());
      const preset = PROVIDER_PRESETS[cfg.provider] || PROVIDER_PRESETS.gemini;

      fabDot.classList.toggle("is-connected", connected);
      avatarDot.classList.toggle("is-connected", connected);
      statusEl.textContent = connected
        ? `Sempre online · ${preset.label}`
        : "Conecte sua chave LLM";

      const ctx = extractStudyContext();
      ctxLabel.textContent = ctx.isTopic
        ? `Contexto: ${ctx.topicId ? ctx.topicId + " · " : ""}${ctx.topicTitle}`
        : "Contexto: Índice Central (14 tópicos)";
    }

    function setView(showConfig) {
      showingConfig = showConfig;
      configForm.hidden = !showConfig;
      chatPane.hidden = showConfig;
      gearBtn.classList.toggle("is-active", showConfig);

      if (showConfig) {
        const cfg = readSessionConfig();
        providerSel.value = cfg.provider;
        syncModelSelect(cfg.provider, cfg.model);
        keyInput.value = cfg.apiKey;
        cfgFeedback.textContent = "";
      }
    }

    function renderMessages() {
      const ctx = extractStudyContext();
      const welcomeText = ctx.isTopic
        ? `Olá! Estou com o conteúdo de **${ctx.topicTitle}** carregado na memória. Pergunte qualquer dúvida teórica, sobre os simuladores ou sobre o Quiz.`
        : "Olá! Estou vendo todo o catálogo dos **14 tópicos** do guia. Quer ajuda para escolher por onde começar ou tirar alguma dúvida de hardware?";

      const all = [{ role: "assistant", content: welcomeText }, ...messages];

      messagesEl.innerHTML = all
        .map((m) => {
          if (m.role === "user") {
            return `
              <div class="ggr-msg-row is-user">
                <div class="ggr-msg-bubble">${formatSafeMarkdown(m.content)}</div>
              </div>`;
          }
          return `
            <div class="ggr-msg-row is-bot ${m.isError ? "is-error" : ""}">
              <span class="ggr-msg-bot-dot" aria-hidden="true">${MINI_ROBOT_SVG}</span>
              <div class="ggr-msg-bubble">${formatSafeMarkdown(m.content)}</div>
            </div>`;
        })
        .join("");

      if (isBusy) {
        messagesEl.innerHTML += `
          <div class="ggr-msg-row is-bot">
            <span class="ggr-msg-bot-dot" aria-hidden="true">${MINI_ROBOT_SVG}</span>
            <div class="ggr-msg-bubble"><p>Analisando o material do guia...</p></div>
          </div>`;
      }

      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function toggleDialog(forceOpen) {
      isOpen = typeof forceOpen === "boolean" ? forceOpen : !isOpen;
      dialog.hidden = !isOpen;
      fab.setAttribute("aria-expanded", String(isOpen));

      if (isOpen) {
        updateStatusUi();
        const cfg = readSessionConfig();
        setView(!cfg.apiKey.trim());
        renderMessages();
        if (!showingConfig) inputEl.focus();
      }
    }

    async function sendMessage(text) {
      const prompt = (text ?? inputEl.value).trim();
      if (!prompt || isBusy) return;

      const cfg = readSessionConfig();
      if (!cfg.apiKey.trim()) {
        setView(true);
        cfgFeedback.textContent = "Informe sua chave de API primeiro para conversar.";
        return;
      }

      inputEl.value = "";
      inputEl.style.height = "auto";
      messages.push({ role: "user", content: prompt });
      savePageHistory(ctxKey, messages);
      isBusy = true;
      sendBtn.disabled = true;
      renderMessages();

      try {
        const res = await fetch("/api/tutor/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: cfg.provider,
            model: cfg.model,
            apiKey: cfg.apiKey,
            context: extractStudyContext(),
            messages: messages.filter((m) => !m.isError).slice(-14)
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Erro HTTP ${res.status}`);
        }

        messages.push({ role: "assistant", content: data.reply });
        savePageHistory(ctxKey, messages);
      } catch (err) {
        messages.push({
          role: "assistant",
          content: err.message || "Não foi possível obter resposta do provedor.",
          isError: true
        });
      } finally {
        isBusy = false;
        sendBtn.disabled = false;
        renderMessages();
      }
    }

    // Bind events
    fab.addEventListener("click", () => toggleDialog());
    closeBtn.addEventListener("click", () => toggleDialog(false));
    gearBtn.addEventListener("click", () => setView(!showingConfig));
    openCfgBtn.addEventListener("click", () => setView(true));

    providerSel.addEventListener("change", () => {
      syncModelSelect(providerSel.value, "");
    });

    toggleVisBtn.addEventListener("click", () => {
      const show = keyInput.type === "password";
      keyInput.type = show ? "text" : "password";
      toggleVisBtn.textContent = show ? "Ocultar" : "Ver";
    });

    configForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const provider = providerSel.value;
      const model = (modelCustom.value.trim() || modelSel.value).trim();
      const apiKey = keyInput.value.trim();

      if (!apiKey) {
        cfgFeedback.textContent = "Digite uma chave de API válida antes de salvar.";
        return;
      }

      saveSessionConfig({ provider, model, apiKey });
      updateStatusUi();
      setView(false);
      renderMessages();
      inputEl.focus();
    });

    clearKeyBtn.addEventListener("click", () => {
      clearSessionConfig();
      keyInput.value = "";
      updateStatusUi();
      cfgFeedback.textContent = "Chave removida da sessão atual.";
    });

    clearChatBtn.addEventListener("click", () => {
      messages = [];
      savePageHistory(ctxKey, messages);
      renderMessages();
    });

    quickEl.addEventListener("click", (e) => {
      const chip = e.target.closest(".ggr-tutor-chip");
      if (!chip) return;
      sendMessage(chip.dataset.prompt);
    });

    sendBtn.addEventListener("click", () => sendMessage());

    inputEl.addEventListener("input", () => {
      inputEl.style.height = "auto";
      inputEl.style.height = `${Math.min(inputEl.scrollHeight, 92)}px`;
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen) toggleDialog(false);
    });

    updateStatusUi();
  }

  window.GGRTutorWidget = { init };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
