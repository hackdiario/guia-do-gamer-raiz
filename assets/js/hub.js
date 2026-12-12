(() => {
  const PROGRESS_KEY = "ggr-progress-v1";

  const FALLBACK_TOPICS = [
    {
      id: "01",
      titulo: "Anatomia da Placa-Mãe e Chipsets",
      resumo: "Entenda sockets, VRMs, linhas PCIe e como identificar se uma placa suporta upgrades futuros sem gargalos elétricos.",
      categoria: "Hardware Base",
      status: "Publicada",
      slug: "placa-mae",
      tags: ["Placa-Mãe", "VRM", "PCIe", "Socket"]
    },
    {
      id: "02",
      titulo: "Fontes de Alimentação (PSU): Eficiência e Trilhos",
      resumo: "Como dimensionar potência real, interpretar certificações 80 Plus, ATX 3.0 e evitar fontes bomba.",
      categoria: "Energia & Refrigeração",
      status: "Publicada",
      slug: "fontes-alimentacao",
      tags: ["PSU", "80 Plus", "ATX 3.0", "Energia"]
    },
    {
      id: "03",
      titulo: "Memória RAM: Frequência, Latência (CL) e Dual Channel",
      resumo: "A matemática prática entre MHz e nanosegundos reais, ativação de perfis XMP/EXPO e topologia de slots.",
      categoria: "Hardware Base",
      status: "Publicada",
      slug: "memoria-ram",
      tags: ["DDR4", "DDR5", "XMP", "Latência"]
    },
    {
      id: "04",
      titulo: "Armazenamento NVMe, SATA e Controladoras DRAM",
      resumo: "Diferenças reais entre gerações PCIe Gen3/4/5, cache DRAM vs HMB e impacto direto em tempos de carregamento.",
      categoria: "Armazenamento",
      status: "Publicada",
      slug: "armazenamento-nvme",
      tags: ["SSD", "NVMe", "DRAM", "PCIe"]
    },
    {
      id: "05",
      titulo: "Consoles por Dentro: Arquitetura Unificada e Modos Gráficos",
      resumo: "Como funcionam APUs customizadas, memória GDDR6 compartilhada, VRR, HDMI 2.1 e modos Fidelidade vs Desempenho.",
      categoria: "Consoles & Display",
      status: "Publicada",
      slug: "arquitetura-consoles",
      tags: ["Consoles", "HDMI 2.1", "VRR", "APU"]
    },
    {
      id: "06",
      titulo: "Configuração de BIOS/UEFI e Primeiro Boot",
      resumo: "Checklist técnico pós-montagem: ordem de boot, Resizable BAR, curvas de fan e diagnóstico por LEDs/beeps.",
      categoria: "Diagnóstico & Setup",
      status: "Publicada",
      slug: "configuracao-bios",
      tags: ["BIOS", "UEFI", "ReBAR", "Boot"]
    },
    {
      id: "07",
      titulo: "GPU, VRAM e Análise de Gargalo Real",
      resumo: "Largura de banda, barramento de memória, esgotamento de VRAM e leitura de frametime vs FPS médio.",
      categoria: "Hardware Base",
      status: "Publicada",
      slug: "gpu-vram-e-gargalos",
      tags: ["GPU", "VRAM", "Frametime", "Gargalo"]
    },
    {
      id: "08",
      titulo: "CPU: IPC, Cache L1/L2/L3 e Escalonamento",
      resumo: "Como arquitetura, cache e distribuição de threads impactam jogos competitivos e mundos abertos.",
      categoria: "Hardware Base",
      status: "Publicada",
      slug: "cpu-cache-ipc-escalonamento",
      tags: ["CPU", "Cache L3", "IPC", "Threads"]
    },
    {
      id: "09",
      titulo: "Airflow, Pressão Positiva/Negativa e Pasta Térmica",
      resumo: "Fluxo de ar, pressão estática vs CFM, montagem de fans, AIO vs air cooler e hotspot.",
      categoria: "Energia & Refrigeração",
      status: "Publicada",
      slug: "airflow-pressao-e-termica",
      tags: ["Airflow", "Thermal", "Pasta Térmica", "Hotspot"]
    },
    {
      id: "10",
      titulo: "Latência de Ponta a Ponta, Frametime e Frame Generation",
      resumo: "Input lag, pipeline de renderização, V-Sync, G-Sync/FreeSync, Reflex/Anti-Lag e impacto de upscaling/FG.",
      categoria: "Performance & Input",
      status: "Publicada",
      slug: "latencia-sistema-reflex-e-frames",
      tags: ["Latência", "Frametime", "VRR", "Frame Gen"]
    },
    {
      id: "11",
      titulo: "Periféricos: Polling Rate, Sensores, Switches e Teclados",
      resumo: "DPI real, sensores ópticos, debounce, Rapid Trigger/Hall Effect, peso e ergonomia para consistência mecânica.",
      categoria: "Periféricos & Ergonomia",
      status: "Publicada",
      slug: "perifericos-polling-rate-e-sensores",
      tags: ["Mouse", "Polling Rate", "Hall Effect", "Periféricos"]
    },
    {
      id: "12",
      titulo: "Monitores e TVs: Painéis, Taxa de Atualização e HDR",
      resumo: "IPS, VA, OLED, tempo de resposta real, overdrive/inverse ghosting, VRR e calibração SDR/HDR.",
      categoria: "Consoles & Display",
      status: "Publicada",
      slug: "monitores-painel-hz-e-hdr",
      tags: ["Monitor", "OLED", "IPS", "VRR"]
    },
    {
      id: "13",
      titulo: "Rede Gamer: Jitter, Bufferbloat, Packet Loss e DNS",
      resumo: "Cabeamento Cat5e/Cat6, Wi-Fi 6/6E, QoS/SQM, NAT, rotas ISP e estabilidade em partidas competitivas.",
      categoria: "Rede & Conectividade",
      status: "Publicada",
      slug: "rede-bufferbloat-jitter-e-rota",
      tags: ["Jitter", "Bufferbloat", "Packet Loss", "Rede"]
    },
    {
      id: "14",
      titulo: "Diagnóstico de Instabilidade, Crash e Estresse",
      resumo: "Testes de estresse (CPU/GPU/RAM), logs de evento, undervolt/curva de tensão e isolamento de falha.",
      categoria: "Diagnóstico & Setup",
      status: "Publicada",
      slug: "diagnostico-travamentos-bsod-e-estabilidade",
      tags: ["Estresse", "Undervolt", "Crash", "Diagnóstico"]
    }
  ];

  const state = {
    topics: [],
    progress: {},
    search: "",
    category: "Todas",
    status: "Todas"
  };

  function readProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function initThemeToggle() {
    const toggleBtn = document.getElementById("theme-toggle");
    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("ggr-theme", next);
    });
  }

  async function loadTopics() {
    try {
      const response = await fetch("./assets/data/topics.json");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.topics = await response.json();
    } catch {
      state.topics = FALLBACK_TOPICS;
    }
    state.progress = readProgress();
    window.GGRTopicsList = state.topics;
  }

  function normalizeText(str) {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function renderCategoryChips() {
    const container = document.getElementById("category-filters");
    if (!container) return;

    const categories = ["Todas", ...new Set(state.topics.map((t) => t.categoria))];
    container.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="filter-chip ${state.category === cat ? "is-active" : ""}"
          data-category="${cat}">
          ${cat}
        </button>`
      )
      .join("");
  }

  function getFilteredTopics() {
    const query = normalizeText(state.search.trim());

    return state.topics.filter((topic) => {
      const matchesCategory =
        state.category === "Todas" || topic.categoria === state.category;

      const prog = state.progress[topic.slug];
      const isRead = Boolean(prog?.read);

      let matchesStatus = true;
      if (state.status === "Concluídos") matchesStatus = isRead;
      else if (state.status === "Pendentes") matchesStatus = !isRead;
      else if (state.status === "Publicada" || state.status === "Em breve") {
        matchesStatus = topic.status === state.status;
      }

      if (!matchesCategory || !matchesStatus) return false;
      if (!query) return true;

      const searchable = normalizeText(
        [topic.titulo, topic.resumo, topic.categoria, ...(topic.tags || [])].join(" ")
      );
      return searchable.includes(query);
    });
  }

  function renderProgressSummary() {
    const controlsPanel = document.querySelector(".controls-panel");
    if (!controlsPanel) return;

    let row = document.getElementById("hub-progress-row");
    if (!row) {
      row = document.createElement("div");
      row.id = "hub-progress-row";
      row.className = "hub-progress-row";
      controlsPanel.appendChild(row);
    }

    const total = state.topics.length;
    const completed = state.topics.filter((t) => Boolean(state.progress[t.slug]?.read)).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const hasAnyData = Object.keys(state.progress).length > 0;

    row.innerHTML = `
      <span>TRILHA DO SETUP: <strong>${completed}/${total}</strong> TÓPICOS CONCLUÍDOS (${pct}%)</span>
      <div class="hub-progress-track" aria-hidden="true">
        <div class="hub-progress-fill" style="width: ${pct}%"></div>
      </div>
      ${hasAnyData ? `<button type="button" class="btn-reset-progress" id="btn-reset-hub-progress">Limpar Progresso</button>` : ""}
    `;

    const resetBtn = document.getElementById("btn-reset-hub-progress");
    resetBtn?.addEventListener("click", () => {
      localStorage.removeItem(PROGRESS_KEY);
      state.progress = {};
      renderProgressSummary();
      renderCatalog();
    });
  }

  function renderCatalog() {
    const container = document.getElementById("catalog-container");
    const statsEl = document.getElementById("catalog-stats");
    if (!container) return;

    const filtered = getFilteredTopics();
    const publishedCount = state.topics.filter((t) => t.status === "Publicada").length;
    const doneCount = state.topics.filter((t) => Boolean(state.progress[t.slug]?.read)).length;

    if (statsEl) {
      statsEl.textContent = `${String(publishedCount).padStart(2, "0")}/${String(state.topics.length).padStart(2, "0")} PUBLICADOS · ${String(doneCount).padStart(2, "0")} CONCLUÍDOS`;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          Nenhum tópico encontrado para os filtros aplicados.
        </div>`;
      return;
    }

    container.innerHTML = filtered
      .map((topic) => {
        const isPublished = topic.status === "Publicada";
        const prog = state.progress[topic.slug] || {};
        const isRead = Boolean(prog.read);
        const hasQuiz = prog.quizScore !== null && prog.quizScore !== undefined && prog.quizTotal > 0;
        const checklistEntries = prog.checklist ? Object.values(prog.checklist).filter(Boolean).length : 0;

        const tagsHtml = (topic.tags || [])
          .map((tag) => `<span class="tag">#${tag}</span>`)
          .join("");

        const progressHtml =
          isRead || hasQuiz || checklistEntries > 0
            ? `<div class="topic-progress-chips">
                ${isRead ? `<span class="progress-chip is-done">✓ Concluído</span>` : ""}
                ${hasQuiz ? `<span class="progress-chip">Quiz ${prog.quizScore}/${prog.quizTotal}</span>` : ""}
                ${checklistEntries > 0 ? `<span class="progress-chip">Bancada ${checklistEntries} ✓</span>` : ""}
              </div>`
            : "";

        const innerContent = `
          <span class="topic-number">${topic.id}</span>
          <div class="topic-body">
            <div class="topic-meta-top">
              <span>${topic.categoria}</span>
            </div>
            <h2 class="topic-title">${topic.titulo}</h2>
            <p class="topic-summary">${topic.resumo}</p>
            <div class="topic-tags">${tagsHtml}</div>
            ${progressHtml}
          </div>
          <div class="topic-action">
            ${
              isPublished
                ? `<span class="badge-published">${isRead ? "Revisar →" : "Acessar →"}</span>`
                : `<span class="badge-upcoming">Em breve</span>`
            }
          </div>
        `;

        if (isPublished) {
          return `<a href="./topics/${topic.slug}/index.html" class="topic-item">${innerContent}</a>`;
        }

        return `<article class="topic-item is-upcoming" aria-disabled="true">${innerContent}</article>`;
      })
      .join("");
  }

  function bindEvents() {
    const searchInput = document.getElementById("search-input");
    const clearBtn = document.getElementById("clear-search");
    const categoryContainer = document.getElementById("category-filters");
    const statusContainer = document.getElementById("status-filters");

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.search = e.target.value;
        if (clearBtn) clearBtn.hidden = state.search.length === 0;
        renderCatalog();
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener("click", () => {
        state.search = "";
        searchInput.value = "";
        clearBtn.hidden = true;
        searchInput.focus();
        renderCatalog();
      });
    }

    if (categoryContainer) {
      categoryContainer.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-category]");
        if (!btn) return;
        state.category = btn.dataset.category;
        renderCategoryChips();
        renderCatalog();
      });
    }

    if (statusContainer) {
      statusContainer.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-status]");
        if (!btn) return;
        state.status = btn.dataset.status;

        statusContainer.querySelectorAll(".filter-chip").forEach((chip) => {
          chip.classList.toggle("is-active", chip === btn);
        });
        renderCatalog();
      });
    }

    window.addEventListener("pageshow", () => {
      state.progress = readProgress();
      renderProgressSummary();
      renderCatalog();
    });
  }

  async function init() {
    initThemeToggle();
    await loadTopics();
    renderCategoryChips();
    renderProgressSummary();
    renderCatalog();
    bindEvents();
  }

  document.addEventListener("DOMContentLoaded", init);
})();