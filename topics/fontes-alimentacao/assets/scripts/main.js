(() => {
  const FALLBACK_CONTENT = { xrays: [], quiz: [], references: [] };

  function initPsuOscilloscope() {
    const wattsEl = document.getElementById("psu-watts");
    const tierEl = document.getElementById("psu-tier");
    const gpuEl = document.getElementById("psu-gpu-w");
    const cpuEl = document.getElementById("psu-cpu-w");
    const spikeEl = document.getElementById("psu-spike");
    const ambEl = document.getElementById("psu-amb");

    const gpuVal = document.getElementById("psu-gpu-val");
    const cpuVal = document.getElementById("psu-cpu-val");
    const spikeVal = document.getElementById("psu-spike-val");
    const ambVal = document.getElementById("psu-amb-val");
    const telemetryEl = document.getElementById("psu-telemetry");
    const diagLogEl = document.getElementById("psu-diag-log");
    const scopeBadge = document.getElementById("psu-scope-badge");
    const effBadge = document.getElementById("psu-eff-badge");

    const scopeCanvas = document.getElementById("psu-scope-canvas");
    const effCanvas = document.getElementById("psu-eff-canvas");

    const btnPulse = document.getElementById("psu-cmd-pulse");
    const btnHeavy = document.getElementById("psu-cmd-heavy");
    const btnMid = document.getElementById("psu-cmd-mid");
    const btnReset = document.getElementById("psu-cmd-reset");

    if (!wattsEl || !telemetryEl || !scopeCanvas || !effCanvas) return;

    const effPeakMap = { bomba: 0.76, bronze: 0.85, gold: 0.90, platinum: 0.92 };
    let pulseEnergy = 0;
    let phase = 0;
    let metricsState = {};

    function effAtLoad(peak, pct) {
      const x = Math.max(0.05, Math.min(1.0, pct));
      const drop = Math.pow((x - 0.52) * 1.45, 2) * 0.065;
      return Math.max(0.64, peak - drop);
    }

    function compute() {
      const ratedW = Number(wattsEl.value);
      const tier = tierEl.value;
      const gpuW = Number(gpuEl.value);
      const cpuW = Number(cpuEl.value);
      const spikeMult = Number(spikeEl.value);
      const ambC = Number(ambEl.value);

      gpuVal.textContent = `${gpuW} W`;
      cpuVal.textContent = `${cpuW} W`;
      spikeVal.textContent = `${spikeMult.toFixed(1)}x`;
      ambVal.textContent = `${ambC}°C`;

      const dcSustainedW = gpuW + cpuW;
      const dcPeakW = Math.round(gpuW * spikeMult + cpuW * 1.1);
      const loadRatio = dcSustainedW / ratedW;
      const loadPct = Math.round(loadRatio * 100);
      const eff = effAtLoad(effPeakMap[tier] || 0.88, loadRatio);
      const acDrawW = Math.round(dcSustainedW / eff);
      const heatW = Math.max(0, acDrawW - dcSustainedW);

      const useful12vW = tier === "bomba" ? ratedW * 0.72 : ratedW * 0.98;
      const current12vA = (dcSustainedW / 12).toFixed(1);

      const isOverload = dcSustainedW > useful12vW;
      const ocpThreshold = ratedW * (tier === "bomba" ? 1.02 : tier === "bronze" ? 1.25 : 1.85);
      const isPeakTrip = dcPeakW > ocpThreshold;
      const isBomba = tier === "bomba";
      const hasWarn = isOverload || isPeakTrip || isBomba || loadPct > 85;

      metricsState = {
        ratedW,
        tier,
        dcSustainedW,
        dcPeakW,
        loadRatio,
        loadPct,
        eff,
        isOverload,
        isPeakTrip,
        isBomba
      };

      telemetryEl.innerHTML = `
        <div class="telemetry-card">
          <span class="telemetry-label">Carga DC / Rede AC</span>
          <span class="telemetry-value ${isOverload ? "is-warn" : ""}">${dcSustainedW} W / ${acDrawW} W</span>
          <span class="telemetry-sub">Utilização: ${loadPct}% da nominal</span>
        </div>
        <div class="telemetry-card">
          <span class="telemetry-label">Corrente +12V / Calor</span>
          <span class="telemetry-value ${heatW > 85 ? "is-warn" : ""}">${current12vA} A / ${heatW} W</span>
          <span class="telemetry-sub">Eficiência no ponto: ${(eff * 100).toFixed(1)}%</span>
        </div>
        <div class="telemetry-card">
          <span class="telemetry-label">Pico Transiente Estimado</span>
          <span class="telemetry-value ${isPeakTrip ? "is-warn" : ""}">${dcPeakW} W</span>
          <span class="telemetry-sub">Tolerância OCP/OPP: ~${Math.round(ocpThreshold)} W</span>
        </div>
        <div class="telemetry-card">
          <span class="telemetry-label">Estado da PSU</span>
          <span class="telemetry-value ${hasWarn ? "is-warn" : ""}">${isOverload ? "SOBRECARGA" : isPeakTrip ? "DESARME OCP" : hasWarn ? "ATENÇÃO" : "ESTÁVEL"}</span>
          <span class="telemetry-sub">Ambiente: ${ambC}°C</span>
        </div>
      `;

      effBadge.textContent = `EFICIÊNCIA ATUAL: ${(eff * 100).toFixed(1)}% @ ${loadPct}%`;

      let msg = "Potência, ripple e margem transiente dentro da especificação ATX (+12V ±5%).";
      if (isBomba) {
        msg = "Alerta crítico: fonte genérica apresenta ripple elevado e entrega real reduzida no +12V. Clique em 'Disparar Pico' para observar a queda de tensão.";
      } else if (isOverload) {
        msg = `Sobrecarga contínua (${dcSustainedW}W DC acima de ~${Math.round(useful12vW)}W úteis no +12V). Suba a potência nominal da PSU.`;
      } else if (isPeakTrip) {
        msg = `Pico transiente de ${dcPeakW}W excede o limite de excursionamento (${Math.round(ocpThreshold)}W): alto risco de desligamento súbito em jogos pesados.`;
      } else if (loadPct > 85) {
        msg = `Carga em ${loadPct}%: baixa folga para upgrades e maior rotação da ventoinha.`;
      }

      diagLogEl.innerHTML = `<strong>Diagnóstico:</strong> ${msg}`;
      drawEfficiencyCurve();
    }

    function drawEfficiencyCurve() {
      const ctx = effCanvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = effCanvas.width;
      const h = effCanvas.height;
      const padL = 36, padR = 14, padT = 14, padB = 22;
      const uw = w - padL - padR;
      const uh = h - padT - padB;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = c.borderColor;
      ctx.lineWidth = 1;
      [0.7, 0.8, 0.9].forEach((val) => {
        const y = padT + (1 - (val - 0.65) / 0.30) * uh;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.fillStyle = c.textMuted;
        ctx.font = "10px monospace";
        ctx.fillText(`${Math.round(val * 100)}%`, 4, y + 3);
      });

      const peak = effPeakMap[metricsState.tier] || 0.9;
      ctx.strokeStyle = c.textPrimary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const pct = 0.08 + (i / 40) * 0.92;
        const val = effAtLoad(peak, pct);
        const x = padL + pct * uw;
        const y = padT + (1 - (val - 0.65) / 0.30) * uh;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const curPct = Math.min(1.05, Math.max(0.08, metricsState.loadRatio || 0.5));
      const curEff = effAtLoad(peak, curPct);
      const px = padL + Math.min(1, curPct) * uw;
      const py = padT + (1 - (curEff - 0.65) / 0.30) * uh;

      ctx.fillStyle = c.accentRed;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.textMuted;
      ctx.font = "10px monospace";
      ctx.fillText("10%", padL, h - 6);
      ctx.fillText("50% (Ideal)", padL + uw * 0.43, h - 6);
      ctx.fillText("100%", w - 34, h - 6);
    }

    function drawScopeFrame() {
      const ctx = scopeCanvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = scopeCanvas.width;
      const h = scopeCanvas.height;
      const minV = 11.1;
      const maxV = 12.6;
      const toY = (v) => 12 + ((maxV - v) / (maxV - minV)) * (h - 24);

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      // ATX 12V limits (11.40V - 12.60V)
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.accentRed;
      ctx.lineWidth = 1;
      const yMinSpec = toY(11.4);
      ctx.beginPath();
      ctx.moveTo(0, yMinSpec);
      ctx.lineTo(w, yMinSpec);
      ctx.stroke();

      ctx.strokeStyle = c.borderColor;
      const yNom = toY(12.0);
      ctx.beginPath();
      ctx.moveTo(0, yNom);
      ctx.lineTo(w, yNom);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = c.textMuted;
      ctx.font = "10px monospace";
      ctx.fillText("12.00V", 6, yNom - 4);
      ctx.fillStyle = c.accentRed;
      ctx.fillText("11.40V (Limite Mín. ATX)", 6, yMinSpec - 4);

      const rippleAmp = metricsState.isBomba ? 0.14 : metricsState.tier === "bronze" ? 0.045 : 0.018;
      const baseSag = Math.min(0.32, (metricsState.loadRatio || 0.5) * (metricsState.isBomba ? 0.35 : 0.08));
      const spikeSag = pulseEnergy * (metricsState.isBomba ? 0.65 : metricsState.isPeakTrip ? 0.55 : 0.14);

      ctx.strokeStyle = (metricsState.isBomba || metricsState.isPeakTrip || pulseEnergy > 0.35) ? c.accentRed : c.textPrimary;
      ctx.lineWidth = 2;
      ctx.beginPath();

      let latestV = 12.0;
      for (let x = 0; x < w; x += 3) {
        const t = x / w;
        const transientBell = pulseEnergy > 0.01 ? Math.exp(-Math.pow((t - 0.62) * 8, 2)) * spikeSag : 0;
        const ripple = Math.sin(x * 0.25 + phase) * rippleAmp + Math.cos(x * 0.65 - phase * 1.4) * (rippleAmp * 0.45);
        const v = Math.max(11.05, Math.min(12.55, 12.05 - baseSag - transientBell + ripple));
        latestV = v;
        const y = toY(v);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const minObserved = (12.05 - baseSag - spikeSag - rippleAmp).toFixed(2);
      const tripped = Number(minObserved) < 11.4;
      scopeBadge.textContent = `${minObserved} V mín · ${tripped ? "FALHA ATX / OCP" : "DENTRO ATX"}`;
      scopeBadge.style.color = tripped ? "var(--accent-red)" : "";

      if (pulseEnergy > 0.005) {
        pulseEnergy *= 0.965;
      } else {
        pulseEnergy = 0;
      }
      phase += 0.18;
      requestAnimationFrame(drawScopeFrame);
    }

    [wattsEl, tierEl, gpuEl, cpuEl, spikeEl, ambEl].forEach((el) => {
      el.addEventListener("input", compute);
      el.addEventListener("change", compute);
    });

    btnPulse?.addEventListener("click", () => {
      pulseEnergy = 1.0;
    });

    btnHeavy?.addEventListener("click", () => {
      wattsEl.value = "750";
      tierEl.value = "gold";
      gpuEl.value = "420";
      cpuEl.value = "210";
      spikeEl.value = "1.9";
      pulseEnergy = 1.0;
      compute();
    });

    btnMid?.addEventListener("click", () => {
      wattsEl.value = "650";
      tierEl.value = "bronze";
      gpuEl.value = "180";
      cpuEl.value = "110";
      spikeEl.value = "1.3";
      compute();
    });

    btnReset?.addEventListener("click", () => {
      wattsEl.value = "750";
      tierEl.value = "gold";
      gpuEl.value = "260";
      cpuEl.value = "155";
      spikeEl.value = "1.4";
      ambEl.value = "25";
      pulseEnergy = 0;
      compute();
    });

    document.addEventListener("ggr-theme-change", drawEfficiencyCurve);

    compute();
    requestAnimationFrame(drawScopeFrame);
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initPsuOscilloscope();

    core.mountTopicShell({
      slug: "fontes-alimentacao",
      checklist: {
        badge: "SEGURANÇA ELÉTRICA DA PSU",
        heading: "Checklist Elétrico & Cabeamento da Fonte",
        items: [
          { id: "psu-cabos-originais", title: "Cabos Modulares Originais", detail: "Nunca misture cabos modulares de marcas ou modelos diferentes de PSU — a pinagem do lado da fonte não é padronizada." },
          { id: "psu-12v2x6", title: "Encaixe 12V-2x6 / PCIe", detail: "Pressionar até o clique completo sem dobrar o cabo nos primeiros 3–4 cm após o plugue." },
          { id: "psu-cabos-separados", title: "Cabos PCIe Separados", detail: "Em GPUs de 2 ou 3 conectores 8-pin, dê preferência a cabos individuais vindos da PSU em vez de pigtail." },
          { id: "psu-sem-estab", title: "Direto na Tomada / Filtro com DPS", detail: "Evite estabilizadores antigos; utilize filtro de linha com proteção contra surtos (DPS) e aterramento." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "fontes-alimentacao");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();