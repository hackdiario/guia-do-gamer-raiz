(() => {
  const FALLBACK_CONTENT = { xrays: [], quiz: [], references: [] };

  function initConsoleLab() {
    const modeEl = document.getElementById("con-mode");
    const outEl = document.getElementById("con-out");
    const vrrEl = document.getElementById("con-vrr");
    const sceneEl = document.getElementById("con-scene");

    const sceneVal = document.getElementById("con-scene-val");
    const metricsEl = document.getElementById("con-metrics");
    const diagEl = document.getElementById("con-diag");
    const poolLabel = document.getElementById("con-pool-label");
    const poolOs = document.getElementById("pool-os");
    const poolCpu = document.getElementById("pool-cpu");
    const poolGpu = document.getElementById("pool-gpu");

    const canvas = document.getElementById("con-cadence-canvas");
    const cadenceBadge = document.getElementById("con-cadence-badge");

    const btnPerf = document.getElementById("con-cmd-perf");
    const btnBal = document.getElementById("con-cmd-bal");
    const btnFid = document.getElementById("con-cmd-fid");

    if (!modeEl || !metricsEl || !canvas) return;

    let state = { fps: 60, mode: "performance", vrr: true, out: "4k120", scene: 2 };
    let startTime = performance.now();
    let lastSimStep = startTime;
    let simX = 24;
    let refX = 24;

    function update() {
      const mode = modeEl.value;
      const out = outEl.value;
      const vrrOn = vrrEl.value === "on";
      const scene = Number(sceneEl.value);

      sceneVal.textContent = scene === 1 ? "Leve" : scene === 2 ? "Médio" : "Pesado";

      let targetFps = 60;
      if (mode === "fidelity") targetFps = scene === 3 ? 28 : 30;
      else if (mode === "balanced") targetFps = out === "4k60" ? 30 : 40;
      else targetFps = scene === 3 ? 52 : 60;

      if (out === "1080p120" && mode === "performance" && scene === 1) targetFps = 110;

      state = { fps: targetFps, mode, vrr: vrrOn, out, scene };

      // 16 GB GDDR6 Unified Pool allocation
      const osGb = 2.5;
      const cpuGb = mode === "performance" ? 4.4 : 3.9;
      const gpuGb = Number((mode === "fidelity" ? 8.9 : mode === "balanced" ? 8.1 : 7.2) + (scene - 2) * 0.4).toFixed(1);
      const totalUsed = osGb + cpuGb + Number(gpuGb);
      const isTight = totalUsed > 15.2;

      poolOs.style.width = `${(osGb / 16) * 100}%`;
      poolCpu.style.width = `${(cpuGb / 16) * 100}%`;
      poolGpu.style.width = `${Math.min(100 - ((osGb + cpuGb) / 16) * 100, (Number(gpuGb) / 16) * 100)}%`;
      poolGpu.classList.toggle("is-tight", isTight);
      poolLabel.textContent = `SO ${osGb} GB · CPU ${cpuGb} GB · GPU/VRAM ${gpuGb} GB (${totalUsed.toFixed(1)}/16 GB)`;

      const frametimeMs = (1000 / targetFps).toFixed(1);
      const needsHdmi21 = out === "4k120" || mode === "balanced";
      const smoothness = vrrOn
        ? "Suavização VRR ativa em oscilações"
        : "Sem VRR (sujeito a judder/tearing)";

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">FPS Estimado / Frametime</span>
          <span class="metric-val">${targetFps} FPS · ${frametimeMs} ms</span>
          <span class="metric-sub">Modo: ${mode === "fidelity" ? "Fidelidade" : mode === "balanced" ? "Balanceado" : "Desempenho"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Sincronia de Tela</span>
          <span class="metric-val ${!vrrOn ? "is-warn" : ""}">${vrrOn ? "VRR ON" : "VRR OFF"}</span>
          <span class="metric-sub">${smoothness}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Saída &amp; HDMI</span>
          <span class="metric-val">${out.toUpperCase()}</span>
          <span class="metric-sub">${needsHdmi21 ? "Requer HDMI 2.1 (48 Gbps / 120 Hz)" : "Compatível com HDMI 2.0/2.1"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Pool Unificado GDDR6</span>
          <span class="metric-val ${isTight ? "is-warn" : ""}">${totalUsed.toFixed(1)} / 16 GB</span>
          <span class="metric-sub">${isTight ? "Pressão alta: DRS reduz resolução" : "Margem confortável na APU"}</span>
        </div>
      `;

      let msg = "Configuração alinhada entre modo gráfico, pool GDDR6 e saída de vídeo.";
      if (mode === "balanced" && out === "4k60") {
        msg = "Modo 40 FPS requer saída em 120 Hz (divisão exata 120/3 = 40 quadros). Em painel 60 Hz ele trava ou cai para 30 FPS.";
      } else if (needsHdmi21 && !vrrOn) {
        msg = "Em 4K @ 120 Hz, ativar o VRR absorve quedas de 60 para 52 FPS sem o tranco súbito de V-Sync para 30 FPS.";
      } else if (mode === "fidelity") {
        msg = "30 FPS (~33,3 ms por quadro) prioriza resolução interna e Ray Tracing, com maior latência nos comandos.";
      }
      diagEl.innerHTML = `<strong>Leitura prática:</strong> ${msg}`;
      cadenceBadge.textContent = `${targetFps} FPS (${frametimeMs} ms) · ${vrrOn ? "VRR ON" : "VRR OFF"}`;
    }

    function drawCadence(now) {
      const ctx = canvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = canvas.width;
      const h = canvas.height;
      const dt = (now - startTime) / 1000;
      const speedPx = 220; // pixels/sec
      const span = w - 60;

      // Reference 60 FPS continuous track
      refX = 24 + ((dt * speedPx) % span);

      // Selected mode stepped at state.fps
      const frameInterval = 1000 / Math.max(20, state.fps);
      if (now - lastSimStep >= frameInterval) {
        lastSimStep = now;
        const jitter = !state.vrr && state.scene === 3 ? (Math.sin(now * 0.02) * 8) : 0;
        simX = 24 + (((now - startTime) / 1000 * speedPx + jitter) % span);
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      // Track 1: Selected Mode
      ctx.fillStyle = c.textPrimary;
      ctx.font = "11px monospace";
      ctx.fillText(`MODO ATUAL: ~${state.fps} FPS (${(1000 / state.fps).toFixed(1)} ms/quadro)`, 16, 22);
      ctx.fillStyle = c.bgSubtle;
      ctx.fillRect(16, 32, w - 32, 34);
      ctx.strokeStyle = c.borderColor;
      ctx.strokeRect(16, 32, w - 32, 34);
      ctx.fillStyle = c.accentRed;
      ctx.fillRect(simX, 37, 28, 24);

      // Track 2: Reference 60 FPS
      ctx.fillStyle = c.textMuted;
      ctx.fillText("REFERÊNCIA: 60 FPS TRAVADO (16.7 ms/quadro)", 16, 92);
      ctx.fillStyle = c.bgSubtle;
      ctx.fillRect(16, 102, w - 32, 34);
      ctx.strokeStyle = c.borderColor;
      ctx.strokeRect(16, 102, w - 32, 34);
      ctx.fillStyle = c.textPrimary;
      ctx.fillRect(refX, 107, 28, 24);

      requestAnimationFrame(drawCadence);
    }

    [modeEl, outEl, vrrEl, sceneEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnPerf?.addEventListener("click", () => {
      modeEl.value = "performance"; outEl.value = "4k120"; vrrEl.value = "on"; sceneEl.value = "2"; update();
    });
    btnBal?.addEventListener("click", () => {
      modeEl.value = "balanced"; outEl.value = "4k120"; vrrEl.value = "on"; sceneEl.value = "2"; update();
    });
    btnFid?.addEventListener("click", () => {
      modeEl.value = "fidelity"; outEl.value = "4k60"; vrrEl.value = "on"; sceneEl.value = "3"; update();
    });

    update();
    requestAnimationFrame(drawCadence);
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initConsoleLab();

    core.mountTopicShell({
      slug: "arquitetura-consoles",
      checklist: {
        badge: "SETUP CONSOLE + TV HDMI 2.1",
        heading: "Checklist da TV / Monitor",
        items: [
          { id: "con-allm", title: "Modo Jogo / ALLM Ativo", detail: "Evita interpolação e filtros da TV que elevam o input lag no controle." },
          { id: "con-hdmi21", title: "Formato de Sinal Aprimorado", detail: "Habilitar HDMI 2.1 / 4K 120Hz na configuração da porta específica da TV." },
          { id: "con-vrr", title: "VRR Ativo no Console e na Tela", detail: "Reduz screen tearing e absorve quedas de quadros em modos Desempenho/120 Hz." },
          { id: "con-hdr", title: "Calibração HDR (HGIG)", detail: "Calibrar o ponto de corte de branco/preto no sistema do console usando HGIG quando disponível." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "arquitetura-consoles");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();