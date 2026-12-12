(() => {
  const FALLBACK_CONTENT = {
    ergonomics: {
      claw: {
        title: "Pegada Claw / Híbrida",
        detail: "Costuma beneficiar-se de dorso com apoio adequado na base da palma e espaço para ajuste fino dos dedos, favorecendo microajustes ágeis sem perder estabilidade."
      },
      palm: {
        title: "Pegada Palm e Uso Prolongado",
        detail: "Priorize comprimento e curvatura compatíveis com o apoio total da mão e peso confortável, evitando quinas que pressionem a palma ou forcem o punho."
      },
      keyboard: {
        title: "Teclados Hall Effect / Rapid Trigger vs. Mecânicos",
        detail: "Switches magnéticos (Hall effect) com Rapid Trigger permitem reset dinâmico ao soltar a tecla; switches mecânicos tradicionais continuam amplamente usados pela variedade tátil, sonora e simplicidade de manutenção."
      }
    },
    xrays: [
      {
        question: "Aumentar o DPI para 16.000 ou 32.000 melhora automaticamente a mira?",
        answer: "Não. Sensibilidades excessivamente altas aumentam microtremores e exigem ajustes finos; 800–1600 DPI combinados à sensibilidade do jogo costumam ser mais práticos e consistentes."
      },
      {
        question: "Polling rate de 8000 Hz não tem nenhum custo colateral?",
        answer: "Tem. Em jogos ou CPUs que não lidam bem com alta taxa de reportes, ou em mouses sem fio com bateria menor, pode elevar uso de CPU ou reduzir autonomia."
      },
      {
        question: "O mouse mais leve do mundo é obrigatoriamente o melhor para qualquer jogador?",
        answer: "Não. Formato adequado à mão/pegada e controle confortável costumam pesar mais na consistência do que perseguir gramas a menos com ergonomia ruim."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Qual é o intervalo máximo teórico entre reportes USB em um polling rate de 1000 Hz?",
        options: [
          "1,0 ms (1000 / 1000)",
          "10,0 ms",
          "0,01 ms"
        ],
        correct: 0,
        explanation: "Em 1000 Hz ocorrem até 1000 reportes por segundo, correspondendo a um intervalo de 1,0 ms."
      },
      {
        id: "q2",
        prompt: "O que caracteriza o recurso Rapid Trigger em teclados com switches magnéticos / Hall effect?",
        options: [
          "A tecla desativa/reseta assim que o sensor magnético detecta movimento ascendente, sem depender de um ponto fixo único",
          "A tecla só funciona quando pressionada até o fundo absoluto",
          "Aumenta o brilho do LED conforme a temperatura ambiente"
        ],
        correct: 0,
        explanation: "Rapid Trigger acompanha o deslocamento de subida/descida de forma dinâmica para respostas mais rápidas em repetição/soltura."
      },
      {
        id: "q3",
        prompt: "Qual função o tempo de debounce desempenha em switches mecânicos tradicionais?",
        options: [
          "Ignorar oscilações/repiques elétricos rápidos no contato para evitar múltiplos cliques falsos",
          "Regular a velocidade de leitura do SSD NVMe",
          "Controlar a taxa de atualização do monitor"
        ],
        correct: 0,
        explanation: "O debounce filtra o 'bounce' mecânico dos contatos metálicos ao fechar/abrir."
      }
    ],
    references: [
      {
        category: "Testes e Análise de Periféricos",
        items: [
          {
            title: "RTINGS — Gaming Mice & Keyboards Reviews",
            url: "https://www.rtings.com/mouse",
            note: "Medições de latência de clique/movimento, sensor, peso e ergonomia."
          },
          {
            title: "OptimalGaming / TechPowerUp — Peripheral Reviews",
            url: "https://www.techpowerup.com/review/?category=Mice",
            note: "Avaliações técnicas de sensores, switches, polling e construção."
          }
        ]
      }
    ]
  };

  function initLivePollingPad() {
    const canvas = document.getElementById("per-poll-canvas");
    const badge = document.getElementById("poll-live-badge");
    const resetBtn = document.getElementById("poll-reset-btn");
    if (!canvas || !badge) return;

    const samples = [];
    const trail = [];
    let peakHz = 0;
    let currentHz = 0;

    function drawPad() {
      const ctx = canvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      if (trail.length === 0) {
        ctx.fillStyle = c.textMuted;
        ctx.font = "12px monospace";
        ctx.fillText("Mova o mouse rapidamente aqui dentro para registrar reportes USB reais", 145, h / 2 + 4);
        return;
      }

      for (let i = 0; i < trail.length; i += 1) {
        const pt = trail[i];
        const ageRatio = i / trail.length;
        ctx.fillStyle = ageRatio > 0.75 ? c.accentRed : c.textPrimary;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ageRatio > 0.75 ? 3.2 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / rect.width;
      const sy = canvas.height / rect.height;

      const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
      const list = events.length > 0 ? events : [e];

      list.forEach((ev) => {
        const t = ev.timeStamp || performance.now();
        samples.push(t);
        trail.push({ x: (ev.clientX - rect.left) * sx, y: (ev.clientY - rect.top) * sy });
      });

      while (samples.length > 1 && samples[samples.length - 1] - samples[0] > 500) {
        samples.shift();
      }
      while (trail.length > 140) trail.shift();

      if (samples.length >= 6) {
        const spanMs = samples[samples.length - 1] - samples[0];
        if (spanMs > 30) {
          currentHz = Math.round(((samples.length - 1) / spanMs) * 1000);
          if (currentHz > peakHz) peakHz = currentHz;
          const interval = (1000 / Math.max(1, currentHz)).toFixed(2);
          badge.textContent = `Atual: ~${currentHz} Hz (${interval} ms) · Pico: ${peakHz} Hz`;
        }
      }

      drawPad();
    });

    resetBtn?.addEventListener("click", () => {
      samples.length = 0;
      trail.length = 0;
      peakHz = 0;
      currentHz = 0;
      badge.textContent = "Aguardando movimento...";
      drawPad();
    });

    document.addEventListener("ggr-theme-change", drawPad);
    drawPad();
  }

  function initRapidTriggerSim() {
    const depthEl = document.getElementById("key-depth");
    const depthVal = document.getElementById("key-depth-val");
    const mechState = document.getElementById("mech-state");
    const mechFill = document.getElementById("mech-fill");
    const hallState = document.getElementById("hall-state");
    const hallFill = document.getElementById("hall-fill");

    if (!depthEl || !mechState || !hallState) return;

    let lastDepth = 0;
    let mechActive = false;
    let hallActive = false;
    let hallPeak = 0;
    let hallTrough = 4.0;

    function updateKey() {
      const d = Number(depthEl.value);
      depthVal.textContent = `${d.toFixed(1)} mm`;

      // Mechanical: actuates >= 2.0, releases <= 1.8
      if (!mechActive && d >= 2.0) mechActive = true;
      else if (mechActive && d <= 1.8) mechActive = false;

      // Hall Effect Rapid Trigger:
      // Actuation threshold 0.4mm; once active, resets if lifted by >= 0.2mm from deepest point;
      // re-actuates if pressed down >= 0.2mm from shallowest release point while >= 0.4mm.
      if (d < 0.4) {
        hallActive = false;
        hallPeak = d;
        hallTrough = d;
      } else if (!hallActive) {
        if (d >= 0.4 && (d >= hallTrough + 0.2 || lastDepth < 0.4)) {
          hallActive = true;
          hallPeak = d;
        } else if (d < hallTrough) {
          hallTrough = d;
        }
      } else {
        if (d > hallPeak) hallPeak = d;
        if (d <= hallPeak - 0.2) {
          hallActive = false;
          hallTrough = d;
        }
      }

      lastDepth = d;
      const pct = Math.round((d / 4.0) * 100);

      mechFill.style.width = `${pct}%`;
      mechFill.classList.toggle("is-active", mechActive);
      mechState.textContent = mechActive ? "ATIVADA" : "SOLTA";
      mechState.classList.toggle("is-active", mechActive);

      hallFill.style.width = `${pct}%`;
      hallFill.classList.toggle("is-active", hallActive);
      hallState.textContent = hallActive ? "ATIVADA" : "RESETADA (RT)";
      hallState.classList.toggle("is-active", hallActive);
    }

    depthEl.addEventListener("input", updateKey);
    updateKey();
  }

  function initPerSim() {
    const pollEl = document.getElementById("per-poll");
    const gameEl = document.getElementById("per-game");
    const dpiEl = document.getElementById("per-dpi");
    const sensEl = document.getElementById("per-sens");

    const dpiVal = document.getElementById("per-dpi-val");
    const sensVal = document.getElementById("per-sens-val");
    const metricsEl = document.getElementById("per-metrics");
    const diagEl = document.getElementById("per-diag");

    const btnComp = document.getElementById("per-cmd-comp");
    const btn8k = document.getElementById("per-cmd-8k");
    const btnReset = document.getElementById("per-cmd-reset");

    if (!pollEl || !metricsEl) return;

    function update() {
      const hz = Number(pollEl.value);
      const game = gameEl.value;
      const dpi = Number(dpiEl.value);
      const sens = Number(sensEl.value);

      dpiVal.textContent = `${dpi} DPI`;
      sensVal.textContent = sens.toFixed(2);

      const yaw = game === "val" ? 0.07 : game === "ow" ? 0.0066 : 0.022;
      const edpi = Math.round(dpi * sens);
      const cm360 = (360 / (dpi * sens * yaw)) * 2.54;
      const intervalMs = (1000 / hz).toFixed(3).replace(/0$/, "");
      const cpuLoad = hz >= 8000 ? "Alta (8000/s)" : hz >= 4000 ? "Moderada-Alta (4000/s)" : "Baixa (Padrão)";

      const sensProfile = cm360 >= 40 ? "Baixa (Arm Aim / Precisão)" : cm360 >= 25 ? "Equilibrada (Híbrida)" : "Alta (Wrist Aim / Rápida)";

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">eDPI &amp; Giro Completo (cm/360°)</span>
          <span class="metric-val">${edpi} eDPI · ${cm360.toFixed(1)} cm / 360°</span>
          <span class="metric-sub">${sensProfile}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Intervalo USB / Polling</span>
          <span class="metric-val">${hz} Hz · ${intervalMs} ms</span>
          <span class="metric-sub">Intervalo máximo entre reportes</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Carga de Interrupções CPU</span>
          <span class="metric-val ${hz >= 8000 ? "is-warn" : ""}">${cpuLoad}</span>
          <span class="metric-sub">${hz >= 4000 ? "Drena bateria wireless mais rápido" : "Estável em quase qualquer CPU"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Resolução do Sensor</span>
          <span class="metric-val">${dpi} DPI</span>
          <span class="metric-sub">800–1600 DPI minimiza pixel-skipping</span>
        </div>
      `;

      let note = "Sensibilidade e polling rate bem dimensionados para consistência muscular.";
      if (hz >= 8000) {
        note = "Em 8000 Hz, o ganho sobre 2000–4000 Hz é mínimo (<0.3 ms), mas exige CPU forte e portas USB diretas da placa-mãe.";
      } else if (cm360 < 15) {
        note = `Com ${cm360.toFixed(1)} cm/360°, pequenos movimentos de punho giram demais a câmera — pode prejudicar microajustes de precisão.`;
      }
      diagEl.innerHTML = `<strong>Leitura prática:</strong> ${note}`;
    }

    [pollEl, gameEl, dpiEl, sensEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnComp?.addEventListener("click", () => {
      pollEl.value = "1000";
      gameEl.value = "cs2";
      dpiEl.value = "1600";
      sensEl.value = "0.55";
      update();
    });

    btn8k?.addEventListener("click", () => {
      pollEl.value = "8000";
      update();
    });

    btnReset?.addEventListener("click", () => {
      pollEl.value = "1000";
      gameEl.value = "cs2";
      dpiEl.value = "1600";
      sensEl.value = "0.80";
      update();
    });

    update();
  }

  function initErgoTabs(data) {
    const tabsEl = document.getElementById("ergo-tabs");
    const outEl = document.getElementById("ergo-output");
    if (!tabsEl || !outEl) return;

    function selectErgo(key) {
      const item = data.ergonomics?.[key] || FALLBACK_CONTENT.ergonomics[key];
      if (!item) return;

      tabsEl.querySelectorAll(".tab-btn").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.eg === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".tab-btn");
      if (!tab) return;
      selectErgo(tab.dataset.eg);
    });

    selectErgo("claw");
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initLivePollingPad();
    initRapidTriggerSim();
    initPerSim();
    initErgoTabs(data);

    core.mountTopicShell({
      slug: "perifericos-polling-rate-e-sensores",
      checklist: {
        badge: "SETUP DE PERIFÉRICOS",
        heading: "Checklist de Mouse e Teclado",
        items: [
          { id: "per-accel", title: "Desativar Aprimorar Precisão do Ponteiro", detail: "Remover aceleração do Windows garante memória muscular consistente 1:1." },
          { id: "per-raw", title: "Raw Input Ativado nos Jogos", detail: "Lê diretamente o sensor do mouse sem interferência de filtros do sistema." },
          { id: "per-dongle", title: "Dongle Wireless Perto do Mousepad", detail: "Usar o adaptador extensor a ~15–20 cm evita interferência 2.4 GHz e perda de pacotes." },
          { id: "per-lod", title: "Ajustar Lift-Off Distance (LOD) e Skates", detail: "Manter LOD baixo (1 mm) e mousepad limpo garante paradas secas sem arrasto." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "perifericos-polling-rate-e-sensores");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();