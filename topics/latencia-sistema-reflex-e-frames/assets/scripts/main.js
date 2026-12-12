(() => {
  const FALLBACK_CONTENT = {
    modes: {
      competitive: {
        title: "Jogos Competitivos e de Resposta Rápida",
        detail: "Priorize FPS base alto e estável, latência mínima e consistência de frametime. Upscaling moderado pode ajudar se a GPU limitar; Frame Generation costuma ser evitado em cenários competitivos pela latência adicional e artefatos em movimento rápido."
      },
      singleplayer: {
        title: "Jogos de Campanha e Mundo Aberto em Alta Resolução",
        detail: "Com um bom FPS base inicial (ex.: 60+ FPS reais), upscaling e Frame Generation podem elevar bastante a fluidez percebida em monitores de alta taxa de atualização, mantendo resposta aceitável para o gênero."
      },
      "low-base": {
        title: "Quando o FPS Base Real Está Baixo (ex.: 35–45 FPS)",
        detail: "Ativar Frame Generation sobre um FPS base muito baixo pode deixar o movimento visual mais fluido, mas a latência de entrada continua alta e artefatos visuais tendem a ficar mais evidentes. Primeiro ajuste gráficos/upscaling para elevar o FPS base."
      }
    },
    xrays: [
      {
        question: "Frame Generation reduz a latência de clique/movimento porque dobra o contador de FPS?",
        answer: "Não. O contador de FPS sobe porque há quadros gerados exibidos entre quadros reais, mas a latência de resposta ao comando não cai e costuma aumentar ligeiramente em relação ao mesmo FPS base."
      },
      {
        question: "V-Sync ligado com GPU em 99% e sem Reflex/Anti-Lag tem a mesma latência que VRR bem ajustado?",
        answer: "Não. Em V-Sync tradicional com GPU saturada, a fila de quadros pode acumular e elevar a latência perceptivelmente."
      },
      {
        question: "A latência do sistema depende só do jogo?",
        answer: "Não. Envolve periférico, CPU/fila de renderização, GPU, sincronização de exibição e tempo de resposta/processamento do monitor ou TV."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Qual é o efeito principal de tecnologias como NVIDIA Reflex / AMD Anti-Lag na latência do sistema?",
        options: [
          "Reduzir o acúmulo na fila de renderização entre CPU e GPU para diminuir a latência de resposta",
          "Aumentar a capacidade de armazenamento do SSD",
          "Substituir a placa de vídeo por um cabo DisplayPort"
        ],
        correct: 0,
        explanation: "Elas sincronizam melhor a submissão de trabalho da CPU para a GPU, evitando filas longas que aumentam a latência."
      },
      {
        id: "q2",
        prompt: "O que acontece com a latência de entrada ao ativar Frame Generation sobre um FPS base real baixo?",
        options: [
          "O FPS exibido sobe, mas a latência de resposta continua elevada/ligeiramente maior pela geração e fila de quadros",
          "A latência cai automaticamente para 1 ms em qualquer monitor de 60 Hz",
          "A CPU para de calcular física e IA"
        ],
        correct: 0,
        explanation: "Frame Generation aumenta a taxa de quadros exibidos, não o ritmo real de novos estados de simulação e entrada."
      },
      {
        id: "q3",
        prompt: "Qual relação existe entre FPS base renderizado e frametime de um quadro real?",
        options: [
          "Frametime (ms) é aproximadamente 1000 dividido pelo FPS",
          "Frametime é sempre fixo em 50 ms independentemente do FPS",
          "Frametime mede apenas a temperatura da RAM"
        ],
        correct: 0,
        explanation: "Cada quadro a 60 FPS leva ~16,7 ms (1000/60); a 120 FPS, ~8,3 ms (1000/120)."
      }
    ],
    references: [
      {
        category: "Latência e Renderização",
        items: [
          {
            title: "NVIDIA — Reflex & System Latency Documentation",
            url: "https://www.nvidia.com/en-us/geforce/technologies/reflex/",
            note: "Explicação sobre latência do sistema, fila de renderização e medição PC latency."
          },
          {
            title: "Blur Busters — VRR, G-Sync, FreeSync & Frame Pacing",
            url: "https://blurbusters.com/",
            note: "Guias técnicos sobre taxa de atualização variável, limites de FPS e fluidez de movimento."
          }
        ]
      },
      {
        category: "Análise e Medição",
        items: [
          {
            title: "CapFrameX",
            url: "https://www.capframex.com/",
            note: "Análise de frametimes, taxa de quadros e consistência em sessões de jogo."
          }
        ]
      }
    ]
  };

  function initLatencySim() {
    const baseEl = document.getElementById("lat-base-fps");
    const syncEl = document.getElementById("lat-sync");
    const fgEl = document.getElementById("lat-fg");
    const hzEl = document.getElementById("lat-hz");

    const baseVal = document.getElementById("lat-base-val");
    const metricsEl = document.getElementById("lat-metrics");
    const diagEl = document.getElementById("lat-diag");
    const arenaBadge = document.getElementById("lat-arena-badge");
    const pipeTotalLabel = document.getElementById("pipe-total-label");
    const segIo = document.getElementById("seg-io");
    const segQueue = document.getElementById("seg-queue");
    const segGpu = document.getElementById("seg-gpu");
    const segFg = document.getElementById("seg-fg");
    const canvas = document.getElementById("lat-arena-canvas");

    const btnComp = document.getElementById("lat-cmd-comp");
    const btnFgLow = document.getElementById("lat-cmd-fg-low");
    const btnVsync = document.getElementById("lat-cmd-vsync");
    const btnReset = document.getElementById("lat-cmd-reset");

    if (!baseEl || !metricsEl || !canvas) return;

    let simDelayMs = 24;
    let pointerActive = false;
    let rawPos = { x: 380, y: 105 };
    const posHistory = [];

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      rawPos = {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
      pointerActive = true;
      posHistory.push({ x: rawPos.x, y: rawPos.y, t: performance.now() });
      if (posHistory.length > 180) posHistory.shift();
    });

    canvas.addEventListener("pointerleave", () => {
      pointerActive = false;
    });

    function update() {
      const baseFps = Number(baseEl.value);
      const sync = syncEl.value;
      const fg = fgEl.value;
      const hz = Number(hzEl.value);

      baseVal.textContent = `${baseFps} FPS`;

      const displayedFps = fg === "2x" ? Math.min(hz * 2, baseFps * 2) : baseFps;
      const baseFrametimeMs = 1000 / baseFps;

      // Breakdown in ms
      const ioAndScanoutMs = Math.round(4 + (1000 / hz) * 0.55);
      const gpuRenderMs = baseFrametimeMs;
      let queueMs = 0;
      if (sync === "vrr-reflex") queueMs = 2;
      else if (sync === "vrr-only") queueMs = Math.round(baseFrametimeMs * 0.45);
      else queueMs = Math.round(baseFrametimeMs * (baseFps < hz ? 1.25 : 0.95));

      const fgOverheadMs = fg === "2x" ? Math.max(7, Math.round(baseFrametimeMs * 0.45)) : 0;
      const estLatencyMs = Math.round(ioAndScanoutMs + queueMs + gpuRenderMs + fgOverheadMs);
      simDelayMs = estLatencyMs;

      const highLat = estLatencyMs >= 45;

      // Pipeline bar percentages
      const total = Math.max(1, estLatencyMs);
      segIo.style.width = `${Math.round((ioAndScanoutMs / total) * 100)}%`;
      segIo.textContent = `${ioAndScanoutMs}ms`;
      segQueue.style.width = `${Math.max(4, Math.round((queueMs / total) * 100))}%`;
      segQueue.textContent = queueMs >= 4 ? `Fila ${queueMs}ms` : "";
      segGpu.style.width = `${Math.round((gpuRenderMs / total) * 100)}%`;
      segGpu.textContent = `Render ${gpuRenderMs.toFixed(0)}ms`;
      segFg.style.width = `${Math.round((fgOverheadMs / total) * 100)}%`;
      segFg.textContent = fgOverheadMs > 0 ? `+FG ${fgOverheadMs}ms` : "";

      if (pipeTotalLabel) pipeTotalLabel.textContent = `Total: ~${estLatencyMs} ms`;
      if (arenaBadge) arenaBadge.textContent = `Atraso visual simulado: ~${estLatencyMs} ms (exagerado 2.2x na arena para percepção tátil)`;

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">FPS Base / FPS Exibido</span>
          <span class="metric-val">${baseFps} / ${displayedFps} FPS</span>
          <span class="metric-sub">Frametime real: ${baseFrametimeMs.toFixed(1)} ms</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Latência Total do Sistema</span>
          <span class="metric-val ${highLat ? "is-warn" : ""}">~${estLatencyMs} ms</span>
          <span class="metric-sub">${highLat ? "Arrasto perceptível na mira" : "Resposta direta e ágil"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Sincronia &amp; Fila CPU-GPU</span>
          <span class="metric-val ${sync === "vsync" ? "is-warn" : ""}">${sync === "vrr-reflex" ? "VRR + Reflex" : sync === "vrr-only" ? "VRR Sem Reflex" : "V-Sync 99%"}</span>
          <span class="metric-sub">Fila estimada: +${queueMs} ms · ${hz} Hz</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Frame Generation</span>
          <span class="metric-val ${fg === "2x" && baseFps < 55 ? "is-warn" : ""}">${fg === "2x" ? "2x Ativo" : "Desativado"}</span>
          <span class="metric-sub">${fg === "2x" ? `Custo adicional de buffer: +${fgOverheadMs} ms` : "Sem quadros sintéticos"}</span>
        </div>
      `;

      let note = "Latência e taxa de quadros equilibradas.";
      if (fg === "2x" && baseFps < 55) {
        note = "Armadilha clássica: o contador exibe quase o dobro de FPS, mas a mira responde com peso de ~" + estLatencyMs + " ms porque o FPS base real está baixo.";
      } else if (sync === "vsync") {
        note = "V-Sync tradicional com GPU saturada acumula quadros na fila; ative VRR + Reflex/Anti-Lag com trava ~3 FPS abaixo dos Hz do monitor.";
      } else if (sync === "vrr-reflex" && baseFps >= 120) {
        note = "Cenário competitivo ideal: frametime curto, fila enxuta via Reflex/Anti-Lag e painel rápido.";
      }
      diagEl.innerHTML = `<strong>Leitura prática:</strong> ${note}`;
    }

    function drawArena(now) {
      const ctx = canvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = canvas.width;
      const h = canvas.height;

      // Auto figure-8 orbit when pointer is outside arena so user still sees the lag separation live
      if (!pointerActive) {
        const t = now * 0.0024;
        rawPos = {
          x: w * 0.5 + Math.cos(t) * 230,
          y: h * 0.5 + Math.sin(t * 2) * 58
        };
        posHistory.push({ x: rawPos.x, y: rawPos.y, t: now });
        if (posHistory.length > 180) posHistory.shift();
      }

      // Apply 2.2x perceptual exaggeration on screen so 20ms vs 85ms difference is immediately clear visually
      const targetTime = now - simDelayMs * 2.2;
      let delayedPos = posHistory[0] || rawPos;
      for (let i = posHistory.length - 1; i >= 0; i -= 1) {
        if (posHistory[i].t <= targetTime) {
          delayedPos = posHistory[i];
          break;
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      // Subtle crosshair grid
      ctx.strokeStyle = c.borderColor;
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 35; gy < h; gy += 70) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Line linking real input to delayed rendered reticle
      ctx.strokeStyle = c.accentRed;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rawPos.x, rawPos.y);
      ctx.lineTo(delayedPos.x, delayedPos.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Delayed PC rendered reticle (Red)
      ctx.strokeStyle = c.accentRed;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(delayedPos.x, delayedPos.y, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = c.accentRed;
      ctx.font = "bold 10px monospace";
      ctx.fillText(`MIRA NA TELA (~${simDelayMs} ms)`, Math.min(w - 155, delayedPos.x + 18), Math.max(16, delayedPos.y + 4));

      // Instant hardware cursor (Primary)
      ctx.fillStyle = c.textPrimary;
      ctx.beginPath();
      ctx.arc(rawPos.x, rawPos.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "10px monospace";
      ctx.fillText("INPUT FÍSICO (0 ms)", Math.min(w - 130, rawPos.x + 12), Math.max(16, rawPos.y - 10));

      requestAnimationFrame(drawArena);
    }

    [baseEl, syncEl, fgEl, hzEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnComp?.addEventListener("click", () => {
      baseEl.value = "145";
      syncEl.value = "vrr-reflex";
      fgEl.value = "off";
      hzEl.value = "240";
      update();
    });

    btnFgLow?.addEventListener("click", () => {
      baseEl.value = "40";
      syncEl.value = "vrr-only";
      fgEl.value = "2x";
      hzEl.value = "144";
      update();
    });

    btnVsync?.addEventListener("click", () => {
      baseEl.value = "55";
      syncEl.value = "vsync";
      fgEl.value = "off";
      hzEl.value = "60";
      update();
    });

    btnReset?.addEventListener("click", () => {
      baseEl.value = "75";
      syncEl.value = "vrr-reflex";
      fgEl.value = "off";
      hzEl.value = "144";
      update();
    });

    update();
    requestAnimationFrame(drawArena);
  }

  function initModes(data) {
    const tabsEl = document.getElementById("mode-tabs");
    const outEl = document.getElementById("mode-output");
    if (!tabsEl || !outEl) return;

    function selectMode(key) {
      const item = data.modes?.[key] || FALLBACK_CONTENT.modes[key];
      if (!item) return;

      tabsEl.querySelectorAll(".tab-btn").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.md === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".tab-btn");
      if (!tab) return;
      selectMode(tab.dataset.md);
    });

    selectMode("competitive");
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initLatencySim();
    initModes(data);

    core.mountTopicShell({
      slug: "latencia-sistema-reflex-e-frames",
      checklist: {
        badge: "OTIMIZAÇÃO DE INPUT LAG",
        heading: "Checklist de Baixa Latência no Setup",
        items: [
          { id: "lat-vrr", title: "VRR + Limite ~3 FPS Abaixo do Monitor", detail: "Ex.: limitar em 141 FPS em tela de 144 Hz mantém VRR ativo sem bater na parede do V-Sync." },
          { id: "lat-reflex", title: "NVIDIA Reflex / AMD Anti-Lag Ligado", detail: "Evita fila de quadros acumulada quando a placa de vídeo bate 99% de uso." },
          { id: "lat-fg", title: "Frame Generation só com Base >= 60 FPS", detail: "Não use FG para tentar salvar jogos rodando a 30–40 FPS reais, especialmente com mouse." },
          { id: "lat-tv", title: "Modo Jogo na TV / Overdrive Correto", detail: "Desabilita pós-processamento pesado de imagem no display." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "latencia-sistema-reflex-e-frames");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();