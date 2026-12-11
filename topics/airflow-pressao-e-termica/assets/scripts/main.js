(() => {
  const FALLBACK_CONTENT = {
    mounts: {
      "aio-pos": {
        title: "Posição Correta de Radiadores AIO",
        detail: "Monte o radiador no topo (exaustão) ou na frente/lateral com o topo do radiador acima do nível da bomba. Evite colocar o radiador no piso do gabinete abaixo da bomba, pois bolhas de ar tendem a se acumular no ponto mais alto do circuito e prejudicar a bomba."
      },
      "paste-app": {
        title: "Aplicação de Pasta Térmica e Pressão de Montagem",
        detail: "Limpe resíduos antigos com álcool isopropílico, aplique quantidade moderada (ponto central em IHS padrão ou X/espalhamento fino em encapsulamentos maiores) e aperte os parafusos do cooler em padrão cruzado para distribuir a pressão de forma uniforme."
      },
      "hotspot-check": {
        title: "Como Interpretar Temperatura Média vs. Hotspot",
        detail: "Monitore ambos no HWiNFO64 sob carga contínua. Uma diferença moderada (ex.: 10–15 °C na GPU) é normal; quando o delta dispara e as ventoinhas aceleram ao máximo com clocks caindo, avalie reaplicação de pasta/pads e pressão do dissipador."
      }
    },
    xrays: [
      {
        question: "Qualquer AIO de 120 mm ganha automaticamente de um bom Air Cooler de torre dupla?",
        answer: "Não. Um air cooler de torre dupla bem dimensionado costuma superar AIOs de 120 mm em capacidade térmica e ruído, além de não ter bomba."
      },
      {
        question: "Passar uma camada bem grossa de pasta térmica melhora a transferência de calor?",
        answer: "Não. Pasta térmica tem condutividade menor que o metal do dissipador; o excesso aumenta a espessura da camada e pode sujar o soquete. O objetivo é preencher apenas microimperfeições."
      },
      {
        question: "Comparar temperaturas de inverno (18 °C) com verão (34 °C) sem descontar a ambiente faz sentido?",
        answer: "Não. Subtraia a temperatura ambiente (Delta T) para saber se o sistema de refrigeração realmente mudou de eficiência."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Qual especificação de ventoinha é mais relevante para empurrar ar através de um radiador denso ou filtro restritivo?",
        options: [
          "Pressão estática (mmH₂O)",
          "Apenas iluminação ARGB no aro",
          "Comprimento do cabo PWM"
        ],
        correct: 0,
        explanation: "A pressão estática (mmH₂O) indica a capacidade da ventoinha vencer resistência física como aletas de radiadores e filtros."
      },
      {
        id: "q2",
        prompt: "O que caracteriza um gabinete com pressão levemente positiva?",
        options: [
          "Fluxo efetivo de admissão (intake) maior que o de exaustão (exhaust), favorecendo entrada pelos filtros",
          "Todas as ventoinhas soprando ar para fora do gabinete",
          "Desligar todas as ventoinhas durante jogos pesados"
        ],
        correct: 0,
        explanation: "Quando entra mais ar filtrado do que sai pelas fans de exaustão, o excesso escapa pelas frestas e reduz a entrada de poeira sem filtro."
      },
      {
        id: "q3",
        prompt: "O que indica um delta muito elevado (ex.: > 25 °C) entre a temperatura média da GPU e o sensor Hotspot sob carga?",
        options: [
          "Possível contato desigual do dissipador, baixa pressão de montagem ou degradação/pump-out da pasta térmica",
          "Que o monitor está configurado em 60 Hz",
          "Que o SSD NVMe está sem espaço livre"
        ],
        correct: 0,
        explanation: "Um delta excessivo entre temperatura média e hotspot sugere falha localizada na transferência térmica entre o die e o dissipador."
      }
    ],
    references: [
      {
        category: "Testes Térmicos e Refrigeração",
        items: [
          {
            title: "Gamers Nexus — CPU Cooler, Case Airflow & Thermal Testing",
            url: "https://gamersnexus.net/",
            note: "Metodologia padronizada por Delta T, ruído normalizado e fluxo de ar."
          },
          {
            title: "Noctua — Airflow & Static Pressure Technical Guides",
            url: "https://noctua.at/en/know-how",
            note: "Artigos técnicos sobre curvas P-Q, pressão estática, CFM e orientação de fluxo."
          }
        ]
      },
      {
        category: "Monitoramento de Sensores",
        items: [
          {
            title: "HWiNFO64",
            url: "https://www.hwinfo.com/",
            note: "Leitura detalhada de CPU Package, GPU Core, GPU Hotspot, VRM e rotação de fans."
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

  function initThermalSim() {
    const intakeEl = document.getElementById("th-intake");
    const exhaustEl = document.getElementById("th-exhaust");
    const frontEl = document.getElementById("th-front");
    const coolerEl = document.getElementById("th-cooler");
    const pasteEl = document.getElementById("th-paste");
    const ambEl = document.getElementById("th-amb");

    const intakeVal = document.getElementById("th-intake-val");
    const exhaustVal = document.getElementById("th-exhaust-val");
    const ambVal = document.getElementById("th-amb-val");

    const metricsEl = document.getElementById("th-metrics");
    const diagEl = document.getElementById("th-diag");

    const btnPos = document.getElementById("th-cmd-pos");
    const btnHot = document.getElementById("th-cmd-hot");
    const btnReset = document.getElementById("th-cmd-reset");

    if (!intakeEl || !metricsEl) return;

    function update() {
      const intakeFans = Number(intakeEl.value);
      const exhaustFans = Number(exhaustEl.value);
      const front = frontEl.value;
      const cooler = coolerEl.value;
      const paste = pasteEl.value;
      const ambient = Number(ambEl.value);

      intakeVal.textContent = `${intakeFans} ${intakeFans === 1 ? "fan" : "fans"}`;
      exhaustVal.textContent = `${exhaustFans} ${exhaustFans === 1 ? "fan" : "fans"}`;
      ambVal.textContent = `${ambient}°C`;

      const frontEfficiency = front === "mesh" ? 1.0 : 0.62;
      const effectiveIntake = intakeFans * frontEfficiency;
      const netBalance = effectiveIntake - exhaustFans;

      let pressureMode = "Neutra";
      if (netBalance >= 0.4) pressureMode = "Levemente Positiva";
      else if (netBalance <= -0.4) pressureMode = "Negativa";

      const casePenalty = Math.max(0, 12 - Math.round((effectiveIntake + exhaustFans) * 2.1)) + (front === "restricted" ? 5 : 0);
      const coolerDelta = cooler === "aio360" ? 36 : cooler === "tower" ? 42 : 56;
      const pastePenalty = paste === "aged" ? 11 : 0;

      const cpuTemp = ambient + coolerDelta + casePenalty + pastePenalty;
      const gpuTemp = ambient + 38 + casePenalty + Math.round(pastePenalty * 0.7);
      const hotspotDelta = paste === "aged" ? 24 : 13;
      const gpuHotspot = gpuTemp + hotspotDelta;

      const highTemp = cpuTemp >= 90 || gpuHotspot >= 98;

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Regime de Pressão</span>
          <span class="metric-val">${pressureMode}</span>
          <span class="metric-sub">Intake efetivo: ${effectiveIntake.toFixed(1)} vs Exhaust: ${exhaustFans}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Temp. CPU / Delta T</span>
          <span class="metric-val ${cpuTemp >= 90 ? "is-warn" : ""}">${cpuTemp}°C (&Delta;T ${cpuTemp - ambient}°C)</span>
          <span class="metric-sub">Cooler: ${cooler.toUpperCase()}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">GPU Média / Hotspot</span>
          <span class="metric-val ${gpuHotspot >= 98 ? "is-warn" : ""}">${gpuTemp}°C / ${gpuHotspot}°C</span>
          <span class="metric-sub">Delta Hotspot: +${hotspotDelta}°C</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Ambiente / Pasta</span>
          <span class="metric-val ${paste === "aged" ? "is-warn" : ""}">${ambient}°C · ${paste === "fresh" ? "Pasta OK" : "Pasta Degradada"}</span>
          <span class="metric-sub">Frente: ${front === "mesh" ? "Mesh" : "Fechada"}</span>
        </div>
      `;

      let note = "Fluxo equilibrado e margem térmica saudável.";
      if (paste === "aged") {
        note = "Delta de hotspot elevado (+24°C) e acréscimo térmico: revise a pasta térmica e a pressão de montagem do dissipador.";
      } else if (front === "restricted") {
        note = "Painel frontal fechado reduz a entrada real de ar; fans de maior pressão estática e boa exaustão ajudam a compensar.";
      } else if (highTemp) {
        note = "Temperaturas elevadas sob carga: melhore o fluxo do gabinete ou dimensione um cooler superior.";
      }
      diagEl.innerHTML = `<strong>Diagnóstico térmico:</strong> ${note}`;
    }

    [intakeEl, exhaustEl, frontEl, coolerEl, pasteEl, ambEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnPos?.addEventListener("click", () => {
      intakeEl.value = "3";
      exhaustEl.value = "2";
      frontEl.value = "mesh";
      coolerEl.value = "tower";
      pasteEl.value = "fresh";
      ambEl.value = "25";
      update();
    });

    btnHot?.addEventListener("click", () => {
      intakeEl.value = "2";
      exhaustEl.value = "1";
      frontEl.value = "restricted";
      coolerEl.value = "stock";
      pasteEl.value = "aged";
      ambEl.value = "32";
      update();
    });

    btnReset?.addEventListener("click", () => {
      intakeEl.value = "3";
      exhaustEl.value = "2";
      frontEl.value = "mesh";
      coolerEl.value = "tower";
      pasteEl.value = "fresh";
      ambEl.value = "25";
      update();
    });

    update();
  }

  function initMountTabs() {
    const tabsEl = document.getElementById("mount-tabs");
    const outEl = document.getElementById("mount-output");
    if (!tabsEl || !outEl) return;

    function selectMount(key) {
      const item = data.mounts[key];
      if (!item) return;

      tabsEl.querySelectorAll(".mount-tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.mt === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".mount-tab");
      if (!tab) return;
      selectMount(tab.dataset.mt);
    });

    selectMount("aio-pos");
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
    initThermalSim();
    initMountTabs();
    renderXRay();
    renderQuiz();
    renderReferences();
    initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();