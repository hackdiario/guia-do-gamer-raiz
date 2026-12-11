(() => {
  const FALLBACK_CONTENT = {
    isolation: {
      "ctd-bsod": {
        title: "Crash em Jogos (CTD) ou Tela Azul (BSOD)",
        detail: "Desative temporariamente overclocks/undervolts, teste a memória (perfil padrão vs. XMP/EXPO e pentes individuais) e verifique Visualizador de Eventos / WHEA para identificar se há erro recorrente de hardware ou driver."
      },
      "uv-tune": {
        title: "Ajuste Seguro de Undervolt / Curva",
        detail: "Aplique reduções graduais e teste tanto cargas pesadas quanto transições de baixa carga/idle. Se houver instabilidade ou WHEA, reduza o offset até obter margem segura."
      },
      "power-off": {
        title: "Desligamento Repentino ou Tela Preta Sob Carga",
        detail: "Verifique temperaturas de CPU/GPU/VRM, cabos de alimentação bem encaixados e estabilidade da entrega de energia em picos de consumo da GPU."
      }
    },
    xrays: [
      {
        question: "Se um teste de estresse sintético rodar por 10 minutos sem erro, o sistema está 100% livre de instabilidade em jogos?",
        answer: "Não. Jogos combinam cargas variáveis de CPU, GPU e RAM, transições rápidas de boost e interações de driver que exigem validação em cenários reais também."
      },
      {
        question: "Alterar tensão, frequência da RAM e curva da GPU ao mesmo tempo facilita achar a causa de um crash?",
        answer: "Não. Mudar várias variáveis simultaneamente mascara qual ajuste causou a falha; isole uma mudança por vez."
      },
      {
        question: "Mensagens de erro WHEA podem ocorrer mesmo sem tela azul imediata?",
        answer: "Sim. Erros corrigidos de hardware podem aparecer nos logs do sistema antes de evoluírem para travamentos ou crashes visíveis."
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

  function initDbgSim() {
    const uvEl = document.getElementById("dbg-uv");
    const ramEl = document.getElementById("dbg-ram");
    const stressEl = document.getElementById("dbg-stress");
    const logEl = document.getElementById("dbg-log");

    const uvVal = document.getElementById("dbg-uv-val");
    const metricsEl = document.getElementById("dbg-metrics");
    const diagEl = document.getElementById("dbg-diag");

    const btnStable = document.getElementById("dbg-cmd-stable");
    const btnAgg = document.getElementById("dbg-cmd-agg");
    const btnReset = document.getElementById("dbg-cmd-reset");

    if (!uvEl || !metricsEl) return;

    function update() {
      const uv = Number(uvEl.value);
      const ram = ramEl.value;
      const stress = stressEl.value;
      const log = logEl.value;

      uvVal.textContent = `${uv} mV`;

      let riskScore = 0;
      if (uv <= -45) riskScore += 2;
      else if (uv <= -25) riskScore += 1;

      if (ram === "oc-tight") riskScore += 2;
      else if (ram === "xmp") riskScore += 1;

      if (log === "whea") riskScore += 3;

      let status = "Estável";
      let sub = "Margem adequada para validação";
      let warn = false;

      if (riskScore >= 4) {
        status = "Alto Risco / Instável";
        sub = "Alta chance de WHEA, crash ou BSOD";
        warn = true;
      } else if (riskScore >= 2) {
        status = "Atenção / Em Teste";
        sub = "Valide com testes e logs sob carga";
        warn = true;
      }

      const powerSaved = Math.abs(uv) * 0.35;

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Estado de Estabilidade</span>
          <span class="metric-val ${warn ? "is-warn" : ""}">${status}</span>
          <span class="metric-sub">${sub}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Offset / Ganho Térmico</span>
          <span class="metric-val">${uv} mV</span>
          <span class="metric-sub">Redução estimada de calor: ~${powerSaved.toFixed(0)}%</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Memória / Cenário</span>
          <span class="metric-val">${ram.toUpperCase()}</span>
          <span class="metric-sub">Teste: ${stress.toUpperCase()}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Logs / WHEA</span>
          <span class="metric-val ${log === "whea" ? "is-warn" : ""}">${log === "whea" ? "Erro Registrado" : "Limpo"}</span>
          <span class="metric-sub">Isole uma mudança por vez</span>
        </div>
      `;

      let note = "Parâmetros dentro de faixa segura para continuidade dos testes.";
      if (log === "whea") {
        note = "Erros WHEA indicam instabilidade de hardware/parâmetros: reduza o offset/OC e revalide antes de prosseguir.";
      } else if (uv <= -45 && ram === "oc-tight") {
        note = "Combinação agressiva de undervolt e timings apertados: se ocorrer crash, isole RAM e CPU/GPU separadamente.";
      }
      diagEl.innerHTML = `<strong>Ação recomendada:</strong> ${note}`;
    }

    [uvEl, ramEl, stressEl, logEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnStable?.addEventListener("click", () => {
      uvEl.value = "-15";
      ramEl.value = "xmp";
      stressEl.value = "game";
      logEl.value = "clean";
      update();
    });

    btnAgg?.addEventListener("click", () => {
      uvEl.value = "-55";
      ramEl.value = "oc-tight";
      stressEl.value = "cpu-burn";
      logEl.value = "whea";
      update();
    });

    btnReset?.addEventListener("click", () => {
      uvEl.value = "-15";
      ramEl.value = "xmp";
      stressEl.value = "game";
      logEl.value = "clean";
      update();
    });

    update();
  }

  function initIsoTabs() {
    const tabsEl = document.getElementById("iso-tabs");
    const outEl = document.getElementById("iso-output");
    if (!tabsEl || !outEl) return;

    function selectIso(key) {
      const item = data.isolation[key];
      if (!item) return;

      tabsEl.querySelectorAll(".iso-tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.is === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".iso-tab");
      if (!tab) return;
      selectIso(tab.dataset.is);
    });

    selectIso("ctd-bsod");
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
    initDbgSim();
    initIsoTabs();
    renderXRay();
    renderQuiz();
    renderReferences();
    initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();