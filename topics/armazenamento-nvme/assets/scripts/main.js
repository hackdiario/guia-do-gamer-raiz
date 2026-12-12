(() => {
  const FALLBACK_CONTENT = {
    matrix: {
      "gamer-main": {
        title: "SSD Principal (Sistema Operacional + Jogos)",
        detail: "Um bom NVMe PCIe Gen4 x4 (com DRAM ou HMB sólido) oferece ótimo equilíbrio entre preço, velocidade e disponibilidade."
      },
      "library-extra": {
        title: "Expansão de Biblioteca de Jogos e Arquivos",
        detail: "Avalie custo por terabyte e slots disponíveis. Um SSD NVMe Gen3/Gen4 secundário ou SSD SATA atende bem bibliotecas grandes."
      },
      "creator-heavy": {
        title: "Transferência Frequente de Arquivos Grandes e Produção",
        detail: "Priorize controladoras capazes de sustentar escritas longas, cache DRAM e dissipação térmica adequada."
      }
    },
    xrays: [],
    quiz: [],
    references: []
  };

  let data = FALLBACK_CONTENT;

  function initSsdBench() {
    const typeEl = document.getElementById("ssd-type");
    const cacheEl = document.getElementById("ssd-cache");
    const fillEl = document.getElementById("ssd-fill");
    const coolEl = document.getElementById("ssd-heatsink");

    const fillVal = document.getElementById("ssd-fill-val");
    const coolVal = document.getElementById("ssd-cool-val");
    const metricsEl = document.getElementById("ssd-metrics");
    const diagEl = document.getElementById("ssd-diag");
    const canvas = document.getElementById("ssd-bench-canvas");
    const badgeEl = document.getElementById("ssd-bench-badge");

    const btnBench = document.getElementById("ssd-cmd-bench");
    const btnGen4 = document.getElementById("ssd-cmd-gen4");
    const btnQlc = document.getElementById("ssd-cmd-qlc");
    const btnGen5 = document.getElementById("ssd-cmd-gen5");

    if (!typeEl || !metricsEl || !canvas) return;

    const baseRead = { sata: 550, gen3: 3400, gen4: 7000, gen5: 12000 };
    const slcWrite = { sata: 520, gen3: 2900, gen4: 5800, gen5: 10200 };
    const baseTemp = { sata: 40, gen3: 52, gen4: 61, gen5: 73 };

    let benchProgress = 120; // GB written shown (0..120)
    let animId = null;

    function buildCurve() {
      const type = typeEl.value;
      const cache = cacheEl.value;
      const fillPct = Number(fillEl.value);
      const coolPct = Number(coolEl.value) / 100;

      const peakW = slcWrite[type] || 5800;
      const freeRatio = (100 - fillPct) / 100;
      // Dynamic SLC cache shrinks as drive fills up!
      const slcWindowGb = type === "sata" ? 20 : Math.max(12, Math.round((cache === "qlc" ? 55 : 75) * freeRatio));
      const postSlcSpeed =
        type === "sata"
          ? (cache === "qlc" ? 180 : 420)
          : cache === "qlc"
            ? Math.round(peakW * 0.065) // QLC speed cliff (~250-380 MB/s)
            : cache === "hmb"
              ? Math.round(peakW * 0.28)
              : Math.round(peakW * 0.42);

      const thermalThresholdGb = coolPct <= 0.25 && (type === "gen4" || type === "gen5")
        ? (type === "gen5" ? 38 : 74)
        : 999;

      const points = [];
      for (let gb = 0; gb <= 120; gb += 2) {
        let speed = peakW;
        if (gb > slcWindowGb) {
          const blend = Math.min(1, (gb - slcWindowGb) / 8);
          speed = peakW - (peakW - postSlcSpeed) * blend;
        }
        if (gb > thermalThresholdGb) {
          speed = Math.min(speed, type === "gen5" ? 1450 : 1200);
        }
        const temp = Math.round(baseTemp[type] + Math.min(26, (gb / 120) * (type === "gen5" ? 28 : 18)) - coolPct * 15);
        points.push({ gb, speed, temp });
      }

      const controllerMaxTemp = points[points.length - 1].temp;
      const isHot = controllerMaxTemp >= 78;
      const avgSpeed = Math.round(points.reduce((a, p) => a + p.speed, 0) / points.length);
      const copyTimeSec = ((120 * 1024) / Math.max(150, avgSpeed)).toFixed(1);
      const gameLoadSec = (type === "sata" ? 22.5 : type === "gen3" ? 12.1 : type === "gen4" ? 9.4 : 8.7).toFixed(1);

      return {
        type,
        cache,
        fillPct,
        coolPct,
        peakRead: baseRead[type],
        peakW,
        slcWindowGb,
        postSlcSpeed,
        controllerMaxTemp,
        isHot,
        avgSpeed,
        copyTimeSec,
        gameLoadSec,
        points
      };
    }

    function drawChart(upToGb) {
      const ctx = canvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const info = buildCurve();
      const w = canvas.width;
      const h = canvas.height;
      const padL = 56, padR = 16, padT = 16, padB = 26;
      const uw = w - padL - padR;
      const uh = h - padT - padB;
      const maxY = Math.max(1200, info.peakW * 1.12);

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      // Grid lines
      ctx.strokeStyle = c.borderColor;
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75, 1.0].forEach((f) => {
        const y = padT + (1 - f) * uh;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.fillStyle = c.textMuted;
        ctx.font = "10px monospace";
        ctx.fillText(`${Math.round(maxY * f)}`, 4, y + 3);
      });

      // SLC Window marker
      if (info.slcWindowGb <= 120) {
        const sx = padL + (info.slcWindowGb / 120) * uw;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = c.accentRed;
        ctx.beginPath();
        ctx.moveTo(sx, padT);
        ctx.lineTo(sx, padT + uh);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = c.accentRed;
        ctx.font = "10px monospace";
        ctx.fillText(`Fim Cache SLC (~${info.slcWindowGb} GB)`, Math.min(w - 135, sx + 4), padT + 12);
      }

      // Curve
      const visible = info.points.filter((p) => p.gb <= upToGb);
      if (visible.length > 1) {
        ctx.strokeStyle = (info.cache === "qlc" || info.isHot) ? c.accentRed : c.textPrimary;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        visible.forEach((p, idx) => {
          const x = padL + (p.gb / 120) * uw;
          const y = padT + (1 - p.speed / maxY) * uh;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        const last = visible[visible.length - 1];
        const lx = padL + (last.gb / 120) * uw;
        const ly = padT + (1 - last.speed / maxY) * uh;
        ctx.fillStyle = c.accentRed;
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
        badgeEl.textContent = `${last.gb} GB · ${Math.round(last.speed)} MB/s · ${last.temp}°C`;
      }

      ctx.fillStyle = c.textMuted;
      ctx.font = "10px monospace";
      ctx.fillText("0 GB", padL, h - 7);
      ctx.fillText("60 GB", padL + uw * 0.48, h - 7);
      ctx.fillText("120 GB", w - 42, h - 7);
    }

    function update() {
      const info = buildCurve();
      fillVal.textContent = `${info.fillPct}%`;
      coolVal.textContent = info.coolPct >= 0.75 ? "Alto" : info.coolPct >= 0.5 ? "Médio" : "Baixo";

      metricsEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Leitura / Pico SLC</span>
          <span class="metric-val">${info.peakRead.toLocaleString("pt-BR")} / ${info.peakW.toLocaleString("pt-BR")} MB/s</span>
          <span class="metric-sub">Janela SLC atual: ~${info.slcWindowGb} GB</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Escrita Pós-Cache (120 GB)</span>
          <span class="metric-val ${info.cache === "qlc" ? "is-warn" : ""}">${info.postSlcSpeed.toLocaleString("pt-BR")} MB/s</span>
          <span class="metric-sub">Cópia de 120 GB: ~${info.copyTimeSec}s</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Temp. Controladora (Pico)</span>
          <span class="metric-val ${info.isHot ? "is-warn" : ""}">${info.controllerMaxTemp}°C</span>
          <span class="metric-sub">${info.isHot ? "Throttling térmico ativo!" : "Dissipação sob controle"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Carregamento de Jogo</span>
          <span class="metric-val">${info.gameLoadSec}s</span>
          <span class="metric-sub">Gen4 vs Gen5 diferem pouco em games</span>
        </div>
      `;

      let note = "Cache SLC e temperatura equilibrados para o perfil selecionado.";
      if (info.cache === "qlc" && info.fillPct >= 70) {
        note = `SSD QLC com ${info.fillPct}% de uso encolhe o cache SLC para ~${info.slcWindowGb} GB e despenca para ${info.postSlcSpeed} MB/s em cópias grandes.`;
      } else if (info.isHot) {
        note = `Controladora chegou a ${info.controllerMaxTemp}°C sem dissipador suficiente — velocidade derrubada por thermal throttling.`;
      } else if (info.type === "gen5") {
        note = "Gen5 brilha em cópias de vídeo/datasets enormes; em telas de loading de jogos, Gen4 entrega quase o mesmo tempo.";
      }
      diagEl.innerHTML = `<strong>Leitura prática:</strong> ${note}`;

      if (benchProgress >= 120) drawChart(120);
    }

    function runBenchmark() {
      if (animId) cancelAnimationFrame(animId);
      benchProgress = 2;
      function step() {
        benchProgress = Math.min(120, benchProgress + 2.5);
        drawChart(benchProgress);
        if (benchProgress < 120) {
          animId = requestAnimationFrame(step);
        }
      }
      animId = requestAnimationFrame(step);
    }

    [typeEl, cacheEl, fillEl, coolEl].forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });

    btnBench?.addEventListener("click", runBenchmark);
    btnGen4?.addEventListener("click", () => {
      typeEl.value = "gen4"; cacheEl.value = "dram"; fillEl.value = "40"; coolEl.value = "75";
      update(); runBenchmark();
    });
    btnQlc?.addEventListener("click", () => {
      typeEl.value = "gen4"; cacheEl.value = "qlc"; fillEl.value = "85"; coolEl.value = "50";
      update(); runBenchmark();
    });
    btnGen5?.addEventListener("click", () => {
      typeEl.value = "gen5"; cacheEl.value = "dram"; fillEl.value = "35"; coolEl.value = "0";
      update(); runBenchmark();
    });

    document.addEventListener("ggr-theme-change", () => drawChart(benchProgress));
    update();
  }

  function initMatrix() {
    const tabsEl = document.getElementById("matrix-tabs");
    const outEl = document.getElementById("matrix-output");
    if (!tabsEl || !outEl) return;

    function selectProfile(key) {
      const item = data.matrix?.[key];
      if (!item) return;
      tabsEl.querySelectorAll(".matrix-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.profile === key));
      outEl.innerHTML = `<strong>${item.title}:</strong> ${item.detail}`;
    }

    tabsEl.addEventListener("click", (e) => {
      const tab = e.target.closest(".matrix-tab");
      if (tab) selectProfile(tab.dataset.profile);
    });

    selectProfile("gamer-main");
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    data = await core.loadTopicContent(FALLBACK_CONTENT);

    initSsdBench();
    initMatrix();

    core.mountTopicShell({
      slug: "armazenamento-nvme",
      checklist: {
        badge: "INSTALAÇÃO E SAÚDE DO SSD",
        heading: "Checklist de Bancada para SSD M.2 / SATA",
        items: [
          { id: "ssd-m2cpu", title: "Usar o Slot M.2_1 da CPU", detail: "Instalar o SSD principal no slot ligado direto ao processador para menor latência." },
          { id: "ssd-peel", title: "Remover Filme do Thermal Pad", detail: "Tirar o plástico azul/transparente do dissipador da placa-mãe antes de fechar sobre o NVMe." },
          { id: "ssd-standoff", title: "Espaçador M.2 2280 Nivelado", detail: "Parafusar sobre o pino espaçador sem entortar o PCB do SSD." },
          { id: "ssd-margin", title: "Deixar 15%–20% de Espaço Livre", detail: "Evita que o cache SLC dinâmico encolha e degrade gravações e atualizações de jogos." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "armazenamento-nvme");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();