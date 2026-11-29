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

  function initPerSim() {
    const pollEl = document.getElementById("per-poll");
    const swEl = document.getElementById("per-switch");
    const weightEl = document.getElementById("per-weight");
    const dpiEl = document.getElementById("per-dpi");

    const weightVal = document.getElementById("per-weight-val");
    const dpiVal = document.getElementById("per-dpi-val");
    const metricsEl = document.getElementById("per-metrics");
    const diagEl = document.getElementById("per-diag");

    const btnComp = document.getElementById("per-cmd-comp");
    const btn8k = document.getElementById("per-cmd-8k");
    const btnReset = document.getElementById("per-cmd-reset");

    if (!pollEl || !metricsEl) return;

    function update() {
      const hz = Number(pollEl.value);
      const sw = swEl.value;
      const weight = Number(weightEl.value);
      const dpi = Number(dpiEl.value);

      weightVal.textContent = `${weight} g`;
      dpiVal.textContent = `${dpi} DPI`;

      const intervalMs = (1000 / hz).toFixed(2);
      const cpuLoad = hz >= 8000 ? "Alta (8k reportes/s)" : hz >= 4000 ? "Moderada-Alta (4k/s)" : "Baixa / Padrão";
      const swLabel = sw === "hall" ? "Hall Effect / RT" : sw === "opt" ? "Óptico" : "Mecânico";
      const weightClass = weight <= 60 ? "Ultralight" : weight <= 78 ? "Leve / Médio" : "Pesado";

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Polling / Intervalo</span>
          <span class="metric-val">${hz} Hz · ${intervalMs} ms</span>
          <span class="metric-sub">Intervalo máximo entre reportes</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Carga de Reportes CPU</span>
          <span class="metric-val ${hz >= 8000 ? "is-warn" : ""}">${cpuLoad}</span>
          <span class="metric-sub">${hz >= 4000 ? "Verifique estabilidade e bateria" : "Baixo impacto no sistema"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Atuação Selecionada</span>
          <span class="metric-val">${swLabel}</span>
          <span class="metric-sub">DPI configurado: ${dpi}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Perfil de Massa</span>
          <span class="metric-val">${weight} g (${weightClass})</span>
          <span class="metric-sub">Consistência depende do formato e pegada</span>
        </div>
      `;

      let note = "Configuração equilibrada para consistência e resposta.";
      if (hz >= 8000) {
        note = "Em 8000 Hz, teste em jogo: se houver stutter ou queda de bateria sem ganho prático, 1000 Hz ou 2000 Hz costuma ser mais equilibrado.";
      } else if (dpi >= 2400) {
        note = "DPI elevado exige ajuste proporcional da sensibilidade no jogo para não ficar rápido demais na mira.";
      }
      diagEl.innerHTML = `<strong>Leitura prática:</strong> ${note}`;
    }

    [pollEl, swEl, weightEl, dpiEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnComp?.addEventListener("click", () => {
      pollEl.value = "1000";
      swEl.value = "opt";
      weightEl.value = "58";
      dpiEl.value = "1600";
      update();
    });

    btn8k?.addEventListener("click", () => {
      pollEl.value = "8000";
      update();
    });

    btnReset?.addEventListener("click", () => {
      pollEl.value = "1000";
      swEl.value = "opt";
      weightEl.value = "62";
      dpiEl.value = "1600";
      update();
    });

    update();
  }

  function initErgoTabs() {
    const tabsEl = document.getElementById("ergo-tabs");
    const outEl = document.getElementById("ergo-output");
    if (!tabsEl || !outEl) return;

    function selectErgo(key) {
      const item = data.ergonomics[key];
      if (!item) return;

      tabsEl.querySelectorAll(".ergo-tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.eg === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".ergo-tab");
      if (!tab) return;
      selectErgo(tab.dataset.eg);
    });

    selectErgo("claw");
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
    initPerSim();
    initErgoTabs();
    renderXRay();
    renderQuiz();
    renderReferences();
    initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();