(() => {
  const FALLBACK_CONTENT = { xrays: [], quiz: [], references: [] };

  function initRamCalculatorAndRace() {
    const rateEl = document.getElementById("ram-rate");
    const clEl = document.getElementById("ram-cl");
    const chanEl = document.getElementById("ram-channels");
    const rivalEl = document.getElementById("ram-rival");
    const canvas = document.getElementById("ram-race-canvas");
    const raceBadge = document.getElementById("ram-race-badge");
    const btnRace = document.getElementById("ram-run-race");

    const rateVal = document.getElementById("ram-rate-val");
    const clVal = document.getElementById("ram-cl-val");
    const metricsEl = document.getElementById("ram-metrics");

    if (!rateEl || !clEl || !metricsEl || !canvas) return;

    let animId = null;
    let raceProgress = 1.0;

    function getParams() {
      const rate = Number(rateEl.value);
      const cl = Number(clEl.value);
      const channels = Number(chanEl.value);
      const [rRate, rCl, rChan] = rivalEl.value.split("-").map(Number);

      return {
        user: {
          label: `Seu Kit (${rate} CL${cl} · ${channels === 2 ? "Dual" : "Single"})`,
          rate,
          cl,
          channels,
          ns: (cl * 2000) / rate,
          gbs: (rate * 8 * channels) / 1000
        },
        rival: {
          label: `Rival (${rRate} CL${rCl} · ${rChan === 2 ? "Dual" : "Single"})`,
          rate: rRate,
          cl: rCl,
          channels: rChan,
          ns: (rCl * 2000) / rRate,
          gbs: (rRate * 8 * rChan) / 1000
        }
      };
    }

    function drawRace(tNorm) {
      const ctx = canvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = canvas.width;
      const h = canvas.height;
      const { user, rival } = getParams();

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      const padL = 16;
      const padR = 18;
      const trackW = w - padL - padR;

      // Section 1: CAS Latency Race (lower ns arrives sooner!)
      ctx.fillStyle = c.textMuted;
      ctx.font = "bold 10px monospace";
      ctx.fillText("1. LATÊNCIA ATÉ O 1º BYTE (MENOR ns = CHEGA PRIMEIRO)", padL, 18);

      const maxNs = Math.max(20, user.ns, rival.ns);
      const nsScale = Math.min(1, tNorm);
      // At race end (tNorm=1), fastest kit reaches 100% of track; slower kit arrives proportionally behind
      const minNs = Math.min(user.ns, rival.ns);
      const userCasPos = Math.min(1, (minNs / user.ns) * nsScale);
      const rivalCasPos = Math.min(1, (minNs / rival.ns) * nsScale);

      const drawBar = (y, label, progress, valueText, isRed) => {
        ctx.fillStyle = c.bgSubtle;
        ctx.fillRect(padL, y, trackW, 22);
        ctx.strokeStyle = c.borderColor;
        ctx.strokeRect(padL, y, trackW, 22);

        ctx.fillStyle = isRed ? c.accentRed : c.textPrimary;
        ctx.fillRect(padL, y, Math.max(4, trackW * progress), 22);

        ctx.fillStyle = c.textPrimary;
        ctx.font = "11px monospace";
        ctx.fillText(`${label} — ${valueText}`, padL, y - 5);
      };

      drawBar(38, user.label, userCasPos, `${user.ns.toFixed(2)} ns`, true);
      drawBar(78, rival.label, rivalCasPos, `${rival.ns.toFixed(2)} ns`, false);

      // Section 2: Sustained Bandwidth Transfer
      ctx.fillStyle = c.textMuted;
      ctx.font = "bold 10px monospace";
      ctx.fillText("2. TRANSFERÊNCIA DE TEXTURA 64 MB (MAIOR GB/s = MAIS RÁPIDO)", padL, 122);

      const maxGbs = Math.max(user.gbs, rival.gbs);
      const userBwPos = Math.min(1, (user.gbs / maxGbs) * nsScale);
      const rivalBwPos = Math.min(1, (rival.gbs / maxGbs) * nsScale);

      drawBar(142, `Banda Seu Kit (${user.channels === 2 ? "2 vias" : "1 via"})`, userBwPos, `${user.gbs.toFixed(1)} GB/s`, true);
      drawBar(180, `Banda Rival (${rival.channels === 2 ? "2 vias" : "1 via"})`, rivalBwPos, `${rival.gbs.toFixed(1)} GB/s`, false);
    }

    function startRace() {
      if (animId) cancelAnimationFrame(animId);
      raceProgress = 0.02;
      raceBadge.textContent = "SIMULANDO ACESSO...";
      function step() {
        raceProgress = Math.min(1, raceProgress + 0.032);
        drawRace(raceProgress);
        if (raceProgress < 1) {
          animId = requestAnimationFrame(step);
        } else {
          const { user, rival } = getParams();
          const diffNs = (rival.ns - user.ns).toFixed(2);
          raceBadge.textContent = Number(diffNs) > 0
            ? `SEU KIT ${diffNs} ns MAIS RÁPIDO`
            : Number(diffNs) < 0
              ? `RIVAL ${Math.abs(Number(diffNs)).toFixed(2)} ns MAIS RÁPIDO`
              : "EMPATE EM LATÊNCIA (ns)";
        }
      }
      animId = requestAnimationFrame(step);
    }

    function update() {
      const { user, rival } = getParams();
      rateVal.textContent = `${user.rate} MT/s`;
      clVal.textContent = `CL${user.cl}`;

      const realClockMhz = (user.rate / 2).toFixed(0);
      let note = "Latência equilibrada para jogos.";
      if (user.ns <= 10.5) note = "Baixa latência de coluna para a faixa.";
      else if (user.ns >= 13.0) note = "Latência alta: avalie se a banda extra compensa.";

      const bwRatio = (user.gbs / rival.gbs).toFixed(2);

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Latência Real (CAS)</span>
          <span class="metric-val ${user.ns > 13 ? "is-highlight" : ""}">${user.ns.toFixed(2)} ns</span>
          <span class="metric-sub">${note}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Largura de Banda Teórica</span>
          <span class="metric-val">${user.gbs.toFixed(1)} GB/s</span>
          <span class="metric-sub">${bwRatio}x em relação ao kit rival</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Clock I/O Real</span>
          <span class="metric-val">${realClockMhz} MHz</span>
          <span class="metric-sub">${user.channels === 2 ? "Dual Channel (128-bit)" : "Single Channel (64-bit)"}</span>
        </div>
      `;

      if (raceProgress >= 1) drawRace(1);
    }

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.preset;
        if (preset === "ddr4-3200-16") { rateEl.value = "3200"; clEl.value = "16"; }
        else if (preset === "ddr4-3600-16") { rateEl.value = "3600"; clEl.value = "16"; }
        else if (preset === "ddr5-6000-30") { rateEl.value = "6000"; clEl.value = "30"; }
        else if (preset === "ddr5-7200-34") { rateEl.value = "7200"; clEl.value = "34"; }
        update();
        startRace();
      });
    });

    [rateEl, clEl, chanEl, rivalEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnRace?.addEventListener("click", startRace);
    document.addEventListener("ggr-theme-change", () => drawRace(raceProgress));

    update();
  }

  function initSlotAndPagingLab() {
    const slotsRow = document.getElementById("dimm-slots-row");
    const statusEl = document.getElementById("slot-status");
    const btnDual = document.getElementById("slot-preset-dual");
    const btnSingle = document.getElementById("slot-preset-single");
    const btnClear = document.getElementById("slot-preset-clear");

    if (slotsRow && statusEl) {
      const occupied = new Set(["A2", "B2"]);

      function renderSlots() {
        slotsRow.querySelectorAll(".dimm-slot-btn").forEach((btn) => {
          const slot = btn.dataset.slot;
          const active = occupied.has(slot);
          btn.classList.toggle("is-populated", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        const list = [...occupied];
        const hasA = list.some((s) => s.startsWith("A"));
        const hasB = list.some((s) => s.startsWith("B"));

        let mode = "Sem módulos instalados";
        let advice = "Clique em um ou mais slots para simular a instalação.";

        if (list.length === 0) {
          mode = "Nenhum pente instalado";
          advice = "O sistema não iniciará sem memória RAM instalada.";
        } else if (list.length === 1) {
          mode = `Single Channel (1 pente em ${list[0]})`;
          advice = list[0] === "A2"
            ? "Bom posicionamento para 1 pente em muitos manuais; adicionar um segundo pente em B2 ativará Dual Channel."
            : "Verifique o manual da placa para saber qual slot é o primeiro indicado para 1 módulo.";
        } else if (hasA && hasB) {
          const isIdealTwo = list.length === 2 && occupied.has("A2") && occupied.has("B2");
          mode = `Dual Channel ativo (${list.length} pentes: ${list.join(", ")})`;
          advice = isIdealTwo
            ? "Configuração ideal (A2 + B2) para 2 módulos na maioria das placas de 4 slots."
            : "Canais A e B ocupados. Se usar apenas 2 pentes, confira se A2 + B2 oferece melhor estabilidade/XMP.";
        } else {
          mode = `Apenas um canal ocupado (${list.join(", ")})`;
          advice = "Módulos no mesmo canal limitam o paralelismo entre canais A e B. Distribua entre os canais A e B.";
        }

        statusEl.innerHTML = `<strong>Modo detectado:</strong> ${mode} — ${advice}`;
      }

      slotsRow.addEventListener("click", (e) => {
        const btn = e.target.closest(".dimm-slot-btn");
        if (!btn) return;
        const slot = btn.dataset.slot;
        if (occupied.has(slot)) occupied.delete(slot);
        else occupied.add(slot);
        renderSlots();
      });

      btnDual?.addEventListener("click", () => {
        occupied.clear(); occupied.add("A2"); occupied.add("B2"); renderSlots();
      });
      btnSingle?.addEventListener("click", () => {
        occupied.clear(); occupied.add("A2"); renderSlots();
      });
      btnClear?.addEventListener("click", () => {
        occupied.clear(); renderSlots();
      });
      renderSlots();
    }

    // Paging / Capacity Simulator
    const appsBox = document.getElementById("paging-apps");
    const barFill = document.getElementById("paging-bar-fill");
    const pagingStatus = document.getElementById("paging-status");
    const capLabel = document.getElementById("paging-cap-label");
    if (!appsBox || !barFill || !pagingStatus) return;

    let capacityGb = 16;

    function updatePaging() {
      const usedGb = [...appsBox.querySelectorAll(".btn-ghost.is-active")].reduce(
        (acc, b) => acc + Number(b.dataset.gb || 0),
        0
      );
      const pct = Math.min(100, Math.round((usedGb / capacityGb) * 100));
      const overflowGb = Math.max(0, usedGb - capacityGb);

      capLabel.textContent = `CAPACIDADE: ${capacityGb} GB`;
      barFill.style.width = `${pct}%`;
      barFill.classList.toggle("is-overflow", overflowGb > 0);

      if (overflowGb > 0) {
        pagingStatus.innerHTML = `<strong style="color:var(--accent-red)">PAGINAÇÃO ATIVA (${usedGb.toFixed(1)} GB / ${capacityGb} GB):</strong> Faltam ${overflowGb.toFixed(1)} GB de RAM física. O sistema grava dados temporários no SSD (Pagefile), gerando engasgos (stutter) ao girar a câmera ou alternar janelas.`;
      } else {
        const freeGb = (capacityGb - usedGb).toFixed(1);
        pagingStatus.innerHTML = `<strong>Folga na RAM (${usedGb.toFixed(1)} GB / ${capacityGb} GB):</strong> Restam ${freeGb} GB livres para cache de arquivos do sistema, sem pressão de paginação em disco.`;
      }
    }

    document.querySelectorAll("[data-ram-cap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        capacityGb = Number(btn.dataset.ramCap);
        document.querySelectorAll("[data-ram-cap]").forEach((b) => b.classList.toggle("is-active", b === btn));
        updatePaging();
      });
    });

    appsBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-app]");
      if (!btn) return;
      btn.classList.toggle("is-active");
      updatePaging();
    });

    updatePaging();
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initRamCalculatorAndRace();
    initSlotAndPagingLab();

    core.mountTopicShell({
      slug: "memoria-ram",
      checklist: {
        badge: "VALIDAÇÃO DA MEMÓRIA RAM",
        heading: "Checklist Prático de Instalação & BIOS",
        items: [
          { id: "ram-slots", title: "Slots A2 e B2 (Dual Channel)", detail: "Para 2 módulos, encaixar nos slots prioritários A2 e B2 (ou conforme diagrama do manual)." },
          { id: "ram-click", title: "Trava Clicada dos Dois Lados", detail: "Pressionar firmemente até ouvir o clique das travas e conferir alinhamento dos contatos." },
          { id: "ram-xmp", title: "XMP / EXPO Ativado na UEFI", detail: "Sem XMP/EXPO, DDR4 inicia em 2133/2400 MT/s e DDR5 em 4800 MT/s." },
          { id: "ram-cpuz", title: "Conferência no CPU-Z / Gerenciador", detail: "Confirmar Channel # = 2 x 64-bit (ou Dual) e DRAM Frequency igual à metade dos MT/s anunciados." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "memoria-ram");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();