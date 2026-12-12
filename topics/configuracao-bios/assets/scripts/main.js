(() => {
  const FALLBACK_CONTENT = {
    xrays: [
      {
        question: "Atualizar a BIOS é obrigatório todo mês mesmo quando o PC funciona perfeitamente?",
        answer: "Não. Em geral, atualize quando houver correção importante de estabilidade, segurança ou suporte a processador/memória que você realmente utilize."
      },
      {
        question: "Dar Clear CMOS apaga meus arquivos pessoais do SSD?",
        answer: "Não. Clear CMOS restaura as configurações da BIOS/UEFI da placa-mãe para o padrão, não formata discos nem apaga arquivos do sistema operacional."
      },
      {
        question: "Ativar Resizable BAR sempre dá ganho enorme em todo jogo?",
        answer: "Não. Depende do jogo, do driver e da arquitetura; em alguns títulos há ganho mensurável e em outros o impacto é neutro ou exige teste específico."
      }
    ],
    quiz: [
      {
        id: "q1",
        prompt: "O PC liga as ventoinhas, mas o Debug LED da placa-mãe fica aceso em DRAM e não dá vídeo. Qual é o primeiro passo prático?",
        options: [
          "Desligar da tomada, reencaixar os módulos de RAM nos slots recomendados (ex.: A2/B2) e testar novamente",
          "Trocar o cabo de força do monitor por um cabo de rede",
          "Formatar o SSD antes de entrar na UEFI"
        ],
        correct: 0,
        explanation: "LED em DRAM indica falha ou dificuldade na inicialização/treinamento da memória; reencaixar e validar os slots é o passo inicial padrão."
      },
      {
        id: "q2",
        prompt: "Qual recurso na UEFI permite que a CPU acesse regiões maiores da memória de vídeo (VRAM) da GPU?",
        options: [
          "Resizable BAR (com Above 4G Decoding habilitado)",
          "CSM Legacy Mode",
          "Eco Fan Stop"
        ],
        correct: 0,
        explanation: "Resizable BAR amplia a janela de acesso da CPU à memória da GPU quando suportado pelo conjunto de hardware e firmware."
      },
      {
        id: "q3",
        prompt: "Após instalar o sistema operacional a partir de um pendrive, o que é boa prática na ordem de boot?",
        options: [
          "Priorizar o SSD/unidade com o sistema operacional em vez de manter o pendrive em primeiro",
          "Desativar o armazenamento NVMe na BIOS",
          "Remover a bateria CMOS após cada reinicialização"
        ],
        correct: 0,
        explanation: "Priorizar o drive do sistema evita iniciar novamente o instalador USB e acelera o boot normal."
      }
    ],
    references: [
      {
        category: "Padrões de Firmware",
        items: [
          {
            title: "UEFI Forum — Unified Extensible Firmware Interface",
            url: "https://uefi.org/",
            note: "Especificações oficiais da arquitetura de firmware UEFI."
          },
          {
            title: "Microsoft — Boot to UEFI Mode & BIOS Settings",
            url: "https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/boot-to-uefi-mode-or-bios",
            note: "Documentação técnica sobre inicialização UEFI e modos de boot."
          }
        ]
      },
      {
        category: "Diagnóstico e Utilitários",
        items: [
          {
            title: "CPU-Z",
            url: "https://www.cpuid.com/softwares/cpu-z.html",
            note: "Verifique na aba Mainboard a versão e data da BIOS instalada."
          },
          {
            title: "HWiNFO64",
            url: "https://www.hwinfo.com/",
            note: "Acompanhe temperaturas, clocks e status de Resizable BAR / sensores do sistema."
          }
        ]
      }
    ]
  };

  function initUefiSimulator() {
    const sim = document.getElementById("uefi-sim");
    if (!sim) return;

    const verEl = document.getElementById("bios-ver");
    const ramEl = document.getElementById("bios-ram");
    const vgaEl = document.getElementById("bios-vga");
    const xmpEl = document.getElementById("bios-xmp");
    const rebarEl = document.getElementById("bios-rebar");
    const ftpmEl = document.getElementById("bios-ftpm");
    const csmEl = document.getElementById("bios-csm");
    const orderEl = document.getElementById("bios-order");
    const fanEl = document.getElementById("bios-fan-mode");

    const gridEl = document.getElementById("bios-status-grid");
    const logEl = document.getElementById("bios-log");
    const clockStatusEl = document.getElementById("uefi-clock-status");
    const qfanCanvas = document.getElementById("bios-qfan-canvas");
    const qfanBadge = document.getElementById("qfan-badge");

    const leds = {
      cpu: document.getElementById("led-cpu"),
      dram: document.getElementById("led-dram"),
      vga: document.getElementById("led-vga"),
      boot: document.getElementById("led-boot")
    };

    const btnTest = document.getElementById("bios-cmd-test");
    const btnFault = document.getElementById("bios-cmd-fault");
    const btnCsm = document.getElementById("bios-cmd-csm");
    const btnReset = document.getElementById("bios-cmd-reset");

    let postTimers = [];

    // Tabs
    sim.querySelectorAll(".uefi-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.tab;
        sim.querySelectorAll(".uefi-tab").forEach((t) => {
          const active = t.dataset.tab === target;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        sim.querySelectorAll(".uefi-pane").forEach((p) => {
          p.classList.toggle("is-active", p.dataset.pane === target);
        });
        if (target === "qfan") drawQFanCurve();
      });
    });

    function drawQFanCurve() {
      if (!qfanCanvas) return;
      const ctx = qfanCanvas.getContext("2d");
      const c = window.GGRTopicCore.getThemeColors();
      const w = qfanCanvas.width;
      const h = qfanCanvas.height;
      const mode = fanEl?.value || "pwm-balanced";

      const curves = {
        "pwm-silent": { pts: [[30, 22], [55, 32], [75, 65], [88, 100]], label: "PWM · Mínimo 22% @ 30°C" },
        "pwm-balanced": { pts: [[30, 30], [50, 45], [70, 75], [82, 100]], label: "PWM · Mínimo 30% @ 30°C" },
        "pwm-turbo": { pts: [[30, 45], [45, 65], [65, 90], [75, 100]], label: "PWM · Mínimo 45% @ 30°C" },
        "dc-fixed": { pts: [[30, 45], [55, 55], [75, 85], [85, 100]], label: "DC 3-pin · Piso mínimo 45% (tensão)" }
      };

      const cfg = curves[mode] || curves["pwm-balanced"];
      if (qfanBadge) qfanBadge.textContent = cfg.label;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = c.bgPage;
      ctx.fillRect(0, 0, w, h);

      const pad = { l: 48, r: 20, t: 18, b: 28 };
      const plotW = w - pad.l - pad.r;
      const plotH = h - pad.t - pad.b;

      const xFor = (temp) => pad.l + ((temp - 25) / 70) * plotW;
      const yFor = (pct) => pad.t + (1 - pct / 100) * plotH;

      // Grid lines
      ctx.strokeStyle = c.borderColor;
      ctx.lineWidth = 1;
      [25, 50, 75, 100].forEach((pct) => {
        const y = yFor(pct);
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(w - pad.r, y);
        ctx.stroke();
        ctx.fillStyle = c.textMuted;
        ctx.font = "10px monospace";
        ctx.fillText(`${pct}%`, 10, y + 3);
      });

      [30, 50, 70, 90].forEach((temp) => {
        const x = xFor(temp);
        ctx.fillStyle = c.textMuted;
        ctx.font = "10px monospace";
        ctx.fillText(`${temp}°C`, x - 12, h - 8);
      });

      // Curve line
      ctx.strokeStyle = c.accentRed;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      cfg.pts.forEach(([t, p], i) => {
        const x = xFor(t);
        const y = yFor(p);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Control points
      cfg.pts.forEach(([t, p]) => {
        const x = xFor(t);
        const y = yFor(p);
        ctx.fillStyle = c.bgSurface;
        ctx.strokeStyle = c.borderStrong;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    function clearTimers() {
      postTimers.forEach((t) => clearTimeout(t));
      postTimers = [];
    }

    function resetLeds() {
      Object.values(leds).forEach((el) => {
        el?.classList.remove("is-checking", "is-pass", "is-fault");
      });
    }

    function evaluate(animatePost = false) {
      const biosOk = verEl.value === "ok";
      const ramOk = ramEl.value === "dual";
      const vgaOk = vgaEl.value === "ok";
      const xmpOn = xmpEl.value === "on";
      const rebarWanted = rebarEl.value === "on";
      const ftpmOn = ftpmEl.value === "on";
      const isUefiMode = csmEl.value === "uefi";
      const bootOrder = orderEl.value;

      const rebarActive = rebarWanted && isUefiMode;

      let faultStage = null;
      let postResult = "POST CONCLUÍDO (BOOT OK)";
      let ledSummary = "LEDs apagados após boot";
      let diag = "Firmware alinhado: UEFI ativo, XMP/EXPO e Resizable BAR operando conforme configurado.";

      if (!biosOk) {
        faultStage = "cpu";
        postResult = "TRAVADO EM CPU";
        ledSummary = "LED CPU aceso (vermelho)";
        diag = "BIOS desatualizada não reconhece a CPU. Use BIOS Flashback via USB ou uma CPU compatível para atualizar o firmware.";
      } else if (!ramOk) {
        faultStage = "dram";
        postResult = "TRAVADO EM DRAM";
        ledSummary = "LED DRAM aceso (sem vídeo)";
        diag = "Falha no treinamento de memória: desligue da tomada, reencaixe os pentes nos slots A2/B2 e faça Clear CMOS se persistir.";
      } else if (!vgaOk) {
        faultStage = "vga";
        postResult = "TRAVADO EM VGA";
        ledSummary = "LED VGA aceso";
        diag = "Placa de vídeo não inicializou ou está sem cabo PCIe/HDMI conectado corretamente na saída da GPU.";
      } else if (!isUefiMode && rebarWanted) {
        faultStage = "boot";
        postResult = "AVISO CSM / REBAR INATIVO";
        ledSummary = "CSM bloqueando recursos UEFI";
        diag = "Com CSM Legacy ligado, Resizable BAR e Secure Boot não funcionam. Converta o disco para GPT e mude para UEFI Only.";
      } else if (bootOrder === "usb") {
        diag = "Ordem de boot prioriza pendrive USB. Após instalar o Windows, troque Boot #1 para o SSD NVMe para evitar abrir o instalador.";
      } else if (!xmpOn) {
        diag = "POST estável, mas a RAM está rodando em JEDEC básico sem XMP/EXPO. Ative o perfil na aba AI Tweaker após confirmar estabilidade.";
      } else if (!ftpmOn) {
        diag = "fTPM/PTT desativado: jogos com anti-cheat kernel e Windows 11 podem exigir ativação na aba Advanced.";
      }

      function paintFinalLeds() {
        resetLeds();
        const order = ["cpu", "dram", "vga", "boot"];
        for (const stage of order) {
          if (faultStage === stage) {
            leds[stage]?.classList.add("is-fault");
            break;
          }
          leds[stage]?.classList.add("is-pass");
        }
        if (clockStatusEl) {
          clockStatusEl.textContent = faultStage ? `POST: FALHA (${faultStage.toUpperCase()})` : "POST: OK → CARREGANDO SO";
        }
      }

      if (animatePost) {
        clearTimers();
        resetLeds();
        if (clockStatusEl) clockStatusEl.textContent = "POST: INICIANDO SEQUÊNCIA...";
        const order = ["cpu", "dram", "vga", "boot"];
        order.forEach((stage, idx) => {
          const t = setTimeout(() => {
            if (idx > 0) {
              const prev = order[idx - 1];
              if (leds[prev]?.classList.contains("is-fault")) return;
              leds[prev]?.classList.remove("is-checking");
              leds[prev]?.classList.add("is-pass");
            }
            if (faultStage === stage) {
              leds[stage]?.classList.add("is-fault");
              if (clockStatusEl) clockStatusEl.textContent = `POST: TRAVADO EM ${stage.toUpperCase()}`;
            } else {
              leds[stage]?.classList.add("is-checking");
              if (idx === order.length - 1) {
                const doneTimer = setTimeout(() => {
                  leds[stage]?.classList.remove("is-checking");
                  leds[stage]?.classList.add("is-pass");
                  if (clockStatusEl) clockStatusEl.textContent = "POST: OK → CARREGANDO SO";
                }, 260);
                postTimers.push(doneTimer);
              }
            }
          }, idx * 280);
          postTimers.push(t);
        });
      } else {
        paintFinalLeds();
      }

      gridEl.innerHTML = `
        <div class="metric-card">
          <span class="metric-label">Estado do POST / Debug LED</span>
          <span class="metric-val ${faultStage ? "is-warn" : ""}">${postResult}</span>
          <span class="metric-sub">${ledSummary}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Memória &amp; Perfil</span>
          <span class="metric-val ${!ramOk || !xmpOn ? "is-warn" : ""}">${ramOk ? (xmpOn ? "Dual A2/B2 + XMP/EXPO" : "Dual A2/B2 (JEDEC)") : "Erro DRAM"}</span>
          <span class="metric-sub">Treinamento e clock</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Resizable BAR &amp; CSM</span>
          <span class="metric-val ${!rebarActive || !isUefiMode ? "is-warn" : ""}">${rebarActive ? "ReBAR Ativo (UEFI)" : isUefiMode ? "ReBAR Desligado" : "Bloqueado (CSM)"}</span>
          <span class="metric-sub">Modo: ${isUefiMode ? "UEFI / GPT" : "CSM Legacy"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Segurança &amp; Boot #1</span>
          <span class="metric-val ${!ftpmOn || bootOrder === "usb" ? "is-warn" : ""}">${bootOrder === "nvme" ? "SSD NVMe" : "USB Instalador"}</span>
          <span class="metric-sub">fTPM/Secure Boot: ${ftpmOn ? "ON" : "OFF"}</span>
        </div>
      `;

      logEl.innerHTML = `<strong>Diagnóstico UEFI:</strong> ${diag}`;
      drawQFanCurve();
    }

    [verEl, ramEl, vgaEl, xmpEl, rebarEl, ftpmEl, csmEl, orderEl, fanEl].forEach((el) => {
      el?.addEventListener("change", () => evaluate(false));
    });

    btnTest?.addEventListener("click", () => evaluate(true));

    btnFault?.addEventListener("click", () => {
      verEl.value = "ok";
      ramEl.value = "loose";
      vgaEl.value = "ok";
      evaluate(true);
    });

    btnCsm?.addEventListener("click", () => {
      verEl.value = "ok";
      ramEl.value = "dual";
      vgaEl.value = "ok";
      csmEl.value = "csm";
      rebarEl.value = "on";
      evaluate(true);
    });

    btnReset?.addEventListener("click", () => {
      verEl.value = "ok";
      ramEl.value = "dual";
      vgaEl.value = "ok";
      xmpEl.value = "on";
      rebarEl.value = "on";
      ftpmEl.value = "on";
      csmEl.value = "uefi";
      orderEl.value = "nvme";
      fanEl.value = "pwm-balanced";
      evaluate(true);
    });

    document.addEventListener("ggr-theme-change", drawQFanCurve);
    evaluate(false);
  }

  async function init() {
    const core = window.GGRTopicCore;
    core.initThemeSync();
    const data = await core.loadTopicContent(FALLBACK_CONTENT);

    initUefiSimulator();

    core.mountTopicShell({
      slug: "configuracao-bios",
      checklist: {
        badge: "PRIMEIRO BOOT & UEFI",
        heading: "Checklist do Primeiro Boot",
        items: [
          { id: "bios-cabos", title: "Energia e Debug LEDs conferidos", detail: "ATX 24-pin, EPS 8-pin e cabos PCIe da GPU travados até o clique." },
          { id: "bios-video", title: "Cabo de vídeo ligado na GPU", detail: "HDMI ou DisplayPort conectado na placa de vídeo dedicada, não na placa-mãe." },
          { id: "bios-xmp", title: "XMP / EXPO ativado pós-POST", detail: "Aplicar o perfil nominal da RAM após o sistema dar vídeo estável." },
          { id: "bios-rebar", title: "UEFI Only + Above 4G + ReBAR", detail: "Desativar CSM Legacy e habilitar Above 4G Decoding e Resizable BAR." },
          { id: "bios-boot", title: "Boot #1 no SSD NVMe após instalar SO", detail: "Priorizar o Windows Boot Manager no SSD e ajustar curvas de fan PWM." }
        ]
      }
    });

    core.renderXRay("xray-container", data.xrays);
    core.renderQuiz("quiz-container", data.quiz, "configuracao-bios");
    core.renderReferences("references-container", data.references);
    core.initScrollSpy();
  }

  document.addEventListener("DOMContentLoaded", init);
})();