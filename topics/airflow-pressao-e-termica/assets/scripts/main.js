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

  function initThermalSim() {
    const slotGrid = document.getElementById("fan-slot-grid");
    const frontEl = document.getElementById("th-front");
    const coolerEl = document.getElementById("th-cooler");
    const pasteEl = document.getElementById("th-paste");
    const ambEl = document.getElementById("th-amb");
    const ambVal = document.getElementById("th-amb-val");

    const metricsEl = document.getElementById("th-metrics");
    const diagEl = document.getElementById("th-diag");
    const badgeEl = document.getElementById("th-wind-badge");
    const canvas = document.getElementById("airflow-canvas");

    const btnPos = document.getElementById("th-cmd-pos");
    const btnNeg = document.getElementById("th-cmd-neg");
    const btnHot = document.getElementById("th-cmd-hot");
    const btnReset = document.getElementById("th-cmd-reset");

    if (!slotGrid || !metricsEl || !canvas) return;

    // 6 fan slots inside chassis
    const slots = [
      { id: "f1", label: "Frente Sup.", pos: "front", mode: "intake" },
      { id: "f2", label: "Frente Meio", pos: "front", mode: "intake" },
      { id: "f3", label: "Frente Inf.", pos: "front", mode: "intake" },
      { id: "t1", label: "Topo Frente", pos: "top", mode: "off" },
      { id: "t2", label: "Topo Traseira", pos: "top", mode: "exhaust" },
      { id: "r1", label: "Traseira", pos: "rear", mode: "exhaust" }
    ];

    const particles = [];
    for (let i = 0; i < 48; i += 1) {
      particles.push({
        x: 130 + Math.random() * 480,
        y: 35 + Math.random() * 185,
        vx: 1.5,
        vy: 0,
        heat: 0,
        dust: false
      });
    }

    let simState = {
      netBalance: 1,
      frontEfficiency: 1.0,
      negative: false,
      conflict: false
    };

    function cycleMode(slot) {
      slot.mode = slot.mode === "intake" ? "exhaust" : slot.mode === "exhaust" ? "off" : "intake";
      renderSlots();
      update();
    }

    function renderSlots() {
      const modeText = { intake: "→ Intake", exhaust: "← Exhaust", off: "Desligada" };
      slotGrid.innerHTML = slots
        .map(
          (s) => `
          <button type="button" class="fan-slot-btn ${s.mode === "intake" ? "is-intake" : s.mode === "exhaust" ? "is-exhaust" : ""}" data-slot="${s.id}">
            <span>${s.label}</span>
            <strong>${modeText[s.mode]}</strong>
          </button>`
        )
        .join("");
    }

    slotGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slot]");
      if (!btn) return;
      const s = slots.find((item) => item.id === btn.dataset.slot);
      if (s) cycleMode(s);
    });

    function update() {
      const front = frontEl.value;
      const cooler = coolerEl.value;
      const paste = pasteEl.value;
      const ambient = Number(ambEl.value);
      ambVal.textContent = `${ambient}°C`;

      const intakeFans = slots.filter((s) => s.mode === "intake").length;
      const exhaustFans = slots.filter((s) => s.mode === "exhaust").length;

      const frontIntakes = slots.filter((s) => s.pos === "front" && s.mode === "intake").length;
      const otherIntakes = intakeFans - frontIntakes;

      const frontEfficiency = front === "mesh" ? 1.0 : 0.58;
      const effectiveIntake = frontIntakes * frontEfficiency + otherIntakes * 0.9;
      const netBalance = effectiveIntake - exhaustFans;

      const conflict = slots.some((s) => s.pos === "front" && s.mode === "exhaust") &&
        slots.some((s) => s.pos === "rear" && s.mode === "intake");

      let pressureMode = "Neutra";
      if (netBalance >= 0.4) pressureMode = "Levemente Positiva";
      else if (netBalance <= -0.4) pressureMode = "Negativa";

      const negative = netBalance <= -0.4;
      simState = { netBalance, frontEfficiency, negative, conflict };

      const flowScore = effectiveIntake + exhaustFans - (conflict ? 1.8 : 0);
      const casePenalty = Math.max(0, 14 - Math.round(flowScore * 2.2)) + (front === "restricted" ? 5 : 0);
      const coolerDelta = cooler === "aio360" ? 36 : cooler === "tower" ? 42 : 56;
      const pastePenalty = paste === "aged" ? 11 : 0;

      const cpuTemp = ambient + coolerDelta + casePenalty + pastePenalty;
      const gpuTemp = ambient + 38 + casePenalty + Math.round(pastePenalty * 0.7);
      const hotspotDelta = paste === "aged" ? 24 : 13;
      const gpuHotspot = gpuTemp + hotspotDelta;
      const highTemp = cpuTemp >= 90 || gpuHotspot >= 98;

      if (badgeEl) {
        badgeEl.textContent = conflict
          ? "ALERTA: Fluxos opostos em conflito!"
          : negative
            ? "Pressão Negativa · Poeira entrando por frestas"
            : `${pressureMode} · ${intakeFans} Intake / ${exhaustFans} Exhaust`;
      }

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Regime de Pressão</span>
          <span class="metric-val ${negative ? "is-warn" : ""}">${pressureMode}</span>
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
          <span class="metric-sub">Frente: ${front === "mesh" ? "Mesh" : "Vidro Fechado"}</span>
        </div>
      `;

      let note = "Fluxo frontal para traseira/topo alinhado com pressão levemente positiva.";
      if (conflict) {
        note = "Fluxo invertido/em conflito: fans na mesma rota estão soprando contra si mesmas, prendendo ar quente no meio do gabinete.";
      } else if (paste === "aged") {
        note = "Delta de hotspot elevado (+24°C) por pasta térmica degradada ou montagem sem pressão uniforme.";
      } else if (negative) {
        note = "Pressão negativa (mais exaustão que admissão): partículas externas entram sem filtro pelas frestas traseiras do gabinete.";
      } else if (front === "restricted") {
        note = "Painel frontal fechado estrangula o intake das fans frontais, elevando a temperatura interna.";
      } else if (highTemp) {
        note = "Temperatura elevada sob carga: adicione mais fluxo de entrada ou melhore o cooler da CPU.";
      }
      diagEl.innerHTML = `<strong>Diagnóstico térmico:</strong> ${note}`;
    }

    function drawWindTunnel() {
      const ctx = canvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = canvas.width;
      const h = canvas.height;

      const boxX = 120;
      const boxY = 26;
      const boxW = 500;
      const boxH = 198;

      // Update particles
      const baseSpeed = Math.max(0.7, (2.2 * simState.frontEfficiency) - (simState.conflict ? 0.9 : 0));
      const topExhaust = slots.filter((s) => s.pos === "top" && s.mode === "exhaust").length;
      const rearExhaust = slots.find((s) => s.id === "r1")?.mode === "exhaust";
      const frontIntake = slots.filter((s) => s.pos === "front" && s.mode === "intake").length;

      particles.forEach((p) => {
        if (p.dust) {
          p.x -= 1.2;
          p.y -= 0.35;
          if (p.x < boxX + 80 || p.y < boxY + 10) {
            p.x = boxX + boxW + 25;
            p.y = boxY + boxH - 18 - Math.random() * 45;
          }
          return;
        }

        const dirX = frontIntake > 0 || rearExhaust ? 1 : -0.6;
        p.vx = dirX * baseSpeed;
        p.vy = topExhaust > 0 && p.x > 330 ? -0.95 : Math.sin(p.x * 0.03) * 0.25;

        p.x += p.vx;
        p.y += p.vy;

        // Heat up near GPU/CPU
        if (p.x > 250 && p.x < 500) {
          p.heat = Math.min(1, p.heat + 0.035);
        }

        // Respawn
        if (p.x > boxX + boxW + 30 || p.x < boxX - 35 || p.y < boxY - 24 || p.y > boxY + boxH + 10) {
          if (simState.negative && Math.random() < 0.28) {
            p.dust = true;
            p.x = boxX + boxW + 25;
            p.y = boxY + boxH - 18 - Math.random() * 40;
          } else {
            p.dust = false;
            p.heat = 0;
            p.x = boxX - 20;
            p.y = boxY + 25 + Math.random() * (boxH - 45);
          }
        }
      });

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      // Chassis outline
      ctx.fillStyle = c.bgSurface;
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = c.borderStrong;
      ctx.lineWidth = 2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      // Front panel restriction bar
      ctx.fillStyle = frontEl.value === "restricted" ? c.accentRed : c.borderColor;
      ctx.fillRect(boxX - 8, boxY, 6, boxH);

      // CPU Cooler & GPU internal silhouettes
      ctx.fillStyle = c.bgSubtle;
      ctx.strokeStyle = c.borderColor;
      ctx.lineWidth = 1.3;
      ctx.fillRect(320, 68, 105, 58);
      ctx.strokeRect(320, 68, 105, 58);
      ctx.fillStyle = c.textPrimary;
      ctx.font = "10px monospace";
      ctx.fillText(coolerEl.value === "aio360" ? "BLOCO AIO" : "CPU COOLER", 336, 100);

      ctx.fillStyle = c.bgSubtle;
      ctx.fillRect(255, 148, 225, 34);
      ctx.strokeRect(255, 148, 225, 34);
      ctx.fillStyle = c.textPrimary;
      ctx.fillText("GPU (PLACA DE VÍDEO)", 305, 169);

      // Draw 6 Fan Slots on chassis
      const slotCoords = {
        f1: { x: boxX + 4, y: boxY + 14, w: 16, h: 46 },
        f2: { x: boxX + 4, y: boxY + 74, w: 16, h: 46 },
        f3: { x: boxX + 4, y: boxY + 134, w: 16, h: 46 },
        t1: { x: boxX + 180, y: boxY + 4, w: 66, h: 14 },
        t2: { x: boxX + 290, y: boxY + 4, w: 66, h: 14 },
        r1: { x: boxX + boxW - 20, y: boxY + 34, w: 16, h: 58 }
      };

      slots.forEach((s) => {
        const sc = slotCoords[s.id];
        ctx.fillStyle = s.mode === "off" ? c.bgSubtle : s.mode === "intake" ? c.textPrimary : c.accentRed;
        ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
      });

      // Draw particles
      particles.forEach((p) => {
        if (p.dust) {
          ctx.fillStyle = c.textMuted;
          ctx.fillRect(p.x, p.y, 4, 4);
        } else {
          ctx.fillStyle = p.heat > 0.45 ? c.accentRed : c.textPrimary;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Side labels
      ctx.fillStyle = c.textMuted;
      ctx.font = "10px monospace";
      ctx.fillText(frontEl.value === "mesh" ? "FRENTE MESH" : "VIDRO FECHADO", 16, 128);
      ctx.fillText("TRASEIRA", boxX + boxW + 14, 72);
      if (simState.negative) {
        ctx.fillStyle = c.accentRed;
        ctx.fillText("← POEIRA SEM FILTRO", boxX + boxW + 12, 198);
      }

      requestAnimationFrame(drawWindTunnel);
    }

    [frontEl, coolerEl, pasteEl, ambEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnPos?.addEventListener("click", () => {
      slots[0].mode = "intake"; slots[1].mode = "intake"; slots[2].mode = "intake";
      slots[3].mode = "off"; slots[4].mode = "exhaust"; slots[5].mode = "exhaust";
      frontEl.value = "mesh";
      coolerEl.value = "tower";
      pasteEl.value = "fresh";
      ambEl.value = "25";
      renderSlots();
      update();
    });

    btnNeg?.addEventListener("click", () => {
      slots[0].mode = "intake"; slots[1].mode = "off"; slots[2].mode = "off";
      slots[3].mode = "exhaust"; slots[4].mode = "exhaust"; slots[5].mode = "exhaust";
      frontEl.value = "mesh";
      renderSlots();
      update();
    });

    btnHot?.addEventListener("click", () => {
      slots[0].mode = "intake"; slots[1].mode = "intake"; slots[2].mode = "off";
      slots[3].mode = "off"; slots[4].mode = "off"; slots[5].mode = "exhaust";
      frontEl.value = "restricted";
      coolerEl.value = "stock";
      pasteEl.value = "aged";
      ambEl.value = "32";
      renderSlots();
      update();
    });

    btnReset?.addEventListener("click", () => btnPos.click());

    renderSlots();
    update();
    requestAnimationFrame(drawWindTunnel);
  }

  function initMountTabs(data) {
    const tabsEl = document.getElementById("mount-tabs");
    const outEl = document.getElementById("mount-output");
    if (!tabsEl || !outEl) return;

    function selectMount(key) {
      const item = data.mounts?.[key] || FALLBACK_CONTENT.mounts[key];
      if (!item) return;

      tabsEl.querySelectorAll(".tab-btn").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.mt === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".tab-btn");
      if (!tab) return;
      selectMount(tab.dataset.mt);
    });

    selectMount("aio-pos");
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initThermalSim();
    initMountTabs(data);

    core.mountTopicShell({
      slug: "airflow-pressao-e-termica",
      checklist: {
        badge: "TÉRMICA & AIRFLOW NA BANCADA",
        heading: "Checklist de Fluxo de Ar e Pasta Térmica",
        items: [
          { id: "air-orient", title: "Orientação das Ventoinhas Conferida", detail: "Frente/base jogando ar para dentro (intake) e traseira/topo jogando para fora (exhaust)." },
          { id: "air-filtros", title: "Filtros de Poeira Limpos", detail: "Telas magnéticas frontais e inferiores lavadas/aspiradas regularmente para não estrangular o CFM." },
          { id: "air-bomba", title: "Bomba do AIO Abaixo do Topo do Radiador", detail: "Evita que bolhas de ar fiquem presas na bomba e causem ruído ou falha prematura." },
          { id: "air-hotspot", title: "Delta Core vs. Hotspot Conferido", detail: "Verificar se a diferença entre média e hotspot da GPU está abaixo de ~20 °C em carga máxima." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "airflow-pressao-e-termica");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();