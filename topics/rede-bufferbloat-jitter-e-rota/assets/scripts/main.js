const FALLBACK_CONTENT = {
  diagnostics: {
    bloat: {
      title: "Ping Dispara Durante Downloads ou Uploads",
      detail:
        "Sintoma clássico de bufferbloat. Ativar SQM/QoS adequado no roteador e evitar saturação total do upload/download ajuda a manter a latência sob controle."
    },
    "jitter-loss": {
      title: "Oscilação de Jitter ou Perda de Pacotes",
      detail:
        "Teste via cabo Ethernet para isolar o enlace sem fio. Em Wi-Fi, canais congestionados, distância ou obstáculos aumentam jitter e perda de pacotes."
    },
    "route-nat": {
      title: "Latência Alta Fixa ou Restrição de NAT",
      detail:
        "Latência base alta em servidores próximos pode indicar rota do ISP; problemas de conectividade P2P ou chat podem envolver NAT estrito/CGNAT."
    }
  },
  xrays: [
    {
      question: "Trocar apenas o servidor DNS reduz o ping para o servidor de jogo em 30 ms?",
      answer:
        "Não. DNS atua na resolução de nomes; o tempo de ida e volta dos pacotes do jogo depende da rota de rede e do processamento no caminho até o servidor."
    },
    {
      question: "Ter 500 Mbps ou 1 Gbps de plano elimina bufferbloat automaticamente?",
      answer:
        "Não. Bufferbloat ocorre quando filas acumulam pacotes acima da capacidade de escoamento em algum ponto do caminho, independentemente da velocidade nominal do plano."
    },
    {
      question: "Wi-Fi 6 é sempre idêntico a cabo Ethernet para estabilidade competitiva?",
      answer:
        "Não. Embora o Wi-Fi 6/6E seja rápido e eficiente, o cabo Ethernet evita interferência de rádio e variações de sinal no ambiente."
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
      explanation:
        "Buffers grandes demais quando saturados aumentam o tempo de espera dos pacotes, elevando a latência sob carga."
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
      explanation:
        "Jitter representa a irregularidade do atraso entre pacotes, impactando a suavidade da comunicação em tempo real."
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

function initNetworkDiagnostics(diagData) {
  const tabs = document.getElementById("diag-tabs");
  const out = document.getElementById("diag-output");
  if (!tabs || !out) return;

  function render(key) {
    const item = diagData[key];
    if (!item) return;
    out.innerHTML = `<p><strong>${item.title}:</strong> ${item.detail}</p>`;
  }

  tabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    tabs.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    render(btn.dataset.dg);
  });

  render("bloat");
}

function initNetworkSimulator(core) {
  const linkSel = document.getElementById("net-link");
  const loadInput = document.getElementById("net-load");
  const loadVal = document.getElementById("net-load-val");
  const sqmSel = document.getElementById("net-sqm");
  const routeSel = document.getElementById("net-route");

  const canvas = document.getElementById("net-queue-canvas");
  const queueHud = document.getElementById("net-queue-hud");
  const metrics = document.getElementById("net-metrics");
  const diag = document.getElementById("net-diag");

  if (!linkSel || !loadInput || !sqmSel || !routeSel || !canvas) return;
  const ctx = canvas.getContext("2d");

  const sim = {
    basePing: 14,
    loadedPing: 17,
    jitter: 2,
    lossPct: 0,
    bloatAdd: 0,
    packets: [],
    pingHistory: new Array(88).fill(16),
    spawnTick: 0,
    sampleTick: 0,
    lastTs: 0
  };

  function recalculate() {
    const link = linkSel.value;
    const load = Number(loadInput.value);
    const sqm = sqmSel.value;
    const route = routeSel.value;

    loadVal.textContent = `${load}%`;

    let basePing = route === "clean" ? 14 : 38;
    if (link === "wifi6") basePing += 3;
    if (link === "wifi-weak") basePing += 14;

    let bloatAdd = 0;
    if (sqm === "none") {
      bloatAdd = Math.round((load / 100) ** 1.45 * 115);
    } else {
      bloatAdd = Math.round((load / 100) * 6);
    }

    let jitter = route === "clean" ? 1.5 : 8;
    if (link === "wifi6") jitter += 2.5;
    if (link === "wifi-weak") jitter += 16;
    if (sqm === "none" && load >= 45) jitter += Math.round(load * 0.28);

    let lossPct = 0;
    if (link === "wifi-weak") lossPct += 2.2;
    if (route === "congested") lossPct += 1.0;
    if (sqm === "none" && load >= 85) lossPct += 1.2;

    const loadedPing = basePing + bloatAdd;

    sim.basePing = basePing;
    sim.loadedPing = loadedPing;
    sim.jitter = Math.round(jitter);
    sim.lossPct = lossPct;
    sim.bloatAdd = bloatAdd;

    const bloatHigh = bloatAdd > 35;
    const jitterHigh = sim.jitter > 10;

    queueHud.textContent = `Fila: ${
      sqm === "sqm" ? "SQM Priorizado" : bloatHigh ? "Congestionada (FIFO)" : "Moderada"
    } · Ping Sob Carga: ${loadedPing} ms · Jitter ±${sim.jitter} ms`;

    metrics.innerHTML = `
      <div class="metric-card">
        <span class="metric-label">Ping em Repouso / Sob Carga</span>
        <span class="metric-val ${bloatHigh ? "is-warn" : ""}">${basePing} ms &rarr; ${loadedPing} ms</span>
        <span class="metric-sub">${bloatHigh ? `+${bloatAdd} ms de bufferbloat na fila` : "Latência controlada sob carga"}</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Jitter / Packet Loss</span>
        <span class="metric-val ${jitterHigh || lossPct > 0.5 ? "is-warn" : ""}">&plusmn;${sim.jitter} ms / ${lossPct.toFixed(1)}%</span>
        <span class="metric-sub">${lossPct > 0.5 ? "Perda de pacotes causa teleporte" : "Entrega contínua de pacotes"}</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Meio &amp; Controle de Fila</span>
        <span class="metric-val">${link === "ethernet" ? "Cabo Ethernet" : link === "wifi6" ? "Wi-Fi 6/6E" : "Wi-Fi Instável"}</span>
        <span class="metric-sub">${sqm === "sqm" ? "SQM separa pacotes UDP de downloads" : "FIFO mistura tudo no mesmo buffer"}</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Qualidade Competitiva</span>
        <span class="metric-val ${bloatHigh || jitterHigh || lossPct > 0.5 ? "is-warn" : ""}">${
          bloatHigh || jitterHigh || lossPct > 0.5 ? "Instável em Partida" : "Sólida e Previsível"
        }</span>
        <span class="metric-sub">${route === "clean" ? "Rota direta ISP" : "Rota ISP com variação em horário de pico"}</span>
      </div>
    `;

    let advice = "Conexão estável para partidas competitivas.";
    if (bloatHigh) {
      advice = "Bufferbloat severo: grandes blocos TCP estão enchendo o buffer do roteador, prendendo os pacotes do jogo atrás deles. Ative SQM/QoS.";
    } else if (link === "wifi-weak") {
      advice = "Interferência no Wi-Fi distante eleva jitter e causa perda de pacotes mesmo com pouca carga. Use cabo Cat5e/Cat6.";
    } else if (route === "congested") {
      advice = "Rede local limpa, mas a rota externa do provedor em horário de pico adiciona atraso e variação.";
    }

    diag.innerHTML = `<strong>Diagnóstico de Rede:</strong> ${advice}`;
  }

  function stepAnimation(ts) {
    if (!sim.lastTs) sim.lastTs = ts;
    const dt = Math.min(0.05, (ts - sim.lastTs) / 1000);
    sim.lastTs = ts;

    const load = Number(loadInput.value);
    const sqm = sqmSel.value;
    const w = canvas.width;
    const t = core.getThemeColors();

    // Spawn UDP game packet periodically
    sim.spawnTick += dt;
    if (sim.spawnTick > 0.24) {
      sim.spawnTick = 0;
      const dropped = Math.random() * 100 < sim.lossPct * 2.2;
      sim.packets.push({
        type: "udp",
        x: 34,
        y: sqm === "sqm" ? 42 : 64,
        w: 11,
        h: 11,
        dropped,
        dropX: 220 + Math.random() * 240
      });

      // Spawn bulk TCP blocks proportional to network load
      if (load > 5 && Math.random() < load / 82) {
        sim.packets.push({
          type: "tcp",
          x: 34,
          y: sqm === "sqm" ? 86 : 64,
          w: 28 + Math.round(load * 0.16),
          h: 22,
          dropped: false
        });
      }
    }

    // Router box sits at x = 250..395
    const routerStart = 250;
    const routerEnd = 395;
    const congestionFactor = sqm === "none" ? Math.max(0, (load - 20) / 80) : 0.08;

    sim.packets.forEach((p) => {
      if (p.dropped && p.x >= p.dropX) {
        p.deadTimer = (p.deadTimer || 0) + dt;
        return;
      }

      let speed = p.type === "udp" ? 215 : 155;
      const inRouter = p.x >= routerStart && p.x <= routerEnd;

      if (inRouter) {
        if (sqm === "none") {
          // UDP gets stuck behind bulky TCP blocks inside FIFO queue
          speed = speed * (1 - congestionFactor * 0.78);
        } else {
          // SQM lets UDP fly through express lane; shapes TCP lightly
          speed = p.type === "udp" ? 235 : 120;
        }
      }
      p.x += speed * dt;
    });

    sim.packets = sim.packets.filter((p) => p.x < w - 20 && (!p.deadTimer || p.deadTimer < 0.35));

    // Sample live ping history every 110ms
    sim.sampleTick += dt;
    if (sim.sampleTick >= 0.11) {
      sim.sampleTick = 0;
      const noise = (Math.random() - 0.5) * sim.jitter * 1.4;
      const sample = Math.max(8, sim.loadedPing + noise);
      sim.pingHistory.push(sample);
      if (sim.pingHistory.length > 88) sim.pingHistory.shift();
    }

    // Draw scene
    ctx.clearRect(0, 0, w, canvas.height);

    // Top pipeline background
    ctx.fillStyle = t.bgSurface;
    ctx.fillRect(0, 0, w, 132);

    // Nodes: CLIENTE -> ROTEADOR (Queue) -> SERVIDOR
    ctx.strokeStyle = t.borderColor;
    ctx.lineWidth = 1.5;

    // Cliente
    ctx.fillStyle = t.bgSubtle;
    ctx.fillRect(14, 24, 90, 86);
    ctx.strokeRect(14, 24, 90, 86);
    ctx.fillStyle = t.textPrimary;
    ctx.font = "bold 10px monospace";
    ctx.fillText("PC / CONSOLE", 22, 42);

    // Roteador Queue Box
    const queueFillRatio = sqm === "none" ? Math.min(1, load / 100) : Math.min(0.28, load / 320);
    ctx.fillStyle = t.bgSubtle;
    ctx.fillRect(routerStart, 18, routerEnd - routerStart, 98);
    ctx.strokeStyle = queueFillRatio > 0.55 ? t.accentRed : t.borderStrong;
    ctx.strokeRect(routerStart, 18, routerEnd - routerStart, 98);

    // Queue fill bar inside router
    const barW = Math.round((routerEnd - routerStart - 12) * queueFillRatio);
    if (barW > 0) {
      ctx.fillStyle = queueFillRatio > 0.55 ? "rgba(239, 68, 68, 0.22)" : "rgba(120, 120, 115, 0.16)";
      ctx.fillRect(routerStart + 6, 38, barW, 70);
    }

    ctx.fillStyle = t.textPrimary;
    ctx.fillText(sqm === "sqm" ? "ROTEADOR (SQM)" : "ROTEADOR (FIFO)", routerStart + 10, 33);

    if (sqm === "sqm") {
      ctx.strokeStyle = t.accentRed;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(routerStart + 6, 62);
      ctx.lineTo(routerEnd - 6, 62);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = t.accentRed;
      ctx.font = "9px monospace";
      ctx.fillText("FAIXA EXPRESSA UDP", routerStart + 10, 56);
    }

    // Servidor
    ctx.strokeStyle = t.borderColor;
    ctx.fillStyle = t.bgSubtle;
    ctx.fillRect(w - 110, 24, 96, 86);
    ctx.strokeRect(w - 110, 24, 96, 86);
    ctx.fillStyle = t.textPrimary;
    ctx.font = "bold 10px monospace";
    ctx.fillText("SERVIDOR", w - 92, 42);

    // Draw moving packets
    sim.packets.forEach((p) => {
      if (p.dropped && p.x >= p.dropX) {
        ctx.strokeStyle = t.accentRed;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x - 5, p.y - 5);
        ctx.lineTo(p.x + 5, p.y + 5);
        ctx.moveTo(p.x + 5, p.y - 5);
        ctx.lineTo(p.x - 5, p.y + 5);
        ctx.stroke();
        return;
      }

      if (p.type === "udp") {
        ctx.fillStyle = t.accentRed;
        ctx.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
      } else {
        ctx.fillStyle = t.textMuted;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = t.borderStrong;
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
      }
    });

    // Legend
    ctx.fillStyle = t.accentRed;
    ctx.fillRect(16, 120, 8, 8);
    ctx.fillStyle = t.textSecondary;
    ctx.font = "10px monospace";
    ctx.fillText("Pacote UDP (Jogo)", 28, 128);

    ctx.fillStyle = t.textMuted;
    ctx.fillRect(155, 118, 16, 10);
    ctx.fillStyle = t.textSecondary;
    ctx.fillText("Bloco TCP (Download / Upload)", 176, 128);

    // Bottom half: Live Ping Sparkline (y = 140..242)
    const chartTop = 142;
    const chartH = 96;
    ctx.fillStyle = t.bgPage;
    ctx.fillRect(0, chartTop, w, chartH + 12);

    ctx.strokeStyle = t.borderColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, chartTop);
    ctx.lineTo(w, chartTop);
    ctx.stroke();

    // 50ms & 100ms reference lines
    const maxScale = 160;
    [50, 100].forEach((msMark) => {
      const my = chartTop + chartH - (msMark / maxScale) * chartH;
      ctx.strokeStyle = t.borderColor;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(48, my);
      ctx.lineTo(w - 14, my);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = t.textMuted;
      ctx.font = "9px monospace";
      ctx.fillText(`${msMark}ms`, 8, my + 3);
    });

    // Plot ping sparkline
    ctx.beginPath();
    ctx.strokeStyle = sim.loadedPing > 50 || sim.jitter > 12 ? t.accentRed : t.borderStrong;
    ctx.lineWidth = 2;
    const stepX = (w - 64) / (sim.pingHistory.length - 1);
    sim.pingHistory.forEach((val, idx) => {
      const px = 48 + idx * stepX;
      const clamped = Math.min(maxScale, val);
      const py = chartTop + chartH - (clamped / maxScale) * chartH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    const latestPing = Math.round(sim.pingHistory[sim.pingHistory.length - 1]);
    ctx.fillStyle = t.textPrimary;
    ctx.font = "bold 11px monospace";
    ctx.fillText(`RTT AO VIVO: ${latestPing} ms`, w - 135, chartTop + 16);

    requestAnimationFrame(stepAnimation);
  }

  [linkSel, sqmSel, routeSel].forEach((el) => el.addEventListener("change", recalculate));
  loadInput.addEventListener("input", recalculate);

  document.getElementById("net-cmd-comp")?.addEventListener("click", () => {
    linkSel.value = "ethernet";
    loadInput.value = "15";
    sqmSel.value = "sqm";
    routeSel.value = "clean";
    recalculate();
  });

  document.getElementById("net-cmd-bloat")?.addEventListener("click", () => {
    linkSel.value = "ethernet";
    loadInput.value = "90";
    sqmSel.value = "none";
    routeSel.value = "clean";
    recalculate();
  });

  document.getElementById("net-cmd-wifi")?.addEventListener("click", () => {
    linkSel.value = "wifi-weak";
    loadInput.value = "65";
    sqmSel.value = "none";
    routeSel.value = "congested";
    recalculate();
  });

  document.getElementById("net-cmd-reset")?.addEventListener("click", () => {
    linkSel.value = "ethernet";
    loadInput.value = "15";
    sqmSel.value = "sqm";
    routeSel.value = "clean";
    recalculate();
  });

  recalculate();
  requestAnimationFrame(stepAnimation);
}

async function initTopic() {
  const core = window.GGRTopicCore;
  core.initThemeSync();

  const data = await core.loadTopicContent(FALLBACK_CONTENT);

  core.mountTopicShell({
    slug: "rede-bufferbloat-jitter-e-rota",
    checklist: {
      badge: "REDE & LATÊNCIA",
      heading: "Auditoria de Rede Gamer na Bancada",
      intro: "Execute estes passos antes de culpar o servidor do jogo ou trocar de provedor sem necessidade.",
      items: [
        {
          id: "13-cabo",
          title: "Teste Isolado via Cabo Ethernet",
          detail: "Conecte um cabo Cat5e/Cat6 direto no roteador para separar instabilidade de rádio Wi-Fi de problemas da internet."
        },
        {
          id: "13-sqm",
          title: "Teste de Bufferbloat Sob Carga",
          detail: "Rode o teste da Waveform: se o ping subir +30 ms sob download/upload, habilite QoS/SQM limitando banda a ~90%."
        },
        {
          id: "13-wifi",
          title: "Otimização de Banda 5 GHz / 6 GHz",
          detail: "Quando o cabo for impossível, separe a rede 2.4 GHz da 5/6 GHz e use canal limpo com menor interferência."
        },
        {
          id: "13-nat",
          title: "Checagem de NAT / UPnP e CGNAT",
          detail: "Se chat de voz ou lobbies P2P falharem no console/PC, verifique se o modem está em modo bridge ou sob CGNAT do ISP."
        }
      ]
    }
  });

  initNetworkSimulator(core);
  initNetworkDiagnostics(data.diagnostics);
  core.renderXRay("xray-container", data.xrays);
  core.renderQuiz("quiz-container", data.quiz, "rede-bufferbloat-jitter-e-rota");
  core.renderReferences("references-container", data.references);
  core.initScrollSpy();
}

document.addEventListener("DOMContentLoaded", initTopic);