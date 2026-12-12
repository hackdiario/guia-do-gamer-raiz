(() => {
  const PROGRESS_KEY = "ggr-progress-v1";

  const TOPICS_CATALOG = [
    {
      id: "01",
      titulo: "Anatomia da Placa-Mãe e Chipsets",
      categoria: "Hardware Base",
      slug: "placa-mae",
      related: [
        { slug: "configuracao-bios", why: "Onde você configura XMP, ReBAR, curvas de fan e atualiza o firmware da placa." },
        { slug: "fontes-alimentacao", why: "Alimentação EPS 12V e ATX 24-pin que chegam diretamente no VRM da placa-mãe." },
        { slug: "armazenamento-nvme", why: "Entenda quais slots M.2 usam pistas da CPU ou do chipset sem cortar portas SATA." }
      ]
    },
    {
      id: "02",
      titulo: "Fontes de Alimentação (PSU): Eficiência e Trilhos",
      categoria: "Energia & Refrigeração",
      slug: "fontes-alimentacao",
      related: [
        { slug: "placa-mae", why: "Conexão EPS 8-pin, ATX 24-pin e entrega estável de corrente aos VRMs." },
        { slug: "gpu-vram-e-gargalos", why: "Picos transientes de GPUs modernas e dimensionamento do cabo 12V-2x6." },
        { slug: "diagnostico-travamentos-bsod-e-estabilidade", why: "Como diferenciar desarme de fonte (OCP/OPP) de crash por RAM ou GPU." }
      ]
    },
    {
      id: "03",
      titulo: "Memória RAM: Frequência, Latência (CL) e Dual Channel",
      categoria: "Hardware Base",
      slug: "memoria-ram",
      related: [
        { slug: "configuracao-bios", why: "Como ativar XMP/EXPO e validar o treinamento de memória na UEFI." },
        { slug: "cpu-cache-ipc-escalonamento", why: "Por que a hierarquia de cache L1/L2/L3 reduz a dependência da latência da RAM." },
        { slug: "diagnostico-travamentos-bsod-e-estabilidade", why: "Identificar telas azuis e erros de instabilidade causados por perfis agressivos de RAM." }
      ]
    },
    {
      id: "04",
      titulo: "Armazenamento NVMe, SATA e Controladoras DRAM",
      categoria: "Armazenamento",
      slug: "armazenamento-nvme",
      related: [
        { slug: "placa-mae", why: "Roteamento de slots M.2 na CPU vs. Chipset e compartilhamento de pistas." },
        { slug: "configuracao-bios", why: "Ordem de boot UEFI/GPT e reconhecimento do SSD na primeira inicialização." },
        { slug: "airflow-pressao-e-termica", why: "Impacto do fluxo de ar sobre controladoras NVMe Gen4/Gen5 quentes." }
      ]
    },
    {
      id: "05",
      titulo: "Consoles por Dentro: Arquitetura Unificada e Modos Gráficos",
      categoria: "Consoles & Display",
      slug: "arquitetura-consoles",
      related: [
        { slug: "monitores-painel-hz-e-hdr", why: "Como escolher TV/Monitor com HDMI 2.1, VRR e HDR real para o console." },
        { slug: "latencia-sistema-reflex-e-frames", why: "Diferença prática de resposta entre modos de 30, 40 e 60/120 FPS." },
        { slug: "gpu-vram-e-gargalos", why: "Comparação entre memória unificada GDDR6 do console e RAM+VRAM separadas no PC." }
      ]
    },
    {
      id: "06",
      titulo: "Configuração de BIOS/UEFI e Primeiro Boot",
      categoria: "Diagnóstico & Setup",
      slug: "configuracao-bios",
      related: [
        { slug: "placa-mae", why: "Localização dos Debug LEDs, Clear CMOS e porta USB de BIOS Flashback." },
        { slug: "memoria-ram", why: "Ativação segura de perfis XMP/EXPO e checagem de slots A2/B2." },
        { slug: "diagnostico-travamentos-bsod-e-estabilidade", why: "O que fazer quando uma mudança de BIOS impede o boot ou gera instabilidade." }
      ]
    },
    {
      id: "07",
      titulo: "GPU, VRAM e Análise de Gargalo Real",
      categoria: "Hardware Base",
      slug: "gpu-vram-e-gargalos",
      related: [
        { slug: "cpu-cache-ipc-escalonamento", why: "Quando a GPU cai abaixo de 95% de uso porque a CPU limita os quadros." },
        { slug: "latencia-sistema-reflex-e-frames", why: "Como a fila de renderização em 99% de GPU aumenta o input lag e como o Reflex resolve." },
        { slug: "fontes-alimentacao", why: "Consumo contínuo, picos transientes e cabos de alimentação da placa de vídeo." }
      ]
    },
    {
      id: "08",
      titulo: "CPU: IPC, Cache L1/L2/L3 e Escalonamento",
      categoria: "Hardware Base",
      slug: "cpu-cache-ipc-escalonamento",
      related: [
        { slug: "gpu-vram-e-gargalos", why: "Leitura conjunta de uso de GPU, frametime e gargalo de CPU em jogos." },
        { slug: "airflow-pressao-e-termica", why: "Como temperatura e cooler definem o boost sustentado do processador." },
        { slug: "memoria-ram", why: "Relação direta entre cache L3, latência da RAM e FPS mínimo (1% Low)." }
      ]
    },
    {
      id: "09",
      titulo: "Airflow, Pressão Positiva/Negativa e Pasta Térmica",
      categoria: "Energia & Refrigeração",
      slug: "airflow-pressao-e-termica",
      related: [
        { slug: "cpu-cache-ipc-escalonamento", why: "Evite thermal throttling e mantenha clocks de boost elevados sob carga." },
        { slug: "placa-mae", why: "Fluxo de ar sobre os dissipadores de VRM e slots M.2." },
        { slug: "diagnostico-travamentos-bsod-e-estabilidade", why: "Diferenciar superaquecimento/hotspot de instabilidade elétrica." }
      ]
    },
    {
      id: "10",
      titulo: "Latência de Ponta a Ponta, Frametime e Frame Generation",
      categoria: "Performance & Input",
      slug: "latencia-sistema-reflex-e-frames",
      related: [
        { slug: "monitores-painel-hz-e-hdr", why: "Janela de atualização, tempo de resposta de pixel e faixa de VRR da tela." },
        { slug: "perifericos-polling-rate-e-sensores", why: "A primeira etapa da cadeia: polling rate do mouse e atuação do teclado." },
        { slug: "gpu-vram-e-gargalos", why: "Por que o FPS base real e a fila da GPU dominam a sensação de resposta." }
      ]
    },
    {
      id: "11",
      titulo: "Periféricos: Polling Rate, Sensores, Switches e Teclados",
      categoria: "Periféricos & Ergonomia",
      slug: "perifericos-polling-rate-e-sensores",
      related: [
        { slug: "latencia-sistema-reflex-e-frames", why: "Como a latência do mouse/teclado se soma ao pipeline até o monitor." },
        { slug: "cpu-cache-ipc-escalonamento", why: "Impacto de polling rates altos (4000–8000 Hz) nas interrupções de CPU." },
        { slug: "monitores-painel-hz-e-hdr", why: "Por que 2000+ Hz no mouse brilha mais em monitores de 144 Hz / 240 Hz+." }
      ]
    },
    {
      id: "12",
      titulo: "Monitores e TVs: Painéis, Taxa de Atualização e HDR",
      categoria: "Consoles & Display",
      slug: "monitores-painel-hz-e-hdr",
      related: [
        { slug: "latencia-sistema-reflex-e-frames", why: "Sincronia VRR, scanout da tela e redução de atraso sem tearing." },
        { slug: "arquitetura-consoles", why: "Compatibilidade de HDMI 2.1, ALLM, 4K 120 Hz e VRR em consoles." },
        { slug: "gpu-vram-e-gargalos", why: "Dimensionar a GPU certa para empurrar a resolução e os Hz do painel." }
      ]
    },
    {
      id: "13",
      titulo: "Rede Gamer: Jitter, Bufferbloat, Packet Loss e DNS",
      categoria: "Rede & Conectividade",
      slug: "rede-bufferbloat-jitter-e-rota",
      related: [
        { slug: "latencia-sistema-reflex-e-frames", why: "Não confundir lag de rede/rubberbanding com stuttering local de frametime." },
        { slug: "arquitetura-consoles", why: "Configuração de NAT, Ethernet e baixa latência em jogos online no console." },
        { slug: "diagnostico-travamentos-bsod-e-estabilidade", why: "Como isolar se um travamento em partida vem da rede ou do hardware." }
      ]
    },
    {
      id: "14",
      titulo: "Diagnóstico de Instabilidade, Crash e Estresse",
      categoria: "Diagnóstico & Setup",
      slug: "diagnostico-travamentos-bsod-e-estabilidade",
      related: [
        { slug: "fontes-alimentacao", why: "Quando desligamentos súbitos apontam para fonte sem margem para transientes." },
        { slug: "memoria-ram", why: "Testes de memória para eliminar erros silenciosos e BSODs de XMP/EXPO." },
        { slug: "configuracao-bios", why: "Reset seguro (Clear CMOS), atualização de BIOS e revisão de tensões." }
      ]
    }
  ];

  function readAllProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function writeAllProgress(data) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }

  function getTopicProgress(slug) {
    const all = readAllProgress();
    return all[slug] || { read: false, quizAnswers: {}, quizScore: null, quizTotal: 0, checklist: {} };
  }

  function updateTopicProgress(slug, updater) {
    const all = readAllProgress();
    const prev = all[slug] || { read: false, quizAnswers: {}, quizScore: null, quizTotal: 0, checklist: {} };
    all[slug] = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
    writeAllProgress(all);
    document.dispatchEvent(new CustomEvent("ggr-progress-updated", { detail: { slug, progress: all[slug] } }));
    return all[slug];
  }

  function getCurrentSlug() {
    const parts = window.location.pathname.split("/").filter(Boolean);
    const topicsIdx = parts.indexOf("topics");
    if (topicsIdx !== -1 && parts[topicsIdx + 1]) {
      return parts[topicsIdx + 1];
    }
    return "";
  }

  function getThemeColors() {
    const s = getComputedStyle(document.documentElement);
    const get = (v, fb) => s.getPropertyValue(v).trim() || fb;
    return {
      bgPage: get("--bg-page", "#faf9f6"),
      bgSurface: get("--bg-surface", "#ffffff"),
      bgSubtle: get("--bg-subtle", "#f2f0eb"),
      textPrimary: get("--text-primary", "#141413"),
      textSecondary: get("--text-secondary", "#52524e"),
      textMuted: get("--text-muted", "#787873"),
      borderColor: get("--border-color", "#dcdad3"),
      borderStrong: get("--border-strong", "#141413"),
      accentRed: get("--accent-red", "#ef4444")
    };
  }

  function initThemeSync(onThemeChange) {
    const toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn && !toggleBtn.dataset.bound) {
      toggleBtn.dataset.bound = "1";
      toggleBtn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") || "light";
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("ggr-theme", next);
        document.dispatchEvent(new CustomEvent("ggr-theme-change", { detail: { theme: next } }));
      });
    }
    if (typeof onThemeChange === "function") {
      document.addEventListener("ggr-theme-change", () => onThemeChange(getThemeColors()));
    }
  }

  async function loadTopicContent(fallback) {
    try {
      const res = await fetch("./assets/data/content.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch {
      return fallback;
    }
  }

  function renderXRay(containerId, items) {
    const container = document.getElementById(containerId);
    if (!container || !Array.isArray(items)) return;

    container.innerHTML = items
      .map(
        (item, idx) => `
        <article class="xray-card" id="xray-${idx}">
          <button type="button" class="xray-trigger" aria-expanded="false" aria-controls="xray-body-${idx}">
            <span>${item.question}</span>
            <span class="xray-indicator" aria-hidden="true">+</span>
          </button>
          <div id="xray-body-${idx}" class="xray-body">
            <p>${item.answer}</p>
          </div>
        </article>`
      )
      .join("");

    if (!container.dataset.xrayBound) {
      container.dataset.xrayBound = "1";
      container.addEventListener("click", (e) => {
        const btn = e.target.closest(".xray-trigger");
        if (!btn) return;
        const card = btn.closest(".xray-card");
        const expanded = btn.getAttribute("aria-expanded") === "true";

        btn.setAttribute("aria-expanded", String(!expanded));
        card.classList.toggle("is-open", !expanded);
        btn.querySelector(".xray-indicator").textContent = !expanded ? "−" : "+";
      });
    }
  }

  function renderQuiz(containerId, questions, slug = getCurrentSlug()) {
    const container = document.getElementById(containerId);
    if (!container || !Array.isArray(questions)) return;

    function draw() {
      const prog = getTopicProgress(slug);
      const savedAnswers = prog.quizAnswers || {};
      const answeredCount = Object.keys(savedAnswers).length;

      container.innerHTML = `
        ${questions
          .map((q, qIndex) => {
            const chosen = savedAnswers[qIndex];
            const isAnswered = chosen !== undefined;
            const isRight = chosen === q.correct;

            return `
            <div class="quiz-question" data-qid="${q.id || qIndex}">
              <p class="quiz-q-title">${qIndex + 1}. ${q.prompt}</p>
              <div class="quiz-options">
                ${q.options
                  .map((opt, oIndex) => {
                    let cls = "quiz-option-btn";
                    if (isAnswered) {
                      if (oIndex === q.correct) cls += " is-correct";
                      else if (oIndex === chosen && chosen !== q.correct) cls += " is-wrong";
                    }
                    return `
                    <button type="button" class="${cls}" data-qindex="${qIndex}" data-oindex="${oIndex}" ${isAnswered ? "disabled" : ""}>
                      ${opt}
                    </button>`;
                  })
                  .join("")}
              </div>
              <div class="quiz-feedback" ${isAnswered ? "" : "hidden"}>
                ${isAnswered ? `<strong>${isRight ? "Correto:" : "Incorreto:"}</strong> ${q.explanation}` : ""}
              </div>
            </div>`;
          })
          .join("")}
        <div class="quiz-actions">
          <button type="button" id="quiz-finish-btn" class="btn-primary-red">Calcular Pontuação Final</button>
          ${answeredCount > 0 ? `<button type="button" id="quiz-reset-btn" class="btn-ghost">Refazer Quiz</button>` : ""}
        </div>
        <div id="quiz-score" class="quiz-score" aria-live="polite"></div>
      `;

      const scoreEl = document.getElementById("quiz-score");
      if (answeredCount > 0) {
        let score = 0;
        questions.forEach((q, idx) => {
          if (savedAnswers[idx] === q.correct) score += 1;
        });
        if (answeredCount === questions.length) {
          scoreEl.textContent = `Pontuação salva: ${score} / ${questions.length} (${Math.round((score / questions.length) * 100)}%)`;
        } else {
          scoreEl.textContent = `Progresso parcial: ${answeredCount} / ${questions.length} respondidas`;
        }
      }
    }

    if (!container.dataset.quizBound) {
      container.dataset.quizBound = "1";
      container.addEventListener("click", (e) => {
        const optBtn = e.target.closest(".quiz-option-btn");
        if (optBtn) {
          const qIndex = Number(optBtn.dataset.qindex);
          const oIndex = Number(optBtn.dataset.oindex);

          updateTopicProgress(slug, (prev) => {
            const nextAnswers = { ...(prev.quizAnswers || {}), [qIndex]: oIndex };
            let score = 0;
            questions.forEach((q, idx) => {
              if (nextAnswers[idx] === q.correct) score += 1;
            });
            const allDone = Object.keys(nextAnswers).length === questions.length;
            return {
              ...prev,
              quizAnswers: nextAnswers,
              quizScore: score,
              quizTotal: questions.length,
              read: allDone ? true : prev.read
            };
          });

          draw();
          return;
        }

        if (e.target.id === "quiz-finish-btn") {
          const prog = getTopicProgress(slug);
          const saved = prog.quizAnswers || {};
          let score = 0;
          questions.forEach((q, idx) => {
            if (saved[idx] === q.correct) score += 1;
          });
          const count = Object.keys(saved).length;
          updateTopicProgress(slug, (prev) => ({
            ...prev,
            quizScore: score,
            quizTotal: questions.length
          }));
          const scoreEl = document.getElementById("quiz-score");
          if (scoreEl) {
            scoreEl.textContent = `Pontuação: ${score} / ${questions.length} (${count} respondidas)`;
          }
          return;
        }

        if (e.target.id === "quiz-reset-btn") {
          updateTopicProgress(slug, (prev) => ({
            ...prev,
            quizAnswers: {},
            quizScore: null,
            quizTotal: questions.length
          }));
          draw();
        }
      });
    }

    draw();
  }

  function renderReferences(containerId, groups) {
    const container = document.getElementById(containerId);
    if (!container || !Array.isArray(groups)) return;

    container.innerHTML = groups
      .map(
        (group) => `
        <div class="ref-card">
          <h3>${group.category}</h3>
          <ul>
            ${group.items
              .map(
                (item) => `
                <li>
                  <a href="${item.url}" target="_blank" rel="noopener noreferrer">${item.title}</a>
                  <span>${item.note}</span>
                </li>`
              )
              .join("")}
          </ul>
        </div>`
      )
      .join("");
  }

  function renderBenchChecklist(container, slug, config) {
    if (!container || !config || !Array.isArray(config.items)) return;

    function draw() {
      const prog = getTopicProgress(slug);
      const checks = prog.checklist || {};
      const total = config.items.length;
      const done = config.items.filter((item) => Boolean(checks[item.id])).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;

      container.innerHTML = `
        <div class="bench-box" data-bench-slug="${slug}">
          <div class="bench-header">
            <span class="bench-badge">MODO BANCADA · ${config.badge || "CHECKLIST PRÁTICO"}</span>
            <span class="bench-counter">${done} de ${total} verificados (${pct}%)</span>
          </div>
          <div class="bench-progress-track" aria-hidden="true">
            <div class="bench-progress-fill" style="width: ${pct}%"></div>
          </div>
          <div class="bench-list">
            ${config.items
              .map((item) => {
                const checked = Boolean(checks[item.id]);
                return `
                <label class="bench-row ${checked ? "is-checked" : ""}">
                  <input type="checkbox" data-bench-id="${item.id}" ${checked ? "checked" : ""}>
                  <span class="bench-row-text"><strong>${item.title}:</strong> ${item.detail}</span>
                </label>`;
              })
              .join("")}
          </div>
          <div class="bench-actions">
            <button type="button" class="btn-ghost" data-bench-copy="1">Copiar Resumo da Bancada</button>
            <button type="button" class="btn-ghost" data-bench-reset="1">Limpar Checklist</button>
            <span class="bench-copy-status" aria-live="polite"></span>
          </div>
        </div>
      `;
    }

    if (!container.dataset.benchBound) {
      container.dataset.benchBound = "1";
      container.addEventListener("change", (e) => {
        const cb = e.target.closest("input[data-bench-id]");
        if (!cb) return;
        const itemId = cb.dataset.benchId;
        updateTopicProgress(slug, (prev) => ({
          ...prev,
          checklist: {
            ...(prev.checklist || {}),
            [itemId]: cb.checked
          }
        }));
        draw();
      });

      container.addEventListener("click", async (e) => {
        if (e.target.closest("[data-bench-reset]")) {
          updateTopicProgress(slug, (prev) => ({ ...prev, checklist: {} }));
          draw();
          return;
        }
        if (e.target.closest("[data-bench-copy]")) {
          const prog = getTopicProgress(slug);
          const checks = prog.checklist || {};
          const topicMeta = TOPICS_CATALOG.find((t) => t.slug === slug);
          const header = `guia-do-gamer-raiz — Modo Bancada: ${topicMeta ? topicMeta.titulo : slug}`;
          const lines = config.items.map((item) => {
            const mark = checks[item.id] ? "[x]" : "[ ]";
            return `${mark} ${item.title}: ${item.detail}`;
          });
          const text = `${header}\n\n${lines.join("\n")}`;
          const statusEl = container.querySelector(".bench-copy-status");
          try {
            await navigator.clipboard.writeText(text);
            if (statusEl) statusEl.textContent = "Checklist copiado!";
          } catch {
            if (statusEl) statusEl.textContent = "Resumo pronto no console/seleção.";
          }
          setTimeout(() => {
            if (statusEl) statusEl.textContent = "";
          }, 2500);
        }
      });
    }

    draw();
  }

  function mountTopicShell(options = {}) {
    const slug = options.slug || getCurrentSlug();
    const mainEl = document.querySelector(".topic-main");
    if (!mainEl || !slug) return;

    const topicIndex = TOPICS_CATALOG.findIndex((t) => t.slug === slug);
    const currentTopic = TOPICS_CATALOG[topicIndex];

    // 1. Progress Strip at top of .topic-main
    let progressEl = document.getElementById("topic-progress-bar");
    if (!progressEl) {
      progressEl = document.createElement("div");
      progressEl.id = "topic-progress-bar";
      progressEl.className = "topic-progress-bar";
      mainEl.prepend(progressEl);
    }

    function updateProgressBar() {
      const prog = getTopicProgress(slug);
      const hasQuiz = prog.quizScore !== null && prog.quizTotal > 0;
      const quizText = hasQuiz ? `Quiz: ${prog.quizScore}/${prog.quizTotal}` : "Quiz: pendente";

      const benchItems = options.checklist?.items || [];
      const benchDone = benchItems.filter((item) => Boolean(prog.checklist?.[item.id])).length;
      const benchText = benchItems.length > 0 ? `Bancada: ${benchDone}/${benchItems.length}` : "";

      progressEl.innerHTML = `
        <div class="progress-meta-pills">
          <span class="progress-stat ${hasQuiz && prog.quizScore === prog.quizTotal ? "is-done" : ""}">${quizText}</span>
          ${benchText ? `<span class="progress-stat ${benchDone === benchItems.length ? "is-done" : ""}">${benchText}</span>` : ""}
        </div>
        <button type="button" class="btn-mark-read ${prog.read ? "is-read" : ""}" id="btn-toggle-read">
          ${prog.read ? "✓ Tópico Concluído" : "Marcar como Concluído"}
        </button>
      `;
    }

    progressEl.addEventListener("click", (e) => {
      if (e.target.id === "btn-toggle-read") {
        updateTopicProgress(slug, (prev) => ({ ...prev, read: !prev.read }));
        updateProgressBar();
      }
    });

    document.addEventListener("ggr-progress-updated", (e) => {
      if (e.detail?.slug === slug) updateProgressBar();
    });

    updateProgressBar();

    // 2. Modo Bancada Checklist section (either mount into custom #bench-container or inject before #sec-raiox)
    if (options.checklist && Array.isArray(options.checklist.items)) {
      let benchMount = document.getElementById("bench-checklist-mount");
      if (!benchMount) {
        const raioxSec = document.getElementById("sec-raiox");
        const sec = document.createElement("section");
        sec.id = "sec-bancada";
        sec.innerHTML = `
          <h2>Modo Bancada: ${options.checklist.heading || "Checklist Prático de Verificação"}</h2>
          <p>${options.checklist.intro || "Use este checklist com o hardware na mesa. Suas marcações ficam salvas neste navegador."}</p>
          <div id="bench-checklist-mount"></div>
        `;
        if (raioxSec) {
          mainEl.insertBefore(sec, raioxSec);
        } else {
          mainEl.appendChild(sec);
        }
        benchMount = sec.querySelector("#bench-checklist-mount");

        const anchorList = document.getElementById("anchor-list");
        const raioxLink = anchorList?.querySelector('a[href="#sec-raiox"]')?.closest("li");
        if (anchorList && !anchorList.querySelector('a[href="#sec-bancada"]')) {
          const li = document.createElement("li");
          li.innerHTML = `<a href="#sec-bancada">Modo Bancada</a>`;
          if (raioxLink) anchorList.insertBefore(li, raioxLink);
          else anchorList.appendChild(li);
        }
      }
      renderBenchChecklist(benchMount, slug, options.checklist);
    }

    // 3. Conexões Técnicas (Cross-links) + Sequential Pager at bottom of .topic-main
    if (currentTopic && !document.getElementById("sec-conexoes")) {
      const relatedCards = (currentTopic.related || [])
        .map((rel) => {
          const target = TOPICS_CATALOG.find((t) => t.slug === rel.slug);
          if (!target) return "";
          return `
            <a class="related-card" href="../${target.slug}/index.html">
              <span class="related-meta">Tópico ${target.id} · ${target.categoria}</span>
              <span class="related-title">${target.titulo} &rarr;</span>
              <span class="related-why">${rel.why}</span>
            </a>
          `;
        })
        .join("");

      if (relatedCards) {
        const connSec = document.createElement("section");
        connSec.id = "sec-conexoes";
        connSec.innerHTML = `
          <h2>Conexões Técnicas Relacionadas</h2>
          <p>Continue conectando este assunto com os demais sistemas do setup:</p>
          <div class="related-grid">${relatedCards}</div>
        `;
        mainEl.appendChild(connSec);

        const anchorList = document.getElementById("anchor-list");
        if (anchorList && !anchorList.querySelector('a[href="#sec-conexoes"]')) {
          const li = document.createElement("li");
          li.innerHTML = `<a href="#sec-conexoes">Conexões</a>`;
          anchorList.appendChild(li);
        }
      }
    }

    if (topicIndex !== -1 && !document.getElementById("topic-pager")) {
      const prevTopic = topicIndex > 0 ? TOPICS_CATALOG[topicIndex - 1] : null;
      const nextTopic = topicIndex < TOPICS_CATALOG.length - 1 ? TOPICS_CATALOG[topicIndex + 1] : null;

      const pager = document.createElement("nav");
      pager.id = "topic-pager";
      pager.className = "topic-pager";
      pager.setAttribute("aria-label", "Navegação sequencial entre tópicos");

      pager.innerHTML = `
        ${
          prevTopic
            ? `<a class="pager-link pager-prev" href="../${prevTopic.slug}/index.html">
                <span class="pager-dir">&larr; Tópico Anterior (${prevTopic.id})</span>
                <span class="pager-title">${prevTopic.titulo}</span>
              </a>`
            : `<div class="pager-placeholder"><span>Início da Trilha (01)</span></div>`
        }
        <a class="pager-link pager-home" href="../../index.html">Índice Central</a>
        ${
          nextTopic
            ? `<a class="pager-link pager-next" href="../${nextTopic.slug}/index.html">
                <span class="pager-dir">Próximo Tópico (${nextTopic.id}) &rarr;</span>
                <span class="pager-title">${nextTopic.titulo}</span>
              </a>`
            : `<div class="pager-placeholder"><span>Fim da Trilha (14)</span></div>`
        }
      `;
      mainEl.appendChild(pager);
    }
  }

  function initScrollSpy() {
    const links = document.querySelectorAll("#anchor-list a");
    const sections = document.querySelectorAll(".topic-main section[id]");
    if (!links.length || !sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            links.forEach((a) => {
              const active = a.getAttribute("href") === `#${id}`;
              a.classList.toggle("is-active", active);
              if (active && window.innerWidth <= 860) {
                a.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
              }
            });
          }
        });
      },
      { rootMargin: "-18% 0px -65% 0px" }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  function injectTutorWidget() {
    if (!document.querySelector('link[href$="tutor-widget.css"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "../../assets/css/tutor-widget.css";
      document.head.appendChild(link);
    }
    if (!document.querySelector('script[src$="tutor-widget.js"]')) {
      const script = document.createElement("script");
      script.src = "../../assets/js/tutor-widget.js";
      document.body
        ? document.body.appendChild(script)
        : document.addEventListener("DOMContentLoaded", () => document.body.appendChild(script));
    }
  }

  injectTutorWidget();

  window.GGRTopicCore = {
    TOPICS_CATALOG,
    getCurrentSlug,
    getThemeColors,
    initThemeSync,
    loadTopicContent,
    getTopicProgress,
    updateTopicProgress,
    mountTopicShell,
    renderXRay,
    renderQuiz,
    renderReferences,
    initScrollSpy
  };
})();
