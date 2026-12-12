const FALLBACK_CONTENT = {
  calibration: {
    sdr: {
      title: "Calibração SDR Básica",
      detail:
        "Ajuste brilho ao ambiente, evite estourar branco/preto no contraste, mantenha nitidez moderada para não criar halos em texto e escolha temperatura de cor neutra próxima ao padrão de referência."
    },
    hdr: {
      title: "Calibração HDR (Sistema, Console e Jogo)",
      detail:
        "Configure o limite de luminância (nits) de acordo com o pico real do display e use a calibração interna do jogo para definir ponto de corte das altas luzes e nível de preto sem lavar sombras."
    },
    "vrr-od": {
      title: "Sincronizando Overdrive com a Taxa de Quadros",
      detail:
        "Em monitores com VRR, overdrive muito agressivo calibrado para 240 Hz pode gerar inverse ghosting quando o jogo roda a 80–110 FPS; prefira o nível estável sem artefatos."
    }
  },
  xrays: [
    {
      question: "A etiqueta '1 ms' na caixa do monitor garante 1 ms real em todas as transições sem rastro?",
      answer:
        "Não. Muitas vezes refere-se a condições específicas de teste ou overdrive extremo com inverse ghosting; medições reais avaliam o tempo médio e erros de transição."
    },
    {
      question: "Aumentar o overdrive sempre melhora o movimento na tela?",
      answer:
        "Não. Overdrive excessivo cria inverse ghosting (halos visíveis atrás de elementos em movimento rápido)."
    },
    {
      question: "Ativar HDR no Windows ou console em qualquer monitor melhora a imagem automaticamente?",
      answer:
        "Não. Displays sem bom brilho de pico, contraste ou mapeamento de tons adequado podem parecer lavados ou com altas luzes estouradas em HDR."
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "O que é 'inverse ghosting' em um monitor?",
      options: [
        "Rastro/halo gerado por excesso de overdrive (sobretensão) na transição de pixels",
        "Aumento da resolução nativa do painel de 1080p para 4K",
        "Redução automática do consumo de energia da fonte do PC"
      ],
      correct: 0,
      explanation:
        "Inverse ghosting ocorre quando o overdrive força a transição além do ponto ideal, produzindo halos visíveis no movimento."
    },
    {
      id: "q2",
      prompt: "Qual característica distingue painéis OLED de IPS e VA tradicionais?",
      options: [
        "Pixels autoemissivos que podem desligar individualmente, entregando contraste muito alto e transições rápidas",
        "Uso obrigatório de lâmpada fluorescente traseira",
        "Ausência de taxa de atualização em Hz"
      ],
      correct: 0,
      explanation: "Cada pixel OLED emite sua própria luz, permitindo pretos profundos e comutação rápida."
    },
    {
      id: "q3",
      prompt: "Qual é a duração aproximada de um quadro a 144 Hz?",
      options: [
        "Cerca de 6,94 ms (1000 / 144)",
        "Exatamente 50,0 ms",
        "100,0 ms"
      ],
      correct: 0,
      explanation: "1000 ms divididos por 144 atualizações por segundo equivalem a aproximadamente 6,94 ms por quadro."
    }
  ],
  references: [
    {
      category: "Testes de Monitores e TVs",
      items: [
        {
          title: "RTINGS — Monitor & TV Reviews",
          url: "https://www.rtings.com/monitor",
          note: "Medições de tempo de resposta, overdrive, contraste, HDR e VRR."
        },
        {
          title: "Monitors Unboxed / Hardware Unboxed — Display Testing",
          url: "https://www.youtube.com/@MonitorsUnboxed",
          note: "Análises práticas de painéis, calibração, overdrive e custo-benefício."
        }
      ]
    }
  ]
};

function initCalibrationTabs(calData) {
  const tabs = document.getElementById("cal-tabs");
  const out = document.getElementById("cal-output");
  if (!tabs || !out) return;

  function render(key) {
    const item = calData[key];
    if (!item) return;
    out.innerHTML = `<p><strong>${item.title}:</strong> ${item.detail}</p>`;
  }

  tabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    tabs.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    render(btn.dataset.cl);
  });

  render("sdr");
}

function initDisplaySimulator(core) {
  const panelSel = document.getElementById("disp-panel");
  const hzSel = document.getElementById("disp-hz");
  const odSel = document.getElementById("disp-od");
  const hdrSel = document.getElementById("disp-hdr");

  const ufoCanvas = document.getElementById("disp-ufo-canvas");
  const hdrCanvas = document.getElementById("disp-hdr-canvas");
  const ufoHud = document.getElementById("disp-ufo-hud");
  const hdrHud = document.getElementById("disp-hdr-hud");
  const hdrNote = document.getElementById("disp-hdr-note");

  const metrics = document.getElementById("disp-metrics");
  const diag = document.getElementById("disp-diag");

  if (!panelSel || !hzSel || !odSel || !hdrSel || !ufoCanvas || !hdrCanvas) return;

  const ufoCtx = ufoCanvas.getContext("2d");
  const hdrCtx = hdrCanvas.getContext("2d");

  const state = {
    x: 40,
    lastTs: 0,
    lastStepTs: 0,
    gtgMs: 4.8,
    darkSmearMs: 5.5,
    overshoot: 0,
    frameWindow: 6.9
  };

  function computeDisplayParams() {
    const panel = panelSel.value;
    const hz = Number(hzSel.value);
    const od = odSel.value;
    const hdr = hdrSel.value;

    const frameWindow = 1000 / hz;

    let gtg = 5.0;
    let darkSmear = 5.5;
    let overshoot = 0;
    let odStatus = "Equilibrado";
    let odWarn = false;

    if (panel === "ips") {
      if (od === "low") {
        gtg = 9.4;
        darkSmear = 9.8;
        odStatus = "Lento (ghosting visível)";
        odWarn = true;
      } else if (od === "med") {
        gtg = 4.6;
        darkSmear = 5.1;
        overshoot = 0.08;
        odStatus = "Limpo (ponto ideal)";
      } else {
        gtg = 2.6;
        darkSmear = 3.2;
        overshoot = 0.9;
        odStatus = "Inverse ghosting (halo forte)";
        odWarn = true;
      }
    } else if (panel === "va") {
      if (od === "low") {
        gtg = 11.2;
        darkSmear = 18.5;
        odStatus = "Black smearing intenso";
        odWarn = true;
      } else if (od === "med") {
        gtg = 5.8;
        darkSmear = 11.5;
        overshoot = 0.16;
        odStatus = "Razoável (smear em tons escuros)";
        odWarn = hz >= 240;
      } else {
        gtg = 3.8;
        darkSmear = 7.4;
        overshoot = 1.0;
        odStatus = "Inverse ghosting severo";
        odWarn = true;
      }
    } else {
      gtg = 0.03;
      darkSmear = 0.03;
      overshoot = 0;
      odStatus = "Instantâneo (OLED dispensa overdrive)";
    }

    const fitsWindow = gtg <= frameWindow;
    const hdrMap = {
      sdr: {
        label: "SDR Calibrado (~100–250 nits)",
        warn: false,
        note: "Contraste nativo do painel sem emulação de picos HDR. Bom ponto de partida se o monitor não tiver local dimming real."
      },
      "hdr-no-dim": {
        label: "HDR400 Global (Sem Local Dimming)",
        warn: true,
        note: "Backlight global acende a tela inteira para atingir pico HDR: pretos ficam cinza-lavados no escuro."
      },
      "hdr-miniled": {
        label: "HDR Mini-LED FALD (Zonas Locais)",
        warn: false,
        note: "Zonas apagam atrás das áreas escuras e entregam alto brilho de pico, com leve halo (blooming) nas bordas de contraste."
      },
      "hdr-oled": {
        label: "HDR OLED (Controle por Pixel)",
        warn: false,
        note: "Cada pixel controla a própria luz: preto absoluto (#000) lado a lado com altas luzes sem nenhum blooming."
      }
    };

    const hdrInfo = hdrMap[hdr];

    state.gtgMs = gtg;
    state.darkSmearMs = darkSmear;
    state.overshoot = overshoot;
    state.frameWindow = frameWindow;

    ufoHud.textContent = `GtG Médio: ${gtg.toFixed(1)} ms · Escuro: ${darkSmear.toFixed(1)} ms · Janela ${hz}Hz: ${frameWindow.toFixed(1)} ms`;
    hdrHud.textContent = `Modo: ${hdrInfo.label}`;
    hdrNote.textContent = hdrInfo.note;

    metrics.innerHTML = `
      <div class="metric-card">
        <span class="metric-label">Janela do Quadro (${hz} Hz)</span>
        <span class="metric-val">${frameWindow.toFixed(2)} ms</span>
        <span class="metric-sub">Orçamento máximo por atualização</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Transição Real GtG / Escuro</span>
        <span class="metric-val ${!fitsWindow || odWarn ? "is-warn" : ""}">${gtg.toFixed(1)} ms / ${darkSmear.toFixed(1)} ms</span>
        <span class="metric-sub">${odStatus}</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Clareza em Movimento</span>
        <span class="metric-val ${!fitsWindow || overshoot > 0.45 ? "is-warn" : ""}">${
          overshoot > 0.45
            ? "Artefato de Overshoot"
            : fitsWindow
            ? "Dentro da Janela"
            : "Excede a Janela (Blur)"
        }</span>
        <span class="metric-sub">${
          overshoot > 0.45
            ? "Overdrive alto cria borda invertida atrás do sprite"
            : fitsWindow
            ? "Pixels terminam transição a tempo do próximo quadro"
            : "Pixel não termina a transição antes do novo frame"
        }</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">Comportamento de Contraste</span>
        <span class="metric-val ${hdrInfo.warn ? "is-warn" : ""}">${hdrInfo.label}</span>
        <span class="metric-sub">${panel === "va" ? "Alto contraste nativo; atenção a VRR flicker" : panel === "oled" ? "Contraste infinito; zero ghosting" : "Ângulos amplos; preto limitado sem FALD"}</span>
      </div>
    `;

    let advice = `Painel ${panel.toUpperCase()} a ${hz} Hz (${frameWindow.toFixed(1)} ms/quadro): `;
    if (panel === "oled") {
      advice += "tempo de resposta sub-milissegundo mantém nitidez superior mesmo sem overdrive. Atenção apenas a elementos estáticos da HUD.";
    } else if (overshoot > 0.45) {
      advice += "overdrive agressivo provoca halos claros/escuros (inverse ghosting). Reduza um degrau para o modo Médio/Balanceado.";
    } else if (!fitsWindow) {
      advice += `transições de ${darkSmear.toFixed(1)} ms ultrapassam a janela de ${frameWindow.toFixed(1)} ms, gerando rastro em objetos rápidos.`;
    } else {
      advice += "transições bem casadas com a janela de atualização e baixa distorção.";
    }
    if (hdr === "hdr-no-dim") {
      advice += " Em monitores sem Local Dimming real, SDR calibrado costuma entregar contraste percebido melhor que HDR400 lavado.";
    }

    diag.innerHTML = `<strong>Diagnóstico Técnico:</strong> ${advice}`;
    drawHdrPreview();
  }

  function drawHdrPreview() {
    const t = core.getThemeColors();
    const w = hdrCanvas.width;
    const h = hdrCanvas.height;
    const hdr = hdrSel.value;
    const panel = panelSel.value;

    hdrCtx.clearRect(0, 0, w, h);

    // Base black floor depending on panel/HDR mode
    let skyColor = "#111215";
    if (hdr === "hdr-oled") skyColor = "#020203";
    else if (hdr === "hdr-miniled") skyColor = "#06070a";
    else if (hdr === "hdr-no-dim") skyColor = "#272a32"; // washed out global backlight
    else if (panel === "ips") skyColor = "#191c22";
    else if (panel === "va") skyColor = "#0d0f13";
    else skyColor = "#030304";

    hdrCtx.fillStyle = skyColor;
    hdrCtx.fillRect(0, 0, w, h);

    // Mini-LED FALD zones grid visualization
    if (hdr === "hdr-miniled") {
      const cols = 12;
      const rows = 4;
      const zw = w / cols;
      const zh = h / rows;

      // Dimming zones lit behind crosshair (center) and moon (left)
      const litZones = [
        [2, 1], [2, 2], [3, 1],
        [6, 1], [7, 1], [6, 2], [7, 2]
      ];
      litZones.forEach(([cx, cy]) => {
        const g = hdrCtx.createRadialGradient(
          (cx + 0.5) * zw,
          (cy + 0.5) * zh,
          6,
          (cx + 0.5) * zw,
          (cy + 0.5) * zh,
          zw * 1.15
        );
        g.addColorStop(0, "rgba(255, 255, 255, 0.17)");
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        hdrCtx.fillStyle = g;
        hdrCtx.fillRect((cx - 0.5) * zw, (cy - 0.5) * zh, zw * 2, zh * 2);
      });

      hdrCtx.strokeStyle = "rgba(255,255,255,0.06)";
      hdrCtx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        hdrCtx.beginPath();
        hdrCtx.moveTo(c * zw, 0);
        hdrCtx.lineTo(c * zw, h);
        hdrCtx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        hdrCtx.beginPath();
        hdrCtx.moveTo(0, r * zh);
        hdrCtx.lineTo(w, r * zh);
        hdrCtx.stroke();
      }
    }

    // Subtle IPS glow corner if IPS and not OLED mode
    if (panel === "ips" && (hdr === "sdr" || hdr === "hdr-no-dim")) {
      const glow = hdrCtx.createRadialGradient(24, h - 10, 8, 24, h - 10, 175);
      glow.addColorStop(0, "rgba(220, 225, 245, 0.14)");
      glow.addColorStop(1, "rgba(220, 225, 245, 0)");
      hdrCtx.fillStyle = glow;
      hdrCtx.fillRect(0, 0, 240, h);
    }

    // Stars
    const stars = [
      [85, 32], [140, 128], [260, 44], [310, 118], [520, 38], [595, 112], [670, 56], [645, 134]
    ];
    stars.forEach(([sx, sy]) => {
      hdrCtx.fillStyle = hdr === "hdr-no-dim" ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.92)";
      hdrCtx.fillRect(sx, sy, 2, 2);
    });

    // Bright moon/beacon at x=180, y=72
    if (hdr === "hdr-miniled" || hdr === "hdr-no-dim") {
      const bloom = hdrCtx.createRadialGradient(180, 72, 12, 180, 72, hdr === "hdr-miniled" ? 68 : 42);
      bloom.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      bloom.addColorStop(1, "rgba(255, 255, 255, 0)");
      hdrCtx.fillStyle = bloom;
      hdrCtx.beginPath();
      hdrCtx.arc(180, 72, 70, 0, Math.PI * 2);
      hdrCtx.fill();
    }
    hdrCtx.fillStyle = hdr === "sdr" ? "#dcdad3" : "#ffffff";
    hdrCtx.beginPath();
    hdrCtx.arc(180, 72, 18, 0, Math.PI * 2);
    hdrCtx.fill();

    // Bright red/white target crosshair at center-right
    const tx = 445;
    const ty = 82;
    if (hdr === "hdr-miniled") {
      const halo = hdrCtx.createRadialGradient(tx, ty, 8, tx, ty, 54);
      halo.addColorStop(0, "rgba(239, 68, 68, 0.25)");
      halo.addColorStop(1, "rgba(239, 68, 68, 0)");
      hdrCtx.fillStyle = halo;
      hdrCtx.beginPath();
      hdrCtx.arc(tx, ty, 54, 0, Math.PI * 2);
      hdrCtx.fill();
    }

    hdrCtx.strokeStyle = t.accentRed;
    hdrCtx.lineWidth = 2;
    hdrCtx.beginPath();
    hdrCtx.arc(tx, ty, 20, 0, Math.PI * 2);
    hdrCtx.stroke();
    hdrCtx.beginPath();
    hdrCtx.moveTo(tx - 28, ty);
    hdrCtx.lineTo(tx + 28, ty);
    hdrCtx.moveTo(tx, ty - 28);
    hdrCtx.lineTo(tx, ty + 28);
    hdrCtx.stroke();

    // Labels inside scene
    hdrCtx.fillStyle = "#e5e5e5";
    hdrCtx.font = "11px monospace";
    hdrCtx.fillText(
      hdr === "hdr-no-dim"
        ? "PRETO LAVADO (BACKLIGHT GLOBAL)"
        : hdr === "hdr-miniled"
        ? "MINI-LED FALD (LEVE BLOOMING NAS ZONAS)"
        : hdr === "hdr-oled"
        ? "OLED HDR (PRETO PURO + ZERO BLOOMING)"
        : `SDR NATIVO (${panel.toUpperCase()})`,
      16,
      h - 14
    );
  }

  function animateUfo(ts) {
    if (!state.lastTs) {
      state.lastTs = ts;
      state.lastStepTs = ts;
    }

    const hz = Number(hzSel.value);
    const visualStepMs = hz === 60 ? 32 : hz === 144 ? 14 : 7;
    const dt = (ts - state.lastTs) / 1000;
    state.lastTs = ts;

    // Advance internal position smoothly, quantize display draw to simulate refresh cadence differences
    if (ts - state.lastStepTs >= visualStepMs) {
      state.lastStepTs = ts;
      const speedPxPerSec = 250;
      state.x += speedPxPerSec * Math.max(dt, visualStepMs / 1000);
      if (state.x > ufoCanvas.width + 40) state.x = -40;
    }

    const t = core.getThemeColors();
    const w = ufoCanvas.width;
    const h = ufoCanvas.height;
    const laneH = h / 3;

    ufoCtx.clearRect(0, 0, w, h);

    // 3 contrast lanes: Dark, Mid-Gray, Light
    const lanes = [
      { bg: "#18181b", label: "TRANSIÇÃO ESCURA (SMearing)", trailTime: state.darkSmearMs, sprite: "#f4f4f5" },
      { bg: "#52525b", label: "CINZA MÉDIO (GtG)", trailTime: state.gtgMs, sprite: "#ffffff" },
      { bg: "#d4d4d8", label: "FUNDO CLARO", trailTime: state.gtgMs * 0.9, sprite: "#18181b" }
    ];

    lanes.forEach((lane, idx) => {
      const y0 = idx * laneH;
      ufoCtx.fillStyle = lane.bg;
      ufoCtx.fillRect(0, y0, w, laneH);

      // Lane divider
      ufoCtx.strokeStyle = "rgba(255,255,255,0.12)";
      ufoCtx.beginPath();
      ufoCtx.moveTo(0, y0 + laneH);
      ufoCtx.lineTo(w, y0 + laneH);
      ufoCtx.stroke();

      // Label
      ufoCtx.fillStyle = idx === 2 ? "#27272a" : "#a1a1aa";
      ufoCtx.font = "10px monospace";
      ufoCtx.fillText(lane.label, 12, y0 + 16);

      const sx = state.x;
      const sy = y0 + laneH / 2 + 4;

      // Persistence trail proportional to response time + cadence
      const trailPx = Math.max(0, lane.trailTime * 2.4 + (hz === 60 ? 8 : hz === 144 ? 3 : 0.8));
      const steps = 6;
      for (let s = steps; s >= 1; s--) {
        const frac = s / steps;
        const gx = sx - trailPx * frac;
        const alpha = (1 - frac) * 0.36;
        ufoCtx.fillStyle =
          idx === 2 ? `rgba(24, 24, 27, ${alpha})` : `rgba(244, 244, 245, ${alpha})`;
        ufoCtx.fillRect(gx - 18, sy - 9, 36, 18);
      }

      // Inverse Ghosting halo when overdrive is aggressive
      if (state.overshoot > 0.35) {
        const haloX = sx - 16 - state.overshoot * 12;
        ufoCtx.fillStyle = idx === 2 ? "rgba(255, 255, 255, 0.82)" : "rgba(56, 189, 248, 0.62)";
        ufoCtx.fillRect(haloX - 10, sy - 10, 14, 20);
        ufoCtx.fillStyle = "rgba(239, 68, 68, 0.55)";
        ufoCtx.fillRect(haloX - 18, sy - 9, 8, 18);
      }

      // Main crisp UFO block
      ufoCtx.fillStyle = lane.sprite;
      ufoCtx.fillRect(sx - 18, sy - 9, 36, 18);
      ufoCtx.fillStyle = t.accentRed;
      ufoCtx.fillRect(sx - 5, sy - 9, 10, 18);
    });

    requestAnimationFrame(animateUfo);
  }

  [panelSel, hzSel, odSel, hdrSel].forEach((el) => el.addEventListener("change", computeDisplayParams));

  document.getElementById("disp-cmd-bal")?.addEventListener("click", () => {
    panelSel.value = "ips";
    hzSel.value = "144";
    odSel.value = "med";
    hdrSel.value = "sdr";
    computeDisplayParams();
  });

  document.getElementById("disp-cmd-odhigh")?.addEventListener("click", () => {
    panelSel.value = "ips";
    hzSel.value = "240";
    odSel.value = "high";
    hdrSel.value = "hdr-no-dim";
    computeDisplayParams();
  });

  document.getElementById("disp-cmd-va")?.addEventListener("click", () => {
    panelSel.value = "va";
    hzSel.value = "144";
    odSel.value = "low";
    hdrSel.value = "hdr-miniled";
    computeDisplayParams();
  });

  document.getElementById("disp-cmd-reset")?.addEventListener("click", () => {
    panelSel.value = "ips";
    hzSel.value = "144";
    odSel.value = "med";
    hdrSel.value = "sdr";
    computeDisplayParams();
  });

  document.addEventListener("ggr-theme-change", drawHdrPreview);

  computeDisplayParams();
  requestAnimationFrame(animateUfo);
}

async function initTopic() {
  const core = window.GGRTopicCore;
  core.initThemeSync();

  const data = await core.loadTopicContent(FALLBACK_CONTENT);

  core.mountTopicShell({
    slug: "monitores-painel-hz-e-hdr",
    checklist: {
      badge: "DISPLAY & CALIBRAÇÃO",
      heading: "Checklist de Monitor / TV na Bancada",
      intro: "Confirme estes pontos após conectar um monitor gamer ou TV nova para não perder Hz nem degradar a imagem.",
      items: [
        {
          id: "12-hz",
          title: "Taxa de Atualização Real no Sistema",
          detail: "Confirme nas Configurações de Exibição do Windows (ou Saída de Vídeo do console) se 120/144/240 Hz está ativo, e não preso em 60 Hz."
        },
        {
          id: "12-vrr",
          title: "VRR / G-Sync / FreeSync Validado",
          detail: "Ative Adaptive Sync no OSD do monitor e confirme a ativação no painel da GPU/console sem flicker excessivo."
        },
        {
          id: "12-od",
          title: "Overdrive Sem Inverse Ghosting",
          detail: "Teste no UFO Test em movimento: suba o overdrive até eliminar rastro, mas recue um nível se aparecer halo invertido."
        },
        {
          id: "12-hdr",
          title: "SDR Limpo vs. HDR Calibrado",
          detail: "Desative HDR no Windows/console se a tela não tiver Local Dimming ou OLED; em telas compatíveis, rode a calibração de picos."
        }
      ]
    }
  });

  initDisplaySimulator(core);
  initCalibrationTabs(data.calibration);
  core.renderXRay("xray-container", data.xrays);
  core.renderQuiz("quiz-container", data.quiz, "monitores-painel-hz-e-hdr");
  core.renderReferences("references-container", data.references);
  core.initScrollSpy();
}

document.addEventListener("DOMContentLoaded", initTopic);