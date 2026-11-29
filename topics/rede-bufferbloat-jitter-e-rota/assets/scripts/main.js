(() => {
  const FALLBACK_CONTENT = {
    diagnostics: {
      bloat: {
        title: "Ping Dispara Durante Downloads ou Uploads",
        detail: "Sintoma clássico de bufferbloat. Ativar SQM/QoS adequado no roteador e evitar saturação total do upload/download ajuda a manter a latência sob controle."
      },
      "jitter-loss": {
        title: "Oscilação de Jitter ou Perda de Pacotes",
        detail: "Teste via cabo Ethernet para isolar o enlace sem fio. Em Wi-Fi, canais congestionados, distância ou obstáculos aumentam jitter e perda de pacotes."
      },
      "route-nat": {
        title: "Latência Alta Fixa ou Restrição de NAT",
        detail: "Latência base alta em servidores próximos pode indicar rota do ISP; problemas de conectividade P2P ou chat podem envolver NAT estrito/CGNAT."
      }
    },
    xrays: [
      {
        question: "Trocar apenas o servidor DNS reduz o ping para o servidor de jogo em 30 ms?",
        answer: "Não. DNS atua na resolução de nomes; o tempo de ida e volta dos pacotes do jogo depende da rota de rede e do processamento no caminho até o servidor."
      },
      {
        question: "Ter 500 Mbps ou 1 Gbps de plano elimina bufferbloat automaticamente?",
        answer: "Não. Bufferbloat ocorre quando filas acumulam pacotes acima da capacidade de escoamento em algum ponto do caminho, independentemente da velocidade nominal do plano."
      },
      {
        question: "Wi-Fi 6 é sempre idêntico a cabo Ethernet para estabilidade competitiva?",
        answer: "Não. Embora o Wi-Fi 6/6E seja rápido e eficiente, o cabo Ethernet evita interferência de rádio e variações de sinal no ambiente."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "O que é 'bufferbloat' em uma rede doméstica?",
        options: [
          "Acúmulo excessivo de pacotes em filas/buffers sob carga de rede, elevando latência e jitter",
          "Superaquecimento do cabo Cat6 por excesso de megabits",
          "Falta de espaço no SSD para salvar replays"
        ],
        correct: 0,
        explanation: "Buffers grandes demais quando saturados aumentam o tempo de espera dos pacotes, elevando a latência sob carga."
      },
      {
        id: "q2",
        prompt: "O que o 'jitter' mede em uma conexão de rede?",
        options: [
          "A variação/oscilação da latência (RTT) entre pacotes ao longo do tempo",
          "A largura de banda máxima teórica do cabo de fibra",
          "A resolução de textura enviada pelo servidor"
        ],
        correct: 0,
        explanation: "Jitter representa a irregularidade do atraso entre pacotes, impactando a suavidade da comunicação em tempo real."
      },
      {
        id: "q3",
        prompt: "Qual papel o DNS desempenha na experiência online?",
        options: [
          "Traduzir nomes de domínio para endereços IP; não altera diretamente a rota física de pacotes do jogo após resolvido",
          "Substituir o roteador na função de encaminhar pacotes IP",
          "Aumentar a taxa de quadros da GPU"
        ],
        correct: 0,
        explanation: "O DNS resolve endereços de rede; a latência de partida depende do percurso de rede até o servidor."
      }
    ],
    references: [
      {
        category: "Bufferbloat e Qualidade de Rede",
        items: [
          {
            title: "Bufferbloat.net — What Can I Do About Bufferbloat?",
            url: "https://www.bufferbloat.net/projects/bloat/wiki/What_can_I_do_about_Bufferbloat/",
            note: "Explicação técnica sobre filas de rede, bufferbloat e soluções SQM."
          },
          {
            title: "Waveform — Bufferbloat and Internet Speed Test",
            url: "https://www.waveform.com/tools/bufferbloat",
            note: "Teste prático de latência em repouso vs. latência sob carga de download e upload."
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

  function initNetSim() {
    const linkEl = document.getElementById("net-link");
    const loadEl = document.getElementById("net-load");
    const sqmEl = document.getElementById("net-sqm");
    const routeEl = document.getElementById("net-route");

    const loadVal = document.getElementById("net-load-val");
    const metricsEl = document.getElementById("net-metrics");
    const diagEl = document.getElementById("net-diag");

    const btnComp = document.getElementById("net-cmd-comp");
    const btnBloat = document.getElementById("net-cmd-bloat");
    const btnReset = document.getElementById("net-cmd-reset");

    if (!linkEl || !metricsEl) return;

    function update() {
      const link = linkEl.value;
      const load = Number(loadEl.value);
      const sqm = sqmEl.value;
      const route = routeEl.value;

      loadVal.textContent = `${load}%`;

      const basePing = (route === "clean" ? 18 : 42) + (link === "ethernet" ? 0 : link === "wifi6" ? 4 : 12);
      const loadFactor = load / 100;
      const bloatPenalty = sqm === "sqm" ? Math.round(loadFactor * 8) : Math.round(Math.pow(loadFactor, 1.4) * 65);
      const loadedPing = basePing + bloatPenalty;

      const baseJitter = link === "ethernet" ? 1 : link === "wifi6" ? 4 : 14;
      const jitter = baseJitter + (sqm === "none" ? Math.round(loadFactor * 16) : Math.round(loadFactor * 3)) + (route === "congested" ? 6 : 0);

      const loss = link === "wifi-weak" ? (1.8 + loadFactor * 2.2).toFixed(1) : link === "wifi6" && load > 80 ? "0.3" : "0.0";

      const warnPing = loadedPing >= 70 || jitter >= 15 || Number(loss) >= 1.0;

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Ping Base / Sob Carga</span>
          <span class="metric-val ${warnPing ? "is-warn" : ""}">${basePing} ms / ${loadedPing} ms</span>
          <span class="metric-sub">Carga da rede: ${load}% (${sqm === "sqm" ? "SQM ativo" : "Sem SQM"})</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Jitter Estimado</span>
          <span class="metric-val ${jitter >= 15 ? "is-warn" : ""}">&plusmn;${jitter} ms</span>
          <span class="metric-sub">Enlace: ${link.toUpperCase()}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Packet Loss</span>
          <span class="metric-val ${Number(loss) >= 1.0 ? "is-warn" : ""}">${loss}%</span>
          <span class="metric-sub">${Number(loss) > 0 ? "Pode causar engasgos em partidas" : "Sem perda relevante"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Rota ISP</span>
          <span class="metric-val">${route === "clean" ? "Estável" : "Congestionada"}</span>
          <span class="metric-sub">DNS atua na resolução de domínios</span>
        </div>
      `;

      let note = "Conexão estável com baixa oscilação.";
      if (sqm === "none" && load >= 60) {
        note = "Bufferbloat detectado sob carga: o ping sobe bastante quando a banda é exigida. Ativar SQM/QoS ajuda a estabilizar.";
      } else if (link === "wifi-weak") {
        note = "Sinal fraco ou interferência no Wi-Fi eleva jitter e perda de pacotes; priorize cabo Ethernet ou melhore o posicionamento.";
      } else if (route === "congested") {
        note = "Rota do ISP com atraso adicional ou oscilação em horários de pico.";
      }
      diagEl.innerHTML = `<strong>Diagnóstico de rede:</strong> ${note}`;
    }

    [linkEl, loadEl, sqmEl, routeEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnComp?.addEventListener("click", () => {
      linkEl.value = "ethernet";
      loadEl.value = "20";
      sqmEl.value = "sqm";
      routeEl.value = "clean";
      update();
    });

    btnBloat?.addEventListener("click", () => {
      linkEl.value = "wifi-weak";
      loadEl.value = "95";
      sqmEl.value = "none";
      routeEl.value = "congested";
      update();
    });

    btnReset?.addEventListener("click", () => {
      linkEl.value = "ethernet";
      loadEl.value = "15";
      sqmEl.value = "sqm";
      routeEl.value = "clean";
      update();
    });

    update();
  }

  function initDiagTabs() {
    const tabsEl = document.getElementById("diag-tabs");
    const outEl = document.getElementById("diag-output");
    if (!tabsEl || !outEl) return;

    function selectDiag(key) {
      const item = data.diagnostics[key];
      if (!item) return;

      tabsEl.querySelectorAll(".diag-tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.dg === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".diag-tab");
      if (!tab) return;
      selectDiag(tab.dataset.dg);
    });

    selectDiag("bloat");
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
    initNetSim();
    initDiagTabs();
    renderXRay();
    renderQuiz();
    renderReferences();
    initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();