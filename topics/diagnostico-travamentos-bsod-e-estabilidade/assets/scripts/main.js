const FALLBACK_CONTENT = {
  isolation: {
    "ctd-bsod": {
      title: "Crash em Jogos (CTD) ou Tela Azul (BSOD)",
      detail:
        "Desative temporariamente overclocks/undervolts, teste a memória (perfil padrão vs. XMP/EXPO e pentes individuais) e verifique Visualizador de Eventos / WHEA para identificar se há erro recorrente de hardware ou driver."
    },
    "uv-tune": {
      title: "Ajuste Seguro de Undervolt / Curva",
      detail:
        "Aplique reduções graduais e teste tanto cargas pesadas quanto transições de baixa carga/idle. Se houver instabilidade ou WHEA, reduza o offset até obter margem segura."
    },
    "power-off": {
      title: "Desligamento Repentino ou Tela Preta Sob Carga",
      detail:
        "Verifique temperaturas de CPU/GPU/VRM, cabos de alimentação bem encaixados e estabilidade da entrega de energia em picos de consumo da GPU."
    }
  },
  xrays: [
    {
      question: "Se um teste de estresse sintético rodar por 10 minutos sem erro, o sistema está 100% livre de instabilidade em jogos?",
      answer:
        "Não. Jogos combinam cargas variáveis de CPU, GPU e RAM, transições rápidas de boost e interações de driver que exigem validação em cenários reais também."
    },
    {
      question: "Alterar tensão, frequência da RAM e curva da GPU ao mesmo tempo facilita achar a causa de um crash?",
      answer:
        "Não. Mudar várias variáveis simultaneamente mascara qual ajuste causou a falha; isole uma mudança por vez."
    },
    {
      question: "Mensagens de erro WHEA podem ocorrer mesmo sem tela azul imediata?",
      answer:
        "Sim. Erros corrigidos de hardware podem aparecer nos logs do sistema antes de evoluírem para travamentos ou crashes visíveis."
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Qual é a prática mais recomendada ao testar undervolt ou overclock de memória?",
      options: [
        "Alterar apenas um parâmetro por vez e validar com testes e verificação de logs/erros",
        "Aplicar vários ajustes extremos de uma só vez e ignorar logs do sistema",
        "Desligar o monitoramento de temperatura durante o teste"
      ],
      correct: 0,
      explanation: "Isolar uma variável por vez permite identificar com precisão o limite de estabilidade de cada componente."
    },
    {
      id: "q2",
      prompt: "O que significa quando um undervolt excessivo causa travamento em carga leve ou transição de clock?",
      options: [
        "A tensão ficou insuficiente para sustentar a frequência no ponto da curva em que o núcleo operava",
        "Que o SSD NVMe atingiu velocidade máxima de leitura",
        "Que o monitor precisa de um cabo HDMI mais curto"
      ],
      correct: 0,
      explanation: "Tensão abaixo do mínimo necessário para o clock/curva atual gera instabilidade elétrica no silício."
    },
    {
      id: "q3",
      prompt: "Qual ferramenta/recurso ajuda a correlacionar falhas do sistema e erros de hardware após um crash?",
      options: [
        "Logs de eventos do sistema (como Visualizador de Eventos / registros de erro de hardware e sensores)",
        "Apenas o ajuste de brilho do papel de parede",
        "A tecla Print Screen"
      ],
      correct: 0,
      explanation: "Logs do sistema e registros de erro de hardware ajudam a rastrear a origem de falhas e instabilidades."
    }
  ],
  references: [
    {
      category: "Estresse e Diagnóstico",
      items: [
        {
          title: "OCCT — System Stability & Stress Testing",
          url: "https://www.ocbase.com/",
          note: "Testes de estresse para CPU, memória, GPU e fonte com detecção de erros."
        },
        {
          title: "HWiNFO64 — Hardware Analysis & Sensor Monitoring",
          url: "https://www.hwinfo.com/",
          note: "Monitoramento de tensões, clocks, temperaturas, throttles e contadores de erro WHEA."
        }
      ]
    }
  ]
};

const DETECTIVE_CASES = [
  {
    title: "Caso 1: Apagão Instantâneo em Jogo Pesado",
    symptom:
      "O jogador abre um jogo 3D exigente com Ray Tracing. Após 3 minutos no menu ou cena pesada, o PC desliga completamente sem tela azul e só liga de novo após tirar/ligar a chave da fonte.",
    clues: {
      logs: "Event Viewer mostra apenas Kernel-Power ID 41 (desligamento inesperado), sem nenhum erro WHEA antes do corte.",
      stress: "CPU isolada no OCCT roda normal; teste combinado Power (CPU+GPU) derruba o PC em 12 segundos.",
      sensors: "Temperatura de CPU em 68°C e GPU em 71°C antes do corte; tensão +12V cai para 11,42V no pico.",
      stock: "Limitar o Power Limit da GPU para 75% elimina os desligamentos imediatamente."
    },
    options: [
      "Desarme de proteção da Fonte (OCP/OPP) por transientes da GPU ou cabo 12V mal encaixado",
      "Memória RAM rodando em Single Channel",
      "Cabo DisplayPort sem suporte a 144 Hz"
    ],
    correct: 0,
    resolution:
      "Corte seco sem BSOD + queda no +12V + falha só no teste combinado de carga aponta para fonte sem margem de transiente ou conector PCIe/12V frouxo."
  },
  {
    title: "Caso 2: Crash para o Desktop (CTD) após Ativar XMP/EXPO",
    symptom:
      "PC novo montado ontem fecha jogos aleatoriamente para a área de trabalho após 15–40 minutos e já deu uma BSOD MEMORY_MANAGEMENT.",
    clues: {
      logs: "Visualizador registra falhas de aplicação (0xc0000005 acesso inválido) e bugcheck MEMORY_MANAGEMENT.",
      stress: "MemTest/TestMem5 aponta 14 erros de leitura em menos de 4 minutos com XMP ativado.",
      sensors: "Temperaturas excelentes (CPU 62°C, GPU 65°C); pentes estavam instalados em A1/B1 em vez de A2/B2.",
      stock: "Desativar XMP (voltando para JEDEC) ou mover pentes para A2/B2 zera todos os erros no TestMem5."
    },
    options: [
      "Pasta térmica seca no processador",
      "Instabilidade do perfil de memória RAM / IMC (ou pentes em slots errados A1/B1)",
      "Bufferbloat no roteador Wi-Fi"
    ],
    correct: 1,
    resolution:
      "Erros no TestMem5 e crashes 0xc0000005 após XMP apontam diretamente para RAM/controlador de memória (frequentemente resolvido usando A2/B2, atualizando BIOS ou subindo levemente VDD/SoC)."
  },
  {
    title: "Caso 3: Tela Azul em Repouso / Baixa Carga",
    symptom:
      "O PC aguenta 1 hora de jogo pesado sem problemas, mas dá BSOD ou reinicia quando o usuário fecha o jogo ou abre apenas o navegador.",
    clues: {
      logs: "Event Viewer aponta erro fatal WHEA-Logger ID 18 (Cache Hierarchy Error / APIC ID 4).",
      stress: "Carga pesada All-Core passa normal, mas teste de alternância leve / Core Cycler falha no núcleo #2.",
      sensors: "Frequência do núcleo #2 tenta dar boost máximo com tensão muito reduzida após offset de -35 mV na curva.",
      stock: "Reduzir o undervolt de -35 mV para -15 mV elimina os erros WHEA ID 18 em repouso."
    },
    options: [
      "Undervolt agressivo insuficiente na transição de baixa carga / boost leve da CPU",
      "SSD NVMe sem dissipador térmico",
      "Taxa de atualização do monitor configurada em 60 Hz"
    ],
    correct: 0,
    resolution:
      "WHEA ID 18 em idle ou carga leve é a assinatura clássica de offset negativo agressivo demais (Curve Optimizer/Vcore): a tensão fica abaixo do mínimo na subida de clock."
  },
  {
    title: "Caso 4: Queda Súbita de FPS + Ventoinha no Máximo",
    symptom:
      "Nos primeiros 5 minutos o jogo roda a 130 FPS liso; depois cai para 55 FPS com travamentos rítmicos e barulho de turbina na GPU.",
    clues: {
      logs: "Nenhum erro WHEA nem crash no Event Viewer; apenas queda brusca de performance.",
      stress: "Nos primeiros 90s de estresse gráfico o clock bate 2650 MHz e depois despenca para 1550 MHz.",
      sensors: "HWiNFO64 marca GPU Temp 76°C, mas GPU Hotspot a 108°C com flag 'Thermal Throttling: Yes'.",
      stock: "Abrir a tampa lateral reduz 4°C, mas o delta entre GPU e Hotspot continua em 32°C (normal seria 12–16°C)."
    },
    options: [
      "Divergência de DNS no roteador",
      "Thermal throttling por Hotspot elevado (pasta térmica bombeada/seca ou mau contato no cooler)",
      "Overdrive do monitor ajustado no nível Médio"
    ],
    correct: 1,
    resolution:
      "Delta acima de 25–30°C entre temperatura média da GPU e Hotspot (batendo 105°C+) derruba o clock de proteção térmica sem gerar crash imediato."
  }
];

function initDetectiveLab() {
  const tabsEl = document.getElementById("det-case-tabs");
  const symptomEl = document.getElementById("det-symptom");
  const toolsEl = document.getElementById("det-tools");
  const cluesEl = document.getElementById("det-clues");
  const verdictsEl = document.getElementById("det-verdicts");
  const feedbackEl = document.getElementById("det-feedback");
  const scoreEl = document.getElementById("det-score");

  if (!tabsEl || !symptomEl || !toolsEl || !cluesEl || !verdictsEl || !feedbackEl) return;

  let activeIdx = 0;
  const revealed = [{}, {}, {}, {}];
  const solved = {};

  function updateScore() {
    const count = Object.values(solved).filter(Boolean).length;
    if (scoreEl) scoreEl.textContent = `Casos resolvidos: ${count}/${DETECTIVE_CASES.length}`;
  }

  function renderCase() {
    const c = DETECTIVE_CASES[activeIdx];
    const rev = revealed[activeIdx];

    tabsEl.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.case) === activeIdx);
    });

    symptomEl.innerHTML = `<strong>${c.title}:</strong> ${c.symptom}`;

    const toolNames = {
      logs: "Event Viewer / WHEA",
      stress: "OCCT / MemTest",
      sensors: "Sensores HWiNFO64",
      stock: "Teste Isolado (1 Variável)"
    };

    const clueKeys = Object.keys(rev).filter((k) => rev[k]);
    if (clueKeys.length === 0) {
      cluesEl.innerHTML = `<div class="clue-item"><strong>Bancada Pronta</strong>Clique nas ferramentas acima para coletar pistas reais deste sintoma antes de escolher a causa raiz.</div>`;
    } else {
      cluesEl.innerHTML = clueKeys
        .map(
          (k) => `
          <div class="clue-item">
            <strong>${toolNames[k]}</strong>
            ${c.clues[k]}
          </div>`
        )
        .join("");
    }

    verdictsEl.innerHTML = c.options
      .map(
        (opt, oIdx) => `
        <button type="button" class="verdict-btn" data-vidx="${oIdx}">${opt}</button>`
      )
      .join("");

    feedbackEl.hidden = true;
    updateScore();
  }

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    activeIdx = Number(btn.dataset.case);
    renderCase();
  });

  toolsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-tool]");
    if (!btn) return;
    revealed[activeIdx][btn.dataset.tool] = true;
    renderCase();
  });

  verdictsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".verdict-btn");
    if (!btn) return;
    const chosen = Number(btn.dataset.vidx);
    const c = DETECTIVE_CASES[activeIdx];
    const isRight = chosen === c.correct;

    verdictsEl.querySelectorAll(".verdict-btn").forEach((b, idx) => {
      b.classList.remove("is-right", "is-wrong");
      if (idx === c.correct) b.classList.add("is-right");
      else if (idx === chosen && !isRight) b.classList.add("is-wrong");
    });

    if (isRight) {
      solved[activeIdx] = true;
      updateScore();
    }

    feedbackEl.hidden = false;
    feedbackEl.innerHTML = `<strong>${isRight ? "Diagnóstico Correto:" : "Quase lá — veja a causa real:"}</strong> ${c.resolution}`;
  });

  renderCase();
}

function initIsolationTabs(isoData) {
  const tabs = document.getElementById("iso-tabs");
  const out = document.getElementById("iso-output");
  if (!tabs || !out) return;

  function render(key) {
    const item = isoData[key];
    if (!item) return;
    out.innerHTML = `<p><strong>${item.title}:</strong> ${item.detail}</p>`;
  }

  tabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    tabs.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    render(btn.dataset.is);
  });

  render("ctd-bsod");
}

function initStabilitySimulator(core) {
  const uvInput = document.getElementById("dbg-uv");
  const uvVal = document.getElementById("dbg-uv-val");
  const ramSel = document.getElementById("dbg-ram");
  const stressSel = document.getElementById("dbg-stress");
  const logSel = document.getElementById("dbg-log");

  const canvas = document.getElementById("dbg-vf-canvas");
  const curveHud = document.getElementById("dbg-curve-hud");
  const metrics = document.getElementById("dbg-metrics");
  const diag = document.getElementById("dbg-diag");

  if (!uvInput || !ramSel || !stressSel || !logSel || !canvas) return;
  const ctx = canvas.getContext("2d");

  function drawVfCurve(uvOffsetMv) {
    const t = core.getThemeColors();
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    const padL = 56;
    const padR = 24;
    const padT = 24;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Frequencies from 1.5 GHz to 5.4 GHz
    const points = [
      { freq: 1.5, stockMv: 760, floorMv: 725 },
      { freq: 2.5, stockMv: 830, floorMv: 790 },
      { freq: 3.5, stockMv: 930, floorMv: 890 },
      { freq: 4.5, stockMv: 1090, floorMv: 1045 },
      { freq: 5.0, stockMv: 1210, floorMv: 1170 },
      { freq: 5.4, stockMv: 1320, floorMv: 1280 }
    ];

    const minMv = 650;
    const maxMv = 1380;
    const toX = (idx) => padL + (idx / (points.length - 1)) * plotW;
    const toY = (mv) => padT + plotH - ((mv - minMv) / (maxMv - minMv)) * plotH;

    // Grid lines
    ctx.strokeStyle = t.borderColor;
    ctx.lineWidth = 1;
    [800, 1000, 1200].forEach((mv) => {
      const y = toY(mv);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillStyle = t.textMuted;
      ctx.font = "10px monospace";
      ctx.fillText(`${mv}mV`, 8, y + 3);
    });

    points.forEach((pt, idx) => {
      const x = toX(idx);
      ctx.fillStyle = t.textMuted;
      ctx.font = "10px monospace";
      ctx.fillText(`${pt.freq.toFixed(1)}GHz`, x - 18, h - 10);
    });

    // Shaded unstable zone below minimum silicon floor
    ctx.beginPath();
    points.forEach((pt, idx) => {
      const x = toX(idx);
      const y = toY(pt.floorMv);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(toX(points.length - 1), padT + plotH);
    ctx.lineTo(toX(0), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
    ctx.fill();

    // Minimum floor line
    ctx.beginPath();
    ctx.strokeStyle = t.accentRed;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    points.forEach((pt, idx) => {
      const x = toX(idx);
      const y = toY(pt.floorMv);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Stock V/F curve
    ctx.beginPath();
    ctx.strokeStyle = t.borderStrong;
    ctx.lineWidth = 2;
    points.forEach((pt, idx) => {
      const x = toX(idx);
      const y = toY(pt.stockMv);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Undervolted V/F curve
    ctx.beginPath();
    ctx.strokeStyle = t.accentRed;
    ctx.lineWidth = 2.5;
    points.forEach((pt, idx) => {
      const shifted = pt.stockMv + uvOffsetMv;
      const x = toX(idx);
      const y = toY(shifted);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Mark points crossing into unstable silicon floor
    points.forEach((pt, idx) => {
      const shifted = pt.stockMv + uvOffsetMv;
      const x = toX(idx);
      const y = toY(shifted);
      const unstable = shifted < pt.floorMv;
      ctx.fillStyle = unstable ? t.accentRed : t.bgSurface;
      ctx.strokeStyle = t.accentRed;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Legend
    ctx.fillStyle = t.borderStrong;
    ctx.fillRect(padL + 8, 8, 14, 3);
    ctx.fillStyle = t.textPrimary;
    ctx.font = "10px monospace";
    ctx.fillText("Curva Stock", padL + 26, 12);

    ctx.fillStyle = t.accentRed;
    ctx.fillRect(padL + 118, 8, 14, 3);
    ctx.fillText(`Com Offset (${uvOffsetMv} mV)`, padL + 136, 12);

    ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
    ctx.fillRect(padL + 286, 5, 12, 9);
    ctx.fillStyle = t.textSecondary;
    ctx.fillText("Zona de Crash / WHEA (Abaixo do Silício)", padL + 303, 12);
  }

  function update() {
    const uv = Number(uvInput.value);
    const ram = ramSel.value;
    const stress = stressSel.value;
    const log = logSel.value;

    uvVal.textContent = `${uv} mV`;
    curveHud.textContent = `Offset Aplicado: ${uv} mV · Margem Mínima ~ -35 mV`;

    let riskScore = 0;
    if (uv <= -45) riskScore += 45;
    else if (uv <= -30) riskScore += 22;
    else if (uv <= -15) riskScore += 8;

    if (ram === "oc-tight") riskScore += 28;
    else if (ram === "xmp") riskScore += 8;

    if (log === "whea") riskScore += 35;

    const thermalGain = Math.abs(uv) * 0.16;
    const riskLevel = riskScore >= 55 ? "Alto (Risco de Crash/WHEA)" : riskScore >= 25 ? "Moderado (Validar)" : "Baixo (Saudável)";

    let targetStep = "Manter linha de base estável e monitorar em uso real.";
    if (log === "whea") {
      targetStep = "Reverter última alteração (UV ou OC de RAM), testar stock e validar logs.";
    } else if (uv <= -40 || ram === "oc-tight") {
      targetStep = "Reduzir agressividade do ajuste e testar 1 variável por vez.";
    } else if (stress === "gpu-peak") {
      targetStep = "Monitorar hotspot da GPU, resets de driver e estabilidade de energia.";
    }

    metrics.innerHTML = `
      <div class="metric-card">
        <span class="metric-label">Risco de Instabilidade</span>
        <span class="metric-val ${riskScore >= 40 ? "is-warn" : ""}">${riskLevel}</span>
        <span class="metric-sub">Baseado em offset de tensão, RAM e erros WHEA</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Redução Térmica Estimada</span>
        <span class="metric-val">-${thermalGain.toFixed(1)} °C</span>
        <span class="metric-sub">Benefício do undervolt quando mantido estável</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Perfil de Memória</span>
        <span class="metric-val ${ram === "oc-tight" ? "is-warn" : ""}">${ram === "stock" ? "JEDEC Stock" : ram === "xmp" ? "XMP / EXPO" : "OC Manual Agressivo"}</span>
        <span class="metric-sub">${ram === "oc-tight" ? "Exige teste específico de memória" : "Subsistema mais previsível"}</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Foco de Validação</span>
        <span class="metric-val">${stress === "game" ? "Carga Mista" : stress === "cpu-burn" ? "CPU / VRM" : "Picos GPU / PSU"}</span>
        <span class="metric-sub">${log === "whea" ? "Alertas ativos nos logs" : "Sem alertas críticos nos logs"}</span>
      </div>
    `;

    diag.innerHTML = `<strong>Próximo Passo Recomendado:</strong> ${targetStep}`;
    drawVfCurve(uv);
  }

  [ramSel, stressSel, logSel].forEach((el) => el.addEventListener("change", update));
  uvInput.addEventListener("input", update);

  document.getElementById("dbg-cmd-stable")?.addEventListener("click", () => {
    uvInput.value = "-15";
    ramSel.value = "xmp";
    stressSel.value = "game";
    logSel.value = "clean";
    update();
  });

  document.getElementById("dbg-cmd-agg")?.addEventListener("click", () => {
    uvInput.value = "-55";
    ramSel.value = "oc-tight";
    stressSel.value = "cpu-burn";
    logSel.value = "whea";
    update();
  });

  document.getElementById("dbg-cmd-reset")?.addEventListener("click", () => {
    uvInput.value = "-15";
    ramSel.value = "xmp";
    stressSel.value = "game";
    logSel.value = "clean";
    update();
  });

  document.addEventListener("ggr-theme-change", () => drawVfCurve(Number(uvInput.value)));

  update();
}

async function initTopic() {
  const core = window.GGRTopicCore;
  core.initThemeSync();

  const data = await core.loadTopicContent(FALLBACK_CONTENT);

  core.mountTopicShell({
    slug: "diagnostico-travamentos-bsod-e-estabilidade",
    checklist: {
      badge: "ESTABILIDADE & ESTRESSE",
      heading: "Protocolo de Bancada Contra Crashes",
      intro: "Siga esta ordem antes de condenar qualquer peça ou formatar o sistema à toa.",
      items: [
        {
          id: "14-uma-mudanca",
          title: "Desativar OCs e Isolar 1 Variável",
          detail: "Remova undervolt de CPU/GPU e teste RAM em padrão JEDEC se os crashes persistirem, alterando um item por vez."
        },
        {
          id: "14-whea",
          title: "Checar Visualizador de Eventos e WHEA",
          detail: "Busque erros WHEA-Logger (ID 18/19), Kernel-Power 41 ou reset de driver de vídeo exatamente no horário da falha."
        },
        {
          id: "14-memtest",
          title: "Validar Memória com Teste Dedicado",
          detail: "Rode TestMem5 / OCCT Memory por pelo menos 20–30 minutos sempre que ativar XMP/EXPO ou trocar pentes."
        },
        {
          id: "14-temps",
          title: "Monitorar Hotspot e Tensões +12V",
          detail: "No HWiNFO64, confira se o Hotspot da GPU está abaixo de ~95°C e se a linha +12V da fonte permanece dentro da tolerância."
        }
      ]
    }
  });

  initDetectiveLab();
  initStabilitySimulator(core);
  initIsolationTabs(data.isolation);
  core.renderXRay("xray-container", data.xrays);
  core.renderQuiz("quiz-container", data.quiz, "diagnostico-travamentos-bsod-e-estabilidade");
  core.renderReferences("references-container", data.references);
  core.initScrollSpy();
}

document.addEventListener("DOMContentLoaded", initTopic);