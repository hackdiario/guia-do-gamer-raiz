(() => {
  const FALLBACK_CONTENT = {
    symptoms: {
      "vram-spike": {
        title: "Queda Brusca de FPS e Stutter ao Virar a Câmera / Carregar Áreas",
        detail: "Verifique o consumo de VRAM no overlay (ex.: MSI Afterburner/RTSS ou HWiNFO64). Se a VRAM estiver no teto da placa, reduzir a qualidade de texturas em um nível costuma resolver rapidamente sem perder tanta nitidez quanto baixar a resolução."
      },
      "low-gpu-util": {
        title: "Utilização da GPU Abaixo do Esperado com FPS Baixo",
        detail: "Pode indicar limitação de CPU/thread principal, gargalo de memória/latência, limite de quadros ativo ou cena muito pesada para a CPU. Subir a resolução costuma aumentar a carga na GPU sem necessariamente elevar o limite imposto pela CPU."
      },
      "high-gpu-util": {
        title: "GPU Próxima de 98–100% com Frametime Consistente",
        detail: "Em geral, indica que a GPU está entregando o máximo de desempenho possível para a resolução e os ajustes gráficos atuais — comportamento esperado quando a placa de vídeo é o fator limitante do quadro."
      }
    },
    xrays: [
      {
        question: "Existe uma porcentagem 'mágica' de gargalo que resume qualquer PC?",
        answer: "Não. Calculadoras genéricas de gargalo na internet não medem o motor do jogo, a cena, a resolução, a taxa de atualização nem a memória/latência do sistema."
      },
      {
        question: "FPS médio alto significa jogabilidade lisa sem travadas?",
        answer: "Não. Picos isolados de frametime (stuttering) podem ocorrer mesmo quando a média de FPS parece alta."
      },
      {
        question: "Mais gigabytes de VRAM sempre deixam uma GPU fraca mais rápida?",
        answer: "Não. A capacidade de VRAM evita falta de memória para texturas/buffers, mas o poder de processamento gráfico e a largura de banda continuam determinando a velocidade base da GPU."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Qual métrica revela melhor picos isolados de engasgo (stuttering) que podem ficar disfarçados em uma média alta de quadros?",
        options: [
          "Frametime (tempo por quadro em milissegundos) e percentis baixos de FPS",
          "Apenas o FPS médio da partida inteira",
          "A capacidade nominal do SSD SATA"
        ],
        correct: 0,
        explanation: "O frametime mostra o tempo gasto em cada quadro individual; picos em ms evidenciam engasgos mesmo com média elevada."
      },
      {
        id: "q2",
        prompt: "O que tende a ocorrer quando um jogo exige mais VRAM do que a placa de vídeo possui?",
        options: [
          "Quedas acentuadas de desempenho e stutter por troca de dados fora da VRAM",
          "Aumento automático do clock base da GPU em 500 MHz",
          "Redução do consumo de energia do monitor"
        ],
        correct: 0,
        explanation: "A falta de VRAM força tráfego pela memória principal/barramento e degrada a consistência dos quadros."
      },
      {
        id: "q3",
        prompt: "Se a GPU está em ~55% de uso em 1080p e o FPS não sobe ao reduzir a resolução, qual é a hipótese técnica principal?",
        options: [
          "Outro fator (como CPU/threads, memória ou limite do motor do jogo) está limitando o teto de quadros antes da GPU saturar",
          "A GPU precisa de mais cabo HDMI para ligar",
          "O monitor está com brilho baixo"
        ],
        correct: 0,
        explanation: "Quando diminuir a carga gráfica da GPU não eleva o FPS, o teto de quadros está sendo imposto fora da GPU."
      }
    ],
    references: [
      {
        category: "Análises e Benchmarks de GPU",
        items: [
          {
            title: "TechPowerUp — GPU Reviews & Relative Performance",
            url: "https://www.techpowerup.com/review/",
            note: "Benchmarks em múltiplas resoluções, consumo, temperaturas e frametime."
          },
          {
            title: "Gamers Nexus — GPU Benchmarks & Frametime Analysis",
            url: "https://gamersnexus.net/",
            note: "Análise de médias, 1% / 0.1% lows e consistência de entrega de quadros."
          }
        ]
      },
      {
        category: "Monitoramento e Ferramentas",
        items: [
          {
            title: "GPU-Z",
            url: "https://www.techpowerup.com/gpuz/",
            note: "Inspecione VRAM total, largura de banda, clocks e uso de memória na aba Sensors."
          },
          {
            title: "HWiNFO64",
            url: "https://www.hwinfo.com/",
            note: "Monitore uso de GPU, VRAM alocada/dedicada, temperaturas e hot spot."
          }
        ]
      }
    ]
  };

  function initGpuSim() {
    const vramEl = document.getElementById("gpu-vram");
    const tierEl = document.getElementById("gpu-tier");
    const resEl = document.getElementById("gpu-res");
    const texEl = document.getElementById("gpu-tex");
    const cpuEl = document.getElementById("gpu-cpu");
    const scaleEl = document.getElementById("gpu-scale");

    const scaleVal = document.getElementById("gpu-scale-val");
    const metricsEl = document.getElementById("gpu-metrics");
    const diagEl = document.getElementById("gpu-diag");
    const osdEl = document.getElementById("rtss-osd");
    const vramDedEl = document.getElementById("vram-ded");
    const vramSpillEl = document.getElementById("vram-spill");
    const vramBarLabel = document.getElementById("vram-bar-label");
    const canvas = document.getElementById("gpu-rtss-canvas");

    const btnVram = document.getElementById("gpu-cmd-vram");
    const btnCpu = document.getElementById("gpu-cmd-cpu");
    const btnReset = document.getElementById("gpu-cmd-reset");

    if (!vramEl || !metricsEl || !canvas) return;

    const scaleLabels = ["Nativo", "Qualidade (Upscale)", "Desempenho (Upscale)"];
    const scaleMults = [1.0, 1.25, 1.45];

    let simState = {
      finalFps: 80,
      baseMs: 12.5,
      vramOverflow: false,
      cpuLimited: false,
      gpuUtil: 98
    };

    const history = new Array(88).fill(12.5);
    let tickCount = 0;
    let lastDraw = 0;

    function update() {
      const vramGb = Number(vramEl.value);
      const tier = tierEl.value;
      const res = resEl.value;
      const tex = texEl.value;
      const cpu = cpuEl.value;
      const scaleIdx = Number(scaleEl.value);

      scaleVal.textContent = scaleLabels[scaleIdx] || "Nativo";

      const resBase = res === "1080p" ? 6.2 : res === "1440p" ? 8.6 : 11.8;
      const texAdd = tex === "med" ? 0.5 : tex === "high" ? 1.8 : 4.2;
      const neededVramGb = Number((resBase + texAdd - scaleIdx * 0.4).toFixed(1));
      const vramOverflow = neededVramGb > vramGb;

      const gpuScore = { entry: 75, mid: 115, high: 165 }[tier] || 115;
      const resFactor = { "1080p": 1.0, "1440p": 0.72, "4k": 0.48 }[res] || 0.72;
      const texFactor = { med: 1.08, high: 1.0, ultra: 0.78 }[tex] || 1.0;

      let gpuFps = gpuScore * resFactor * texFactor * (scaleMults[scaleIdx] || 1.0);
      if (vramOverflow) {
        gpuFps *= 0.62;
      }

      const cpuCapFps = { weak: 78, balanced: 125, strong: 185 }[cpu] || 125;
      const finalFps = Math.max(18, Math.round(Math.min(gpuFps, cpuCapFps)));
      const frametimeMs = Number((1000 / finalFps).toFixed(1));
      const cpuLimited = !vramOverflow && cpuCapFps < gpuFps;
      const gpuUtil = vramOverflow ? 74 : cpuLimited ? Math.max(42, Math.round((cpuCapFps / gpuFps) * 98)) : 99;
      const onePercentLow = vramOverflow ? Math.max(11, Math.round(finalFps * 0.34)) : cpuLimited ? Math.round(finalFps * 0.78) : Math.round(finalFps * 0.88);

      simState = { finalFps, baseMs: frametimeMs, vramOverflow, cpuLimited, gpuUtil };

      // Update VRAM bar
      const dedPct = Math.min(100, (neededVramGb / vramGb) * 100);
      const spillGb = Math.max(0, Number((neededVramGb - vramGb).toFixed(1)));
      if (vramOverflow) {
        vramDedEl.style.width = "76%";
        vramDedEl.textContent = `VRAM ${vramGb} GB (Cheia)`;
        vramSpillEl.style.width = "24%";
        vramSpillEl.textContent = `+${spillGb} GB via PCIe`;
      } else {
        vramDedEl.style.width = `${Math.round(dedPct)}%`;
        vramDedEl.textContent = `${neededVramGb} GB`;
        vramSpillEl.style.width = "0%";
        vramSpillEl.textContent = "";
      }
      vramBarLabel.textContent = `${neededVramGb} GB pedidos / ${vramGb} GB dedicados`;

      // Update RTSS OSD
      if (osdEl) {
        osdEl.innerHTML = `
          <div class="rtss-osd-item"><span>GPU USO</span><strong class="${cpuLimited ? "is-warn" : ""}">${gpuUtil}%</strong></div>
          <div class="rtss-osd-item"><span>VRAM ALOCADA</span><strong class="${vramOverflow ? "is-warn" : ""}">${neededVramGb} / ${vramGb} GB</strong></div>
          <div class="rtss-osd-item"><span>FPS / 1% LOW</span><strong>${finalFps} / ${onePercentLow}</strong></div>
          <div class="rtss-osd-item"><span>FRAMETIME</span><strong class="${vramOverflow ? "is-warn" : ""}">${frametimeMs} ms</strong></div>
        `;
      }

      let limiter = "GPU (Limitante Gráfico Ideal)";
      if (vramOverflow) limiter = "VRAM Esgotada (Stutter PCIe)";
      else if (cpuLimited) limiter = "CPU / Plataforma (Teto de Quadros)";

      const hasWarn = vramOverflow || cpuLimited;

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">FPS Médio / 1% Low</span>
          <span class="metric-val ${vramOverflow ? "is-warn" : ""}">${finalFps} FPS · 1% Low ${onePercentLow}</span>
          <span class="metric-sub">Frametime base: ${frametimeMs} ms (${res.toUpperCase()})</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">VRAM Estimada / Limite</span>
          <span class="metric-val ${vramOverflow ? "is-warn" : ""}">${neededVramGb} / ${vramGb} GB</span>
          <span class="metric-sub">${vramOverflow ? `Excedente de ${spillGb} GB trafegando pela RAM` : "Cabe integralmente na VRAM"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Fator Limitante</span>
          <span class="metric-val ${hasWarn ? "is-warn" : ""}">${limiter}</span>
          <span class="metric-sub">Uso GPU estimado: ${gpuUtil}% · Teto CPU: ~${cpuCapFps} FPS</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Escala de Renderização</span>
          <span class="metric-val">${scaleLabels[scaleIdx]}</span>
          <span class="metric-sub">Qualidade: ${tex.toUpperCase()}</span>
        </div>
      `;

      let msg = "GPU trabalhando próxima de 99% com frametime liso — cenário equilibrado.";
      if (vramOverflow) {
        msg = `Demanda de ${neededVramGb} GB excede os ${vramGb} GB da GPU: picos vermelhos no gráfico mostram travadas por paginação via PCIe. Reduza texturas ou ative upscaling.`;
      } else if (cpuLimited) {
        msg = `GPU subutilizada (${gpuUtil}%) porque a CPU limita em torno de ~${cpuCapFps} FPS. Baixar resolução não aumenta FPS; aumente qualidade gráfica ou considere CPU/RAM mais rápidas.`;
      }
      diagEl.innerHTML = `<strong>Leitura de gargalo:</strong> ${msg}`;
    }

    function drawFrameGraph(now) {
      if (now - lastDraw >= 95) {
        lastDraw = now;
        tickCount += 1;

        let sample = simState.baseMs + (Math.sin(tickCount * 0.45) * 0.8 + (Math.random() - 0.5) * 1.1);
        if (simState.cpuLimited) {
          sample += Math.random() < 0.22 ? 4.5 + Math.random() * 5 : 0;
        }
        if (simState.vramOverflow && tickCount % 13 === 0) {
          sample = simState.baseMs + 34 + Math.random() * 38;
        }
        sample = Math.max(4, Math.min(95, sample));
        history.push(sample);
        if (history.length > 88) history.shift();

        const ctx = canvas.getContext("2d");
        const c = window.GGRTopicCore.getThemeColors();
        const w = canvas.width;
        const h = canvas.height;
        const pad = { l: 42, r: 16, t: 16, b: 22 };
        const plotW = w - pad.l - pad.r;
        const plotH = h - pad.t - pad.b;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = c.bgPage;
        ctx.fillRect(0, 0, w, h);

        const maxMs = 80;
        const yFor = (ms) => pad.t + (1 - Math.min(maxMs, ms) / maxMs) * plotH;

        // Reference dashed lines: 16.7ms (60 FPS) & 33.3ms (30 FPS)
        ctx.setLineDash([4, 4]);
        [16.7, 33.3, 60].forEach((ref) => {
          const y = yFor(ref);
          ctx.strokeStyle = c.borderColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pad.l, y);
          ctx.lineTo(w - pad.r, y);
          ctx.stroke();
          ctx.fillStyle = c.textMuted;
          ctx.font = "10px monospace";
          ctx.fillText(`${Math.round(ref)}ms`, 6, y + 3);
        });
        ctx.setLineDash([]);

        // Frametime polyline
        for (let i = 1; i < history.length; i += 1) {
          const x1 = pad.l + ((i - 1) / (history.length - 1)) * plotW;
          const x2 = pad.l + (i / (history.length - 1)) * plotW;
          const y1 = yFor(history[i - 1]);
          const y2 = yFor(history[i]);
          const isSpike = history[i] > simState.baseMs * 1.8 || history[i] > 38;

          ctx.strokeStyle = isSpike ? c.accentRed : c.textPrimary;
          ctx.lineWidth = isSpike ? 2.5 : 2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
      requestAnimationFrame(drawFrameGraph);
    }

    [vramEl, tierEl, resEl, texEl, cpuEl, scaleEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnVram?.addEventListener("click", () => {
      vramEl.value = "8";
      tierEl.value = "mid";
      resEl.value = "4k";
      texEl.value = "ultra";
      cpuEl.value = "balanced";
      scaleEl.value = "0";
      update();
    });

    btnCpu?.addEventListener("click", () => {
      vramEl.value = "16";
      tierEl.value = "high";
      resEl.value = "1080p";
      texEl.value = "med";
      cpuEl.value = "weak";
      scaleEl.value = "0";
      update();
    });

    btnReset?.addEventListener("click", () => {
      vramEl.value = "12";
      tierEl.value = "mid";
      resEl.value = "1440p";
      texEl.value = "high";
      cpuEl.value = "balanced";
      scaleEl.value = "0";
      update();
    });

    update();
    requestAnimationFrame(drawFrameGraph);
  }

  function initSymptoms(data) {
    const tabsEl = document.getElementById("symptom-tabs");
    const outEl = document.getElementById("symptom-output");
    if (!tabsEl || !outEl) return;

    function selectSym(key) {
      const item = data.symptoms?.[key] || FALLBACK_CONTENT.symptoms[key];
      if (!item) return;

      tabsEl.querySelectorAll(".tab-btn").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.sym === key);
      });

      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".tab-btn");
      if (!tab) return;
      selectSym(tab.dataset.sym);
    });

    selectSym("vram-spike");
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initGpuSim();
    initSymptoms(data);

    core.mountTopicShell({
      slug: "gpu-vram-e-gargalos",
      checklist: {
        badge: "DIAGNÓSTICO GPU & VRAM",
        heading: "Checklist de Gargalo em Jogo",
        items: [
          { id: "gpu-uso", title: "Observar Uso de GPU no Overlay", detail: "GPU em 97–100% indica limite gráfico; GPU abaixo de 80% sem V-Sync/cap sugere limite de CPU/RAM." },
          { id: "gpu-vram", title: "Checar VRAM Dedicada vs. Alocada", detail: "Se o jogo estourar a VRAM física, reduza Texturas/Sombras em um degrau." },
          { id: "gpu-teste-res", title: "Teste A/B de Resolução", detail: "Baixar resolução e não ganhar FPS confirma gargalo de CPU ou limite da engine." },
          { id: "gpu-frametime", title: "Monitorar Gráfico de Frametime", detail: "Picos altos em ms importam mais para a fluidez percebida do que a média de FPS." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "gpu-vram-e-gargalos");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();