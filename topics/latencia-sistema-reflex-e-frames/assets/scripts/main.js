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

  let data = FALLBACK_CONTENT;

  function initThemeSync() {
    const toggleBtn = document.getElementById("theme-toggle");
    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("ggr-theme", next);
    });
  }

  async function loadContent() {
    try {
      const res = await fetch("./assets/data/content.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
    } catch {
      data = FALLBACK_CONTENT;
    }
  }

  function initLatencySim() {
    const baseEl = document.getElementById("lat-base-fps");
    const syncEl = document.getElementById("lat-sync");
    const fgEl = document.getElementById("lat-fg");
    const hzEl = document.getElementById("lat-hz");

    const baseVal = document.getElementById("lat-base-val");
    const metricsEl = document.getElementById("lat-metrics");
    const diagEl = document.getElementById("lat-diag");

    const btnComp = document.getElementById("lat-cmd-comp");
    const btnFgLow = document.getElementById("lat-cmd-fg-low");
    const btnReset = document.getElementById("lat-cmd-reset");

    if (!baseEl || !metricsEl) return;

    function update() {
      const baseFps = Number(baseEl.value);
      const sync = syncEl.value;
      const fg = fgEl.value;
      const hz = Number(hzEl.value);

      baseVal.textContent = `${baseFps} FPS`;

      const displayedFps = fg === "2x" ? Math.min(hz * 2, baseFps * 2) : baseFps;
      const baseFrametimeMs = 1000 / baseFps;

      // Estimativa ilustrativa de latência de renderização/fila + periférico/scanout (~12 ms base de I/O e tela)
      let queueFactor = 1.15;
      if (sync === "vrr-reflex") queueFactor = 0.85;
      else if (sync === "vsync") queueFactor = baseFps < hz ? 1.55 : 1.25;

      const fgOverheadMs = fg === "2x" ? Math.max(6, baseFrametimeMs * 0.35) : 0;
      const estLatencyMs = Math.round(12 + baseFrametimeMs * queueFactor + fgOverheadMs);
      const highLat = estLatencyMs >= 45;

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">FPS Base / FPS Exibido</span>
          <span class="metric-val">${baseFps} / ${displayedFps} FPS</span>
          <span class="metric-sub">Frametime base: ${baseFrametimeMs.toFixed(1)} ms</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Latência Estimada do Sistema</span>
          <span class="metric-val ${highLat ? "is-warn" : ""}">~${estLatencyMs} ms</span>
          <span class="metric-sub">${highLat ? "Resposta mais lenta em ação rápida" : "Resposta ágil para o cenário"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Sincronia / Fila</span>
          <span class="metric-val ${sync === "vsync" ? "is-warn" : ""}">${sync.toUpperCase()}</span>
          <span class="metric-sub">Display: ${hz} Hz</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Frame Generation</span>
          <span class="metric-val">${fg === "2x" ? "2x Ativo" : "Desativado"}</span>
          <span class="metric-sub">${fg === "2x" ? `Overhead estimado: +${fgOverheadMs.toFixed(0)} ms` : "Apenas quadros renderizados"}</span>
        </div>
      `;

      let note = "Latência e taxa de quadros equilibradas.";
      if (fg === "2x" && baseFps < 55) {
        note = "FPS base baixo com Frame Generation ativo: a imagem ganha fluidez visual, mas a latência de comando permanece alta.";
      } else if (sync === "vsync" && baseFps < hz) {
        note = "V-Sync sem redução de fila sob FPS abaixo do refresh pode elevar a latência; avalie VRR com Reflex/Anti-Lag.";
      }
      diagEl.innerHTML = `<strong>Leitura prática:</strong> ${note}`;
    }

    [baseEl, syncEl, fgEl, hzEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnComp?.addEventListener("click", () => {
      baseEl.value = "140";
      syncEl.value = "vrr-reflex";
      fgEl.value = "off";
      hzEl.value = "144";
      update();
    });

    btnFgLow?.addEventListener("click", () => {
      baseEl.value = "40";
      syncEl.value = "vrr-only";
      fgEl.value = "2x";
      hzEl.value = "144";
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
  }

  function initModes() {
    const tabsEl = document.getElementById("mode-tabs");
    const outEl = document.getElementById("mode-output");
    if (!tabsEl || !outEl) return;

    function selectMode(key) {
      const item = data.modes[key];
      if (!item) return;

      tabsEl.querySelectorAll(".mode-tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.md === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".mode-tab");
      if (!tab) return;
      selectMode(tab.dataset.md);
    });

    selectMode("competitive");
  }

  function renderXRay() {
    const container = document.getElementById("xray-container");
    if (!container) return;

    container.innerHTML = data.xrays
      .map(
        (item, idx) => `
        <article class="xray-card" id="xray-${idx}">
          <button type="button" class="xray-trigger" aria-expanded="false" aria-controls="xray-body-${idx}">
            <span>${item.question}</span>
            <span class="xray-indicator" aria-hidden="true">+</span>
          </button>
          <div id="xray-body-${idx}" class="xray-body">
            <p>${item.answer}</p>
          </div>
        </article>`
      )
      .join("");

    container.addEventListener("click", (e) => {
      const btn = e.target.closest(".xray-trigger");
      if (!btn) return;
      const card = btn.closest(".xray-card");
      const expanded = btn.getAttribute("aria-expanded") === "true";

      btn.setAttribute("aria-expanded", String(!expanded));
      card.classList.toggle("is-open", !expanded);
      btn.querySelector(".xray-indicator").textContent = !expanded ? "−" : "+";
    });
  }

  function renderQuiz() {
    const container = document.getElementById("quiz-container");
    if (!container) return;

    const answers = new Map();

    container.innerHTML = `
      ${data.quiz
        .map(
          (q, qIndex) => `
          <div class="quiz-question" data-qid="${q.id}">
            <p class="quiz-q-title">${qIndex + 1}. ${q.prompt}</p>
            <div class="quiz-options">
              ${q.options
                .map(
                  (opt, oIndex) => `
                  <button type="button" class="quiz-option-btn" data-qindex="${qIndex}" data-oindex="${oIndex}">
                    ${opt}
                  </button>`
                )
                .join("")}
            </div>
            <div class="quiz-feedback" hidden></div>
          </div>`
        )
        .join("")}
      <button type="button" id="quiz-finish-btn" class="btn-primary-red">Calcular Pontuação Final</button>
      <div id="quiz-score" class="quiz-score" aria-live="polite"></div>
    `;

    container.addEventListener("click", (e) => {
      const optBtn = e.target.closest(".quiz-option-btn");
      if (optBtn) {
        const qIndex = Number(optBtn.dataset.qindex);
        const oIndex = Number(optBtn.dataset.oindex);
        const question = data.quiz[qIndex];
        const qBox = optBtn.closest(".quiz-question");
        const buttons = qBox.querySelectorAll(".quiz-option-btn");
        const feedbackEl = qBox.querySelector(".quiz-feedback");

        answers.set(qIndex, oIndex === question.correct);

        buttons.forEach((b, idx) => {
          b.disabled = true;
          if (idx === question.correct) {
            b.classList.add("is-correct");
          } else if (idx === oIndex && oIndex !== question.correct) {
            b.classList.add("is-wrong");
          }
        });

        const isRight = oIndex === question.correct;
        feedbackEl.hidden = false;
        feedbackEl.innerHTML = `
          <strong>${isRight ? "Correto:" : "Incorreto:"}</strong> ${question.explanation}
        `;
      }

      if (e.target.id === "quiz-finish-btn") {
        let score = 0;
        answers.forEach((val) => {
          if (val) score += 1;
        });
        const scoreEl = document.getElementById("quiz-score");
        scoreEl.textContent = `Pontuação: ${score} / ${data.quiz.length} (${answers.size} respondidas)`;
      }
    });
  }

  function renderReferences() {
    const container = document.getElementById("references-container");
    if (!container) return;

    container.innerHTML = data.references
      .map(
        (group) => `
        <div class="ref-card">
          <h3>${group.category}</h3>
          <ul>
            ${group.items
              .map(
                (item) => `
                <li>
                  <a href="${item.url}" target="_blank" rel="noopener noreferrer">${item.title}</a>
                  <span>${item.note}</span>
                </li>`
              )
              .join("")}
          </ul>
        </div>`
      )
      .join("");
  }

  function initScrollSpy() {
    const links = document.querySelectorAll("#anchor-list a");
    const sections = document.querySelectorAll(".topic-main section[id]");
    if (!links.length || !sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            links.forEach((a) => {
              a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-20% 0px -65% 0px" }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  async function init() {
    initThemeSync();
    await loadContent();
    initLatencySim();
    initModes();
    renderXRay();
    renderQuiz();
    renderReferences();
    initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();