(() => {
  const FALLBACK_CONTENT = {
    calibration: {
      sdr: {
        title: "Calibração SDR Básica",
        detail: "Ajuste brilho ao ambiente, evite estourar branco/preto no contraste, mantenha nitidez moderada para não criar halos em texto e escolha temperatura de cor neutra próxima ao padrão de referência."
      },
      hdr: {
        title: "Calibração HDR (Sistema, Console e Jogo)",
        detail: "Configure o limite de luminância (nits) de acordo com o pico real do display e use a calibração interna do jogo para definir ponto de corte das altas luzes e nível de preto sem lavar sombras."
      },
      "vrr-od": {
        title: "Sincronizando Overdrive com a Taxa de Quadros",
        detail: "Em monitores com VRR, overdrive muito agressivo calibrado para 240 Hz pode gerar inverse ghosting quando o jogo roda a 80–110 FPS; prefira o nível estável sem artefatos."
      }
    },
    xrays: [
      {
        question: "A etiqueta '1 ms' na caixa do monitor garante 1 ms real em todas as transições sem rastro?",
        answer: "Não. Muitas vezes refere-se a condições específicas de teste ou overdrive extremo com inverse ghosting; medições reais avaliam o tempo médio e erros de transição."
      },
      {
        question: "Aumentar o overdrive sempre melhora o movimento na tela?",
        answer: "Não. Overdrive excessivo cria inverse ghosting (halos visíveis atrás de elementos em movimento rápido)."
      },
      {
        question: "Ativar HDR no Windows ou console em qualquer monitor melhora a imagem automaticamente?",
        answer: "Não. Displays sem bom brilho de pico, contraste ou mapeamento de tons adequado podem parecer lavados ou com altas luzes estouradas em HDR."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "O que é 'inverse ghosting' em um monitor?",
        options: [
          "Rastro/halo gerado por excesso de overdrive (sobretensão) na transição de pixels",
          "Aumento da resolução nativa do painel de 1080p para 4K",
          "Redução automática do consumo de energia da fonte do PC"
        ],
        correct: 0,
        explanation: "Inverse ghosting ocorre quando o overdrive força a transição além do ponto ideal, produzindo halos visíveis no movimento."
      },
      {
        id: "q2",
        prompt: "Qual característica distingue painéis OLED de IPS e VA tradicionais?",
        options: [
          "Pixels autoemissivos que podem desligar individualmente, entregando contraste muito alto e transições rápidas",
          "Uso obrigatório de lâmpada fluorescente traseira",
          "Ausência de taxa de atualização em Hz"
        ],
        correct: 0,
        explanation: "Cada pixel OLED emite sua própria luz, permitindo pretos profundos e comutação rápida."
      },
      {
        id: "q3",
        prompt: "Qual é a duração aproximada de um quadro a 144 Hz?",
        options: [
          "Cerca de 6,94 ms (1000 / 144)",
          "Exatamente 50,0 ms",
          "100,0 ms"
        ],
        correct: 0,
        explanation: "1000 ms divididos por 144 atualizações por segundo equivalem a aproximadamente 6,94 ms por quadro."
      }
    ],
    references: [
      {
        category: "Testes de Monitores e TVs",
        items: [
          {
            title: "RTINGS — Monitor & TV Reviews",
            url: "https://www.rtings.com/monitor",
            note: "Medições de tempo de resposta, overdrive, contraste, HDR e VRR."
          },
          {
            title: "Monitors Unboxed / Hardware Unboxed — Display Testing",
            url: "https://www.youtube.com/@MonitorsUnboxed",
            note: "Análises práticas de painéis, calibração, overdrive e custo-benefício."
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

  function initDisplaySim() {
    const panelEl = document.getElementById("disp-panel");
    const hzEl = document.getElementById("disp-hz");
    const odEl = document.getElementById("disp-od");
    const hdrEl = document.getElementById("disp-hdr");

    const metricsEl = document.getElementById("disp-metrics");
    const diagEl = document.getElementById("disp-diag");

    const btnBal = document.getElementById("disp-cmd-bal");
    const btnOdHigh = document.getElementById("disp-cmd-odhigh");
    const btnReset = document.getElementById("disp-cmd-reset");

    if (!panelEl || !metricsEl) return;

    function update() {
      const panel = panelEl.value;
      const hz = Number(hzEl.value);
      const od = odEl.value;
      const hdr = hdrEl.value;

      const windowMs = (1000 / hz).toFixed(1);

      let motionStatus = "Limpo";
      let motionSub = "Transição dentro da janela";
      let warnMotion = false;

      if (od === "high" && panel !== "oled") {
        motionStatus = "Inverse Ghosting";
        motionSub = "Overdrive excessivo gera halos";
        warnMotion = true;
      } else if (panel === "va" && od === "low" && hz >= 144) {
        motionStatus = "Rastro / Smearing";
        motionSub = "Transições escuras lentas para alta Hz";
        warnMotion = true;
      } else if (panel === "oled") {
        motionStatus = "Instantâneo (OLED)";
        motionSub = "Sem rastro de cristal líquido";
      }

      const contrastLabel = panel === "oled" ? "Infinito / Muito Alto" : panel === "va" ? "Alto (~3000:1+)" : "Moderado (~1000:1)";
      const modeLabel = hdr === "hdr" ? "HDR Ativo" : "SDR Padrão";
      const modeSub = hdr === "hdr" ? "Calibre pico de nits e tone mapping" : "Brilho, gamma e nitidez calibrados";

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Painel / Refresh</span>
          <span class="metric-val">${panel.toUpperCase()} · ${hz} Hz</span>
          <span class="metric-sub">Janela do quadro: ${windowMs} ms</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Comportamento em Movimento</span>
          <span class="metric-val ${warnMotion ? "is-warn" : ""}">${motionStatus}</span>
          <span class="metric-sub">${motionSub}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Contraste Típico</span>
          <span class="metric-val">${contrastLabel}</span>
          <span class="metric-sub">Overdrive: ${od.toUpperCase()}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Modo de Cor</span>
          <span class="metric-val">${modeLabel}</span>
          <span class="metric-sub">${modeSub}</span>
        </div>
      `;

      let note = "Configuração coerente entre painel, taxa de atualização e overdrive.";
      if (warnMotion) {
        note = "Ajuste o nível de overdrive para evitar halos (inverse ghosting) ou rastro visível em movimento.";
      } else if (hdr === "hdr") {
        note = "Em HDR, confirme se o monitor/TV possui brilho e mapeamento de tons adequados para não perder detalhes.";
      }
      diagEl.innerHTML = `<strong>Diagnóstico de display:</strong> ${note}`;
    }

    [panelEl, hzEl, odEl, hdrEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnBal?.addEventListener("click", () => {
      panelEl.value = "ips";
      hzEl.value = "144";
      odEl.value = "med";
      hdrEl.value = "sdr";
      update();
    });

    btnOdHigh?.addEventListener("click", () => {
      panelEl.value = "ips";
      hzEl.value = "144";
      odEl.value = "high";
      update();
    });

    btnReset?.addEventListener("click", () => {
      panelEl.value = "ips";
      hzEl.value = "144";
      odEl.value = "med";
      hdrEl.value = "sdr";
      update();
    });

    update();
  }

  function initCalibrationTabs() {
    const tabsEl = document.getElementById("cal-tabs");
    const outEl = document.getElementById("cal-output");
    if (!tabsEl || !outEl) return;

    function selectCal(key) {
      const item = data.calibration[key];
      if (!item) return;

      tabsEl.querySelectorAll(".cal-tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.cl === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".cal-tab");
      if (!tab) return;
      selectCal(tab.dataset.cl);
    });

    selectCal("sdr");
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
    initDisplaySim();
    initCalibrationTabs();
    renderXRay();
    renderQuiz();
    renderReferences();
    initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();