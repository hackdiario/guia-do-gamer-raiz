(() => {
  const FALLBACK_CONTENT = {
    zones: {
      eps: { badge: "ALIMENTAÇÃO CPU", title: "Conector EPS 8-pin (CPU_PWR)", desc: "Fornece a linha dedicada de 12V para os estágios reguladores do processador.", meta: "Não confunda cabo PCIe de GPU (6+2 pin) com EPS de CPU (4+4 pin)." },
      vrm: { badge: "REGULAÇÃO DE TENSÃO", title: "VRM e Dissipadores", desc: "Converte 12V em Vcore estável usando PWM controller, drivers, MOSFETs/DrMOS, chokes e capacitores.", meta: "Dissipadores em contato térmico com MOSFETs reduzem thermal throttling sob carga contínua." },
      socket: { badge: "INTERFACE DO PROCESSADOR", title: "Socket da CPU", desc: "Conecta fisicamente e eletricamente o processador à placa-mãe.", meta: "Verifique compatibilidade de geração e versão mínima de BIOS antes da instalação." },
      ram: { badge: "MEMÓRIA DO SISTEMA", title: "Slots DIMM (DDR4 / DDR5)", desc: "Conectam os módulos ao controlador da CPU. Em placas de 4 slots, A2 e B2 são prioritários para 2 pentes.", meta: "Ative XMP ou EXPO na BIOS após validar estabilidade." },
      atx: { badge: "ALIMENTAÇÃO PRINCIPAL", title: "Conector ATX 24-pin", desc: "Distribui 12V, 5V, 3,3V e sinais de controle de energia da fonte para a placa-mãe.", meta: "Certifique-se de que o conector esteja totalmente travado antes do boot." },
      m2: { badge: "ARMAZENAMENTO NVMe", title: "Slots M.2 (NVMe / PCIe)", desc: "O primeiro slot usa pistas diretas da CPU; slots extras usam o chipset ou dividem pistas.", meta: "Em alguns modelos, usar certos slots M.2 desativa portas SATA específicas." },
      pcie: { badge: "BARRAMENTO DE EXPANSÃO", title: "Slots PCIe x16 e Expansão", desc: "O slot principal conecta a GPU às pistas PCIe diretas do processador.", meta: "Confira no manual se há divisão de pistas em configurações multi-dispositivo." },
      chipset: { badge: "HUB DE I/O", title: "Chipset (PCH / FCH)", desc: "Gerencia USB, SATA, rede/áudio e slots secundários via link dedicado com a CPU.", meta: "O dissipador do chipset deve permanecer desobstruído." }
    },
    xrays: [],
    quiz: [],
    references: []
  };

  let data = FALLBACK_CONTENT;

  function initMoboMap() {
    const zones = document.querySelectorAll(".mobo-zone");
    const badgeEl = document.getElementById("inspector-badge");
    const titleEl = document.getElementById("inspector-title");
    const descEl = document.getElementById("inspector-desc");
    const metaEl = document.getElementById("inspector-meta");
    if (!zones.length || !titleEl) return;

    function selectZone(key) {
      const info = data.zones?.[key];
      if (!info) return;
      zones.forEach((el) => el.classList.toggle("is-selected", el.dataset.zone === key));
      badgeEl.textContent = info.badge;
      titleEl.textContent = info.title;
      descEl.textContent = info.desc;
      metaEl.innerHTML = `<strong>Nota técnica:</strong> ${info.meta}`;
    }

    zones.forEach((zone) => {
      const key = zone.dataset.zone;
      zone.addEventListener("mouseenter", () => selectZone(key));
      zone.addEventListener("click", () => selectZone(key));
    });
  }

  function initLaneRouter() {
    const container = document.getElementById("lane-devices");
    const barsEl = document.getElementById("lane-bars");
    const statusEl = document.getElementById("lane-status");
    if (!container || !barsEl || !statusEl) return;

    const active = new Set(["gpu", "m2_1"]);

    function update() {
      container.querySelectorAll(".lane-slot-btn").forEach((btn) => {
        btn.classList.toggle("is-active", active.has(btn.dataset.dev));
      });

      const hasGpu = active.has("gpu");
      const hasM2Shared = active.has("m2_2");
      const hasM2Chipset = active.has("m2_3");
      const hasSata56 = active.has("sata56");
      const hasCapture = active.has("capture");

      const gpuLanes = hasGpu ? (hasM2Shared ? 8 : 16) : 0;
      const cpuNvmeLanes = (active.has("m2_1") ? 4 : 0) + (hasM2Shared ? 4 : 0);
      const pchLoad = (hasM2Chipset ? 4 : 0) + (hasCapture ? 4 : 0) + (hasSata56 ? 2 : 0);
      const pchConflict = hasM2Chipset && hasSata56;

      barsEl.innerHTML = `
        <div class="lane-bar-card">
          <div>GPU PCIe_1: <strong>${hasGpu ? `x${gpuLanes}` : "Vazio"}</strong></div>
          <div class="lane-track"><div class="lane-fill ${hasM2Shared && hasGpu ? "is-warn" : ""}" style="width:${(gpuLanes / 16) * 100}%"></div></div>
          <span>${hasM2Shared && hasGpu ? "Bifurcação: x16 → x8" : "Largura total sem corte"}</span>
        </div>
        <div class="lane-bar-card">
          <div>Pistas M.2 na CPU: <strong>${cpuNvmeLanes} / 8</strong></div>
          <div class="lane-track"><div class="lane-fill" style="width:${(cpuNvmeLanes / 8) * 100}%"></div></div>
          <span>${active.has("m2_1") ? "M.2_1 dedicado ativo" : "M.2_1 livre"}</span>
        </div>
        <div class="lane-bar-card">
          <div>Link Chipset (DMI/PCIe): <strong>${pchLoad} / 8</strong></div>
          <div class="lane-track"><div class="lane-fill ${pchConflict || pchLoad >= 8 ? "is-warn" : ""}" style="width:${Math.min(100, (pchLoad / 8) * 100)}%"></div></div>
          <span>${pchConflict ? "CONFLITO M.2_3 × SATA 5/6" : "Tráfego I/O normal"}</span>
        </div>
      `;

      const notes = [];
      if (hasGpu && hasM2Shared) {
        notes.push("M.2_2 compartilhado ativou bifurcação: a GPU caiu de x16 para x8 (em PCIe 4.0/5.0 o impacto costuma ser pequeno, mas em placas de entrada x8 ou PCIe 3.0 pode limitar).");
      }
      if (pchConflict) {
        notes.push("Conflito típico de manual: popular o M.2_3 do chipset desabilita as portas SATA 5 e 6.");
      }
      if (pchLoad >= 8 && !pchConflict) {
        notes.push("Chipset com carga simultânea alta: evite competir gravação pesada entre múltiplos NVMe no PCH.");
      }
      if (!notes.length) {
        notes.push("Roteamento limpo: GPU em largura máxima e sem desativação de portas SATA.");
      }

      statusEl.innerHTML = `<strong>Leitura do Diagrama de Pistas:</strong> ${notes.join(" ")}`;
    }

    container.addEventListener("click", (e) => {
      const btn = e.target.closest(".lane-slot-btn");
      if (!btn) return;
      const dev = btn.dataset.dev;
      if (active.has(dev)) active.delete(dev);
      else active.add(dev);
      update();
    });

    update();
  }

  function initSimulator() {
    const cpuSelect = document.getElementById("sim-cpu");
    const vrmSelect = document.getElementById("sim-vrm");
    const ioSelect = document.getElementById("sim-io");
    const outputEl = document.getElementById("sim-output");
    if (!cpuSelect || !vrmSelect || !ioSelect || !outputEl) return;

    function updateSim() {
      const cpuTdp = Number(cpuSelect.value);
      const vrmTier = vrmSelect.value;
      const ioMode = ioSelect.value;

      let vrmRisk = "Baixo — folga térmica adequada.";
      let vrmAlert = false;

      if (cpuTdp >= 170 && vrmTier === "basic") {
        vrmRisk = "Crítico — alto risco de thermal throttling severo e instabilidade.";
        vrmAlert = true;
      } else if (cpuTdp >= 170 && vrmTier === "mid") {
        vrmRisk = "Moderado/Alto — exige bom airflow no gabinete e monitoramento de VRM.";
        vrmAlert = true;
      } else if (cpuTdp >= 105 && vrmTier === "basic") {
        vrmRisk = "Alto — placas sem dissipador podem reduzir clock em carga contínua.";
        vrmAlert = true;
      } else if (vrmTier === "pro") {
        vrmRisk = "Baixo — margem térmica sólida para cargas sustentadas.";
      }

      let pcieStatus = "GPU em x16 nativo (sem divisão de pistas detectada).";
      let pcieAlert = false;
      let portsNote = "Sem conflito de portas SATA/M.2 no cenário base.";

      if (ioMode === "multi") {
        pcieStatus = "Atenção: múltiplos dispositivos podem dividir pistas (x16 → x8).";
        pcieAlert = true;
        portsNote = "Verifique no manual portas SATA desativadas ou slots M.2 no chipset.";
      }

      const verdict =
        vrmAlert || pcieAlert
          ? "Configuração exige validação no manual da placa-mãe e monitoramento com HWiNFO64/GPU-Z."
          : "Configuração equilibrada para o perfil selecionado.";

      outputEl.innerHTML = `
        <div class="sim-metric"><span>VRM &amp; Térmica</span><strong class="${vrmAlert ? "status-alert" : ""}">${vrmRisk}</strong></div>
        <div class="sim-metric"><span>Barramento PCIe</span><strong class="${pcieAlert ? "status-alert" : ""}">${pcieStatus}</strong></div>
        <div class="sim-metric"><span>I/O &amp; Armazenamento</span><strong>${portsNote}</strong></div>
        <div class="sim-metric"><span>Veredito</span><strong class="${vrmAlert || pcieAlert ? "status-alert" : ""}">${verdict}</strong></div>
      `;
    }

    [cpuSelect, vrmSelect, ioSelect].forEach((el) => el.addEventListener("change", updateSim));
    updateSim();
  }

  function initMotherboardLab() {
    const cpuEl = document.getElementById("lab-cpu-profile");
    const vrmEl = document.getElementById("lab-vrm-quality");
    const loadEl = document.getElementById("lab-load");
    const airEl = document.getElementById("lab-airflow");
    const vcoreEl = document.getElementById("lab-vcore");
    const slotsEl = document.getElementById("lab-slots");

    const loadVal = document.getElementById("lab-load-val");
    const airVal = document.getElementById("lab-airflow-val");
    const vcoreVal = document.getElementById("lab-vcore-val");
    const telemetryEl = document.getElementById("lab-telemetry");
    const diagLogEl = document.getElementById("lab-diag-log");

    const btnPrime = document.getElementById("lab-cmd-prime");
    const btnEco = document.getElementById("lab-cmd-eco");
    const btnReset = document.getElementById("lab-cmd-reset");

    const svgVrm = document.getElementById("svg-vrm");
    const svgVrmTxt = document.getElementById("svg-vrm-txt");
    const svgCpu = document.getElementById("svg-cpu");
    const svgCpuClk = document.getElementById("svg-cpu-clk");
    const svgCpuTmp = document.getElementById("svg-cpu-tmp");
    const svgPcie = document.getElementById("svg-pcie");
    const svgPcieTxt = document.getElementById("svg-pcie-txt");
    const svgM2Txt = document.getElementById("svg-m2-txt");
    const svgPchTxt = document.getElementById("svg-pch-txt");

    const lineVrm = document.getElementById("hist-line-vrm");
    const lineClock = document.getElementById("hist-line-clock");
    const lineCurrent = document.getElementById("hist-line-current");

    if (!cpuEl || !telemetryEl) return;

    const history = [];
    const MAX_POINTS = 30;

    function toPolylinePoints(values, minVal, maxVal, width, height, pad) {
      if (!values.length) return "";
      const usableW = width - pad * 2;
      const usableH = height - pad * 2;
      const stepX = values.length > 1 ? usableW / (MAX_POINTS - 1) : 0;

      return values
        .map((v, idx) => {
          const clamped = Math.max(minVal, Math.min(maxVal, v));
          const ratio = (clamped - minVal) / (maxVal - minVal || 1);
          const x = (pad + idx * stepX).toFixed(1);
          const y = (height - pad - ratio * usableH).toFixed(1);
          return `${x},${y}`;
        })
        .join(" ");
    }

    function renderHistoryChart() {
      if (!lineVrm || !lineClock || !lineCurrent) return;
      lineVrm.setAttribute("points", toPolylinePoints(history.map((i) => i.vrmTempC), 25, 125, 360, 110, 8));
      lineClock.setAttribute("points", toPolylinePoints(history.map((i) => i.effectiveClockGhz), 2.0, 6.0, 360, 110, 8));
      lineCurrent.setAttribute("points", toPolylinePoints(history.map((i) => i.vcoreCurrentA), 10, 260, 360, 110, 8));
    }

    function compute() {
      const baseTdp = Number(cpuEl.value);
      const vrmTier = vrmEl.value;
      const loadPct = Number(loadEl.value) / 100;
      const airflowPct = Number(airEl.value) / 100;
      const vcoreOffset = Number(vcoreEl.value);
      const slotsMode = slotsEl.value;

      const ambientC = Math.round(30 - airflowPct * 11);
      loadVal.textContent = `${Math.round(loadPct * 100)}%`;
      airVal.textContent = `${airflowPct >= 0.7 ? "Alto" : airflowPct >= 0.35 ? "Médio" : "Baixo"} (${ambientC}°C)`;
      vcoreVal.textContent = `${vcoreOffset >= 0 ? "+" : ""}${vcoreOffset.toFixed(2)} V`;

      const vcore = Math.max(0.95, 1.2 + vcoreOffset + loadPct * 0.08);
      const voltageFactor = Math.pow(vcore / 1.2, 2);
      const idleFactor = 0.14 + 0.86 * Math.pow(loadPct, 1.15);
      const packagePowerW = Math.round(baseTdp * idleFactor * voltageFactor);

      const vcoreCurrentA = Math.round(packagePowerW / vcore);
      const eps12vCurrentA = (packagePowerW / (12 * 0.88)).toFixed(1);

      const vrmCap = { basic: 0.65, mid: 1.0, pro: 1.45 }[vrmTier];
      const coolingGain = 14 * airflowPct + (vrmTier === "pro" ? 9 : vrmTier === "mid" ? 4 : 0);
      const vrmHeat = (packagePowerW / (95 * vrmCap)) * 56 - coolingGain;
      const vrmTempC = Math.max(ambientC + 4, Math.round(ambientC + Math.max(4, vrmHeat)));

      const vrmLimitC = vrmTier === "basic" ? 95 : vrmTier === "mid" ? 105 : 112;
      const vrmThrottling = vrmTempC >= vrmLimitC;

      const cpuTempC = Math.max(
        ambientC + 6,
        Math.round(ambientC + 12 + (packagePowerW / Math.max(65, baseTdp)) * 42 - airflowPct * 10)
      );
      const cpuThrottling = cpuTempC >= 95;

      const baseClockGhz = baseTdp === 65 ? 4.6 : baseTdp === 105 ? 5.1 : 5.5;
      const targetClockGhz = baseClockGhz * (0.78 + 0.22 * loadPct + vcoreOffset * 0.5);
      let effectiveClockGhz = targetClockGhz;

      if (vrmThrottling || cpuThrottling) {
        const excess = Math.max(
          vrmThrottling ? (vrmTempC - vrmLimitC) * 0.035 : 0,
          cpuThrottling ? (cpuTempC - 95) * 0.04 : 0
        );
        effectiveClockGhz = Math.max(2.4, targetClockGhz * (1 - Math.min(0.45, excess + 0.12)));
      }

      const isThrottling = vrmThrottling || cpuThrottling;
      const gpuBus = slotsMode === "shared" ? "PCIe 4.0 x8 (Compartilhado)" : "PCIe 4.0 x16 (Dedicado)";
      const m2Bus = slotsMode === "shared" ? "M.2_1 CPU + M.2_2/3 PCH" : "M.2_1 CPU Gen4 x4";
      const ioState = slotsMode === "shared" ? "SATA 5/6 podem desativar" : "Todos os barramentos livres";

      telemetryEl.innerHTML = `
        <div class="telemetry-card">
          <span class="telemetry-label">Corrente Vcore / EPS 12V</span>
          <span class="telemetry-value ${vcoreCurrentA > 150 ? "is-warn" : ""}">${vcoreCurrentA} A / ${eps12vCurrentA} A</span>
          <span class="telemetry-sub">Vcore ~${vcore.toFixed(2)}V · ${packagePowerW}W</span>
        </div>
        <div class="telemetry-card">
          <span class="telemetry-label">Temperatura VRM / CPU</span>
          <span class="telemetry-value ${isThrottling ? "is-warn" : ""}">${vrmTempC}°C / ${cpuTempC}°C</span>
          <span class="telemetry-sub">Limite VRM: ${vrmLimitC}°C</span>
        </div>
        <div class="telemetry-card">
          <span class="telemetry-label">Clock Efetivo CPU</span>
          <span class="telemetry-value ${isThrottling ? "is-warn" : ""}">${effectiveClockGhz.toFixed(2)} GHz</span>
          <span class="telemetry-sub">${isThrottling ? "THROTTLING ATIVO" : "Estável sem queda"}</span>
        </div>
        <div class="telemetry-card">
          <span class="telemetry-label">PCIe GPU & I/O</span>
          <span class="telemetry-value ${slotsMode === "shared" ? "is-warn" : ""}">${slotsMode === "shared" ? "x8 / Compartilhado" : "x16 Nativo"}</span>
          <span class="telemetry-sub">${ioState}</span>
        </div>
      `;

      svgVrmTxt.textContent = `VRM: ${vrmTempC}°C`;
      svgCpuClk.textContent = `${effectiveClockGhz.toFixed(2)} GHz`;
      svgCpuTmp.textContent = `${cpuTempC}°C`;
      svgPcieTxt.textContent = `GPU: ${gpuBus}`;
      svgM2Txt.textContent = m2Bus;
      svgPchTxt.textContent = slotsMode === "shared" ? "CARGA I/O ALTA" : "I/O NORMAL";

      svgVrm.style.stroke = vrmThrottling ? "var(--accent-red)" : "currentColor";
      svgCpu.style.stroke = isThrottling ? "var(--accent-red)" : "currentColor";
      svgPcie.style.stroke = slotsMode === "shared" ? "var(--accent-red)" : "currentColor";

      let diagText = "Sistema operando dentro das margens térmicas e elétricas.";
      if (vrmThrottling) {
        diagText = `Alerta VRM (${vrmTempC}°C >= ${vrmLimitC}°C): corrente de ${vcoreCurrentA}A aqueceu os estágios de potência e reduziu o clock para ${effectiveClockGhz.toFixed(2)} GHz.`;
      } else if (cpuThrottling) {
        diagText = `Alerta térmico na CPU (${cpuTempC}°C): clock reduzido para ${effectiveClockGhz.toFixed(2)} GHz para proteger o silício.`;
      } else if (slotsMode === "shared") {
        diagText = `Atenção de barramento: com múltiplas unidades M.2/expansão, confira se a GPU cai de x16 para x8 e se portas SATA são desativadas.`;
      }

      diagLogEl.innerHTML = `<strong>Diagnóstico em tempo real:</strong> ${diagText}`;

      history.push({ vrmTempC, effectiveClockGhz, vcoreCurrentA });
      if (history.length > MAX_POINTS) history.shift();
      renderHistoryChart();
    }

    [cpuEl, vrmEl, loadEl, airEl, vcoreEl, slotsEl].forEach((ctrl) => {
      ctrl.addEventListener("input", compute);
      ctrl.addEventListener("change", compute);
    });

    btnPrime?.addEventListener("click", () => {
      cpuEl.value = "170";
      loadEl.value = "100";
      vcoreEl.value = "0.08";
      compute();
    });

    btnEco?.addEventListener("click", () => {
      cpuEl.value = "105";
      loadEl.value = "65";
      vcoreEl.value = "-0.04";
      airEl.value = "70";
      compute();
    });

    btnReset?.addEventListener("click", () => {
      history.length = 0;
      cpuEl.value = "105";
      vrmEl.value = "mid";
      loadEl.value = "85";
      airEl.value = "50";
      vcoreEl.value = "0";
      slotsEl.value = "clean";
      compute();
    });

    compute();
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    data = await core.loadTopicContent(FALLBACK_CONTENT);

    initMoboMap();
    initLaneRouter();
    initSimulator();
    initMotherboardLab();

    core.mountTopicShell({
      slug: "placa-mae",
      checklist: {
        badge: "INSPEÇÃO DA PLACA-MÃE",
        heading: "Inspeção Pré-Montagem da Placa-Mãe",
        items: [
          { id: "pm-standoffs", title: "Espaçadores no Gabinete", detail: "Conferir se há espaçadores metálicos apenas nos furos correspondentes ao formato ATX/mATX (evita curto na traseira do PCB)." },
          { id: "pm-socket", title: "Pinos do Socket / Tampa", detail: "Inspecionar pinos LGA sem entortamento antes de assentar a CPU com zero força." },
          { id: "pm-eps", title: "Cabo EPS 4+4 (CPU_PWR)", detail: "Encaixar firme no topo esquerdo — nunca usar cabo PCIe 6+2 de GPU nesse conector." },
          { id: "pm-m2-pad", title: "Película do Thermal Pad M.2", detail: "Remover o plástico protetor do dissipador M.2 antes de parafusar o SSD NVMe." },
          { id: "pm-dimm", title: "Slots A2 e B2", detail: "Para 2 módulos de RAM, instalar nos slots recomendados pelo manual (geralmente A2 e B2)." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "placa-mae");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
