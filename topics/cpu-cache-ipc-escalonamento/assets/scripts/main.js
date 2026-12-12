(() => {
  const FALLBACK_CONTENT = {
    scenarios: {
      "sim-heavy": {
        title: "Jogos com Muita Simulação, Física, IA ou Cidades/Multidão",
        detail: "Esses cenários exigem bastante cálculo de estado do mundo, acesso frequente a estruturas de dados e sincronização entre threads. IPC sólido, boa latência de memória e cache suficiente ajudam a manter o frametime mais estável."
      },
      "high-hz": {
        title: "Busca por 120+ FPS em Resoluções Menores com GPU Folgada",
        detail: "Quando a GPU não é o gargalo, cada quadro precisa ser preparado em poucos milissegundos pela CPU. Aqui o desempenho por núcleo, o escalonamento de threads e a resposta de cache ganham destaque."
      },
      "multitask": {
        title: "Jogo Rodando com Captura de Tela, Navegador ou Outros Processos",
        detail: "Processos em segundo plano disputam tempo de CPU e memória. Manter o sistema limpo e evitar cargas pesadas concorrentes ajuda a preservar a estabilidade das mínimas de FPS."
      }
    },
    xrays: [
      {
        question: "Uma CPU com 16 núcleos sempre entrega o dobro de FPS de uma CPU de 8 núcleos em jogos?",
        answer: "Não. Muitos jogos não escalam linearmente além de certos limites de threads e ainda dependem de cadeias de execução que exigem bom desempenho por núcleo e baixa latência."
      },
      {
        question: "Apenas olhar o número em GHz basta para comparar duas CPUs de gerações diferentes?",
        answer: "Não. Se uma arquitetura executa mais trabalho por ciclo (maior IPC) e tem cache mais eficiente, ela pode superar ou igualar um clock maior de geração antiga."
      },
      {
        question: "Cache L3 é a mesma coisa que memória RAM?",
        answer: "Não. Cache L3 fica integrado no processador com latência muito menor e capacidade bem menor que a RAM DDR, atuando como memória intermediária rápida."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "O que significa IPC no contexto de uma CPU?",
        options: [
          "Quantidade média de instruções concluídas por ciclo de clock",
          "Capacidade total do disco NVMe em gigabytes",
          "Taxa de atualização do monitor em hertz"
        ],
        correct: 0,
        explanation: "IPC (Instructions Per Cycle) mede quanto trabalho útil o núcleo realiza a cada ciclo de clock."
      },
      {
        id: "q2",
        prompt: "Qual é o papel principal da memória cache (L1/L2/L3) em relação à RAM principal?",
        options: [
          "Reduzir o tempo de espera por dados e instruções com menor latência que a RAM",
          "Substituir permanentemente o armazenamento de arquivos no SSD",
          "Converter sinal digital em analógico para alto-falantes"
        ],
        correct: 0,
        explanation: "A cache armazena dados/instruções acessados com frequência com acesso mais rápido e menor latência que a RAM."
      },
      {
        id: "q3",
        prompt: "Em um cenário focado em altas taxas de quadros com GPU folgada, o que tende a limitar o teto de FPS?",
        options: [
          "O ritmo de preparação de quadros pela CPU (IPC, clock, cache e escalonamento/latência)",
          "A cor do gabinete do computador",
          "A taxa de atualização máxima do teclado"
        ],
        correct: 0,
        explanation: "Quando a GPU tem folga, a velocidade com que a CPU prepara os quadros e gerencia threads passa a ditar o limite."
      }
    ],
    references: [
      {
        category: "Arquitetura de Processadores",
        items: [
          {
            title: "WikiChip — Microarchitectures & CPU Documentation",
            url: "https://en.wikichip.org/wiki/WikiChip",
            note: "Referência técnica sobre caches, pipelines, IPC e topologias de núcleos."
          },
          {
            title: "Gamers Nexus — CPU Benchmarks & Scaling",
            url: "https://gamersnexus.net/",
            note: "Testes práticos de CPUs em jogos, aplicações e impacto de cache/escalonamento."
          }
        ]
      },
      {
        category: "Análise e Telemetria",
        items: [
          {
            title: "HWiNFO64",
            url: "https://www.hwinfo.com/",
            note: "Monitore clocks efetivos por núcleo, temperaturas, potência e possíveis throttlings."
          },
          {
            title: "CapFrameX",
            url: "https://www.capframex.com/",
            note: "Ferramenta para analisar frametimes, percentis baixos e consistência de quadros."
          }
        ]
      }
    ]
  };

  function initCpuSim() {
    const ipcEl = document.getElementById("cpu-ipc");
    const clockEl = document.getElementById("cpu-clock");
    const cacheEl = document.getElementById("cpu-cache");
    const bgEl = document.getElementById("cpu-bg");

    const ipcVal = document.getElementById("cpu-ipc-val");
    const clockVal = document.getElementById("cpu-clock-val");
    const metricsEl = document.getElementById("cpu-metrics");
    const diagEl = document.getElementById("cpu-diag");
    const badgeEl = document.getElementById("cpu-cache-badge");
    const canvas = document.getElementById("cpu-cache-canvas");

    const btnEsports = document.getElementById("cpu-cmd-esports");
    const btnHybrid = document.getElementById("cpu-cmd-hybrid");
    const btnBg = document.getElementById("cpu-cmd-bg");
    const btnReset = document.getElementById("cpu-cmd-reset");

    if (!ipcEl || !metricsEl || !canvas) return;

    let simState = {
      hitRate: 0.84,
      cache: "mid",
      bg: "clean",
      isHybrid: false
    };

    // Animated memory fetch packets
    const packets = [];
    let spawnTimer = 0;

    function update() {
      const ipc = Number(ipcEl.value);
      const clock = Number(clockEl.value);
      const cache = cacheEl.value;
      const bg = bgEl.value;

      ipcVal.textContent = `${ipc.toFixed(2)}x`;
      clockVal.textContent = `${clock.toFixed(1)} GHz`;

      const cacheMult = cache === "high" ? 1.17 : cache === "hybrid" ? 1.07 : cache === "mid" ? 1.04 : 0.92;
      const hitRate = cache === "high" ? 0.94 : cache === "hybrid" ? 0.87 : cache === "mid" ? 0.82 : 0.68;
      const isHybrid = cache === "hybrid";

      // Hybrid E-cores absorb background loads better
      let bgMult = 1.0;
      if (bg === "stream") bgMult = isHybrid ? 0.97 : 0.91;
      else if (bg === "heavy") bgMult = isHybrid ? 0.91 : 0.78;

      const avgLatencyNs = Math.round(hitRate * 11 + (1 - hitRate) * 72);
      const rawIndex = (ipc * clock * cacheMult * bgMult) / (1.0 * 4.8 * 1.04);
      const perfIndex = Math.round(rawIndex * 100);
      const estCpuCapFps = Math.max(45, Math.round(perfIndex * 1.38));

      simState = { hitRate, cache, bg, isHybrid };

      const isHeavyBg = bg === "heavy";
      const stabilityLabel = isHeavyBg && !isHybrid
        ? "Contenção de threads em fundo"
        : isHybrid && bg !== "clean"
          ? "E-Cores absorvendo carga de fundo"
          : "Estável para carga atual";

      if (badgeEl) {
        badgeEl.textContent = `Hit Cache L1/L2/L3: ${Math.round(hitRate * 100)}% · Latência efetiva: ~${avgLatencyNs} ns`;
      }

      const cacheTitle = {
        low: "16 MB L3",
        mid: "32 MB L3",
        hybrid: "Híbrido (P+E)",
        high: "96 MB (3D V-Cache)"
      }[cache];

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Índice Relativo CPU (Jogos)</span>
          <span class="metric-val">${perfIndex} pts</span>
          <span class="metric-sub">IPC ${ipc.toFixed(2)}x · ${clock.toFixed(1)} GHz</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Teto Estimado de CPU</span>
          <span class="metric-val">~${estCpuCapFps} FPS</span>
          <span class="metric-sub">Cenários limitados por CPU</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Eficiência de Cache L3</span>
          <span class="metric-val">${cacheTitle}</span>
          <span class="metric-sub">Acerto: ${Math.round(hitRate * 100)}% · Latência ~${avgLatencyNs} ns</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Escalonamento &amp; Fundo</span>
          <span class="metric-val ${isHeavyBg && !isHybrid ? "is-warn" : ""}">${bg === "clean" ? "Jogo Puro" : bg === "stream" ? "Stream / Mundo Aberto" : "Fundo Pesado"}</span>
          <span class="metric-sub">${stabilityLabel}</span>
        </div>
      `;

      let note = "Equilíbrio saudável entre IPC, frequência e acertos em cache.";
      if (cache === "high") {
        note = "Com 96 MB de 3D V-Cache, quase todas as estruturas do jogo ficam no L3 (~12 ns), evitando viagens lentas até a RAM (~72 ns) e elevando o 1% Low.";
      } else if (isHybrid && bg !== "clean") {
        note = "Arquitetura híbrida isola o jogo nos P-Cores enquanto os E-Cores absorvem captura/compilação em segundo plano.";
      } else if (isHeavyBg) {
        note = "Tarefas pesadas em fundo disputam os mesmos núcleos do jogo e sujam o cache L3, elevando picos de frametime.";
      } else if (cache === "low") {
        note = "Cache L3 menor gera mais 'Cache Miss' (pacotes vermelhos indo até a RAM), aumentando a dependência de RAM rápida/baixa latência.";
      }
      diagEl.innerHTML = `<strong>Leitura técnica:</strong> ${note}`;
    }

    function drawLab(now) {
      const ctx = canvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = canvas.width;
      const h = canvas.height;

      // Spawn new data fetch packet
      if (now - spawnTimer > 210) {
        spawnTimer = now;
        const isMiss = Math.random() > simState.hitRate;
        packets.push({
          x: 92,
          dir: 1,
          isMiss,
          targetX: isMiss ? 625 : 400,
          done: false
        });
        if (packets.length > 16) packets.shift();
      }

      packets.forEach((p) => {
        const speed = p.isMiss ? 5.2 : 6.4;
        p.x += p.dir * speed;
        if (p.dir === 1 && p.x >= p.targetX) p.dir = -1;
        if (p.dir === -1 && p.x <= 92) p.done = true;
      });
      for (let i = packets.length - 1; i >= 0; i -= 1) {
        if (packets[i].done) packets.splice(i, 1);
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      // Top section: Memory Hierarchy Nodes
      const nodes = [
        { x: 24, w: 96, title: "NÚCLEO CPU", sub: "IPC + Clock" },
        { x: 165, w: 105, title: "L1 / L2", sub: "~1–4 ns" },
        { x: 315, w: 135, title: simState.cache === "high" ? "L3 3D V-CACHE" : "CACHE L3", sub: `${Math.round(simState.hitRate * 100)}% Hit · ~12 ns` },
        { x: 565, w: 170, title: "RAM DDR", sub: "Cache Miss (~72 ns)" }
      ];

      ctx.strokeStyle = c.borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(120, 56);
      ctx.lineTo(565, 56);
      ctx.stroke();

      nodes.forEach((n, idx) => {
        ctx.fillStyle = c.bgSurface;
        ctx.strokeStyle = idx === 2 && simState.cache === "high" ? c.accentRed : c.borderStrong;
        ctx.lineWidth = idx === 2 && simState.cache === "high" ? 2 : 1.3;
        ctx.fillRect(n.x, 24, n.w, 62);
        ctx.strokeRect(n.x, 24, n.w, 62);

        ctx.fillStyle = c.textPrimary;
        ctx.font = "bold 11px monospace";
        ctx.fillText(n.title, n.x + 10, 48);
        ctx.fillStyle = c.textMuted;
        ctx.font = "10px monospace";
        ctx.fillText(n.sub, n.x + 10, 68);
      });

      // Draw packets
      packets.forEach((p) => {
        ctx.fillStyle = p.isMiss ? c.accentRed : c.textPrimary;
        ctx.beginPath();
        ctx.arc(p.x, 56, p.isMiss ? 5 : 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Legend for packets
      ctx.font = "10px monospace";
      ctx.fillStyle = c.textPrimary;
      ctx.fillText("● Cache Hit (rápido no L3)", 24, 108);
      ctx.fillStyle = c.accentRed;
      ctx.fillText("● Cache Miss (viagem lenta até a RAM)", 220, 108);

      // Bottom section: Core Scheduler Bars (8 slots)
      ctx.fillStyle = c.textMuted;
      ctx.fillText("ESCALONAMENTO DE NÚCLEOS (P-CORES / E-CORES SOB A CARGA ATUAL):", 24, 134);

      const coreCount = 8;
      const barW = (w - 48 - (coreCount - 1) * 8) / coreCount;
      const pulse = Math.sin(now * 0.005);

      for (let i = 0; i < coreCount; i += 1) {
        const bx = 24 + i * (barW + 8);
        const by = 146;
        const isECore = simState.isHybrid && i >= 4;

        let load = 0.25;
        if (simState.bg === "clean") {
          load = i === 0 ? 0.94 : i === 1 ? 0.78 : i < 4 ? 0.42 : isECore ? 0.12 : 0.2;
        } else if (simState.bg === "stream") {
          load = i < 4 ? 0.78 : isECore ? 0.65 : 0.48;
        } else {
          load = isECore ? 0.92 : i < 4 ? 0.88 : 0.82;
        }
        load = Math.max(0.08, Math.min(0.98, load + pulse * 0.04 * ((i % 2) ? 1 : -1)));

        ctx.fillStyle = c.bgSubtle;
        ctx.fillRect(bx, by, barW, 56);
        ctx.strokeStyle = c.borderColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, barW, 56);

        const fillH = Math.round(52 * load);
        ctx.fillStyle = load > 0.85 && !isECore ? c.accentRed : isECore ? c.textSecondary : c.textPrimary;
        ctx.fillRect(bx + 2, by + 54 - fillH, barW - 4, fillH);

        ctx.fillStyle = c.textPrimary;
        ctx.font = "10px monospace";
        const label = simState.isHybrid ? (i < 4 ? `P${i}` : `E${i - 4}`) : `C${i}`;
        ctx.fillText(`${label} ${Math.round(load * 100)}%`, bx + 6, 218);
      }

      requestAnimationFrame(drawLab);
    }

    [ipcEl, clockEl, cacheEl, bgEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnEsports?.addEventListener("click", () => {
      ipcEl.value = "1.15";
      clockEl.value = "5.2";
      cacheEl.value = "high";
      bgEl.value = "clean";
      update();
    });

    btnHybrid?.addEventListener("click", () => {
      ipcEl.value = "1.15";
      clockEl.value = "5.4";
      cacheEl.value = "hybrid";
      bgEl.value = "stream";
      update();
    });

    btnBg?.addEventListener("click", () => {
      bgEl.value = "heavy";
      update();
    });

    btnReset?.addEventListener("click", () => {
      ipcEl.value = "1.00";
      clockEl.value = "4.8";
      cacheEl.value = "mid";
      bgEl.value = "clean";
      update();
    });

    update();
    requestAnimationFrame(drawLab);
  }

  function initScenarios(data) {
    const tabsEl = document.getElementById("sched-tabs");
    const outEl = document.getElementById("sched-output");
    if (!tabsEl || !outEl) return;

    function selectScenario(key) {
      const item = data.scenarios?.[key] || FALLBACK_CONTENT.scenarios[key];
      if (!item) return;

      tabsEl.querySelectorAll(".tab-btn").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.sc === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".tab-btn");
      if (!tab) return;
      selectScenario(tab.dataset.sc);
    });

    selectScenario("sim-heavy");
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initCpuSim();
    initScenarios(data);

    core.mountTopicShell({
      slug: "cpu-cache-ipc-escalonamento",
      checklist: {
        badge: "TELEMETRIA & ESCALONAMENTO CPU",
        heading: "Checklist de Desempenho da CPU",
        items: [
          { id: "cpu-boost", title: "Validar Clock Efetivo e Temperatura", detail: "No HWiNFO64, confirmar se o clock efetivo sustenta o boost sem thermal throttling ou limite de VRM." },
          { id: "cpu-xmp", title: "Garantir Memória Dual-Channel + XMP", detail: "RAM lenta eleva a penalidade de todo Cache Miss que precisa ir até a memória principal." },
          { id: "cpu-bg", title: "Fechar Tarefas Pesadas em Jogo Competitivo", detail: "Atualizações, compiladores e abas pesadas disputam cache L3 e geram queda no 1% Low." },
          { id: "cpu-power", title: "Plano de Energia Equilibrado/Desempenho", detail: "Evitar modo Economia de Energia do Windows durante sessões de jogo." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "cpu-cache-ipc-escalonamento");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();