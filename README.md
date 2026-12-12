# guia-do-gamer-raiz

Catálogo técnico e interativo em português voltado para quem quer entender a engenharia prática por trás de PCs, consoles, periféricos, monitores e redes — sem depender de mitos ou palpites para escolher, montar, configurar e diagnosticar o próprio setup.

---

## Principais Recursos

- **Índice Central Inteligente (`index.html`)**: Busca em tempo real por título, resumo ou tag, filtros por trilha temática e status, além de indicador consolidado de progresso salvo no navegador.
- **14 Laboratórios Interativos Únicos**: Cada tópico possui uma dinâmica didática específica em HTML5 Canvas / SVG / controles em tempo real adequada ao conceito físico ou lógico estudado.
- **Modo Bancada (Checklists Persistentes)**: Listas práticas de verificação passo a passo com barra de progresso, cópia rápida para a área de transferência e salvamento automático em `localStorage`.
- **Quiz Prático com Persistência e Botão "Refazer Quiz"**: Correção imediata com explicação técnica, cálculo de pontuação e opção de reiniciar a tentativa quando quiser.
- **Mitos vs. Realidade & Referências**: Seção de perguntas diretas (Raio-X) e links de documentação/ferramentas de medição reais.
- **Conexões Técnicas & Navegação Sequencial**: Cada página conecta o assunto atual a tópicos relacionados do catálogo e oferece paginação (`← Tópico Anterior`, `Índice Central`, `Próximo Tópico →`).
- **Tema Claro / Escuro + Responsividade Mobile**: Alternância de tema persistente (`ggr-theme`) sincronizada com os gráficos em Canvas e sumário horizontal fixo em telas menores.

---

## Catálogo dos 14 Tópicos e Dinâmicas

| # | Tópico | Trilha | Dinâmica Interativa |
|---|--------|--------|---------------------|
| 01 | **Anatomia da Placa-Mãe e Chipsets** | Hardware Base | Mapa interativo da placa-mãe, roteador de conflitos de pistas PCIe/M.2/SATA e telemetria de VRM |
| 02 | **Fontes de Alimentação (PSU): Eficiência e Trilhos** | Energia & Refrigeração | Osciloscópio ao vivo na linha +12V (ripple e picos transientes) + curva de eficiência 80 Plus |
| 03 | **Memória RAM: Frequência, Latência (CL) e Dual Channel** | Hardware Base | Corrida visual de latência (`ns`) vs. banda (`GB/s`), slots A1/A2/B1/B2 clicáveis e thrashing no SSD |
| 04 | **Armazenamento NVMe, SATA e Controladoras DRAM** | Armazenamento | Benchmark de escrita sustentada e saturação de cache SLC + matriz de escolha DRAM vs. HMB |
| 05 | **Consoles por Dentro: Arquitetura Unificada e Modos Gráficos** | Consoles & Display | Alocador de pool unificado de 16 GB GDDR6 e comparador visual de cadência (30/40/60/120 FPS) |
| 06 | **Configuração de BIOS/UEFI e Primeiro Boot** | Diagnóstico & Setup | Simulador UEFI multi-abas com curva Q-Fan (PWM vs. DC) e stepper de Debug LEDs (`CPU → DRAM → VGA → BOOT`) |
| 07 | **GPU, VRAM e Análise de Gargalo Real** | Hardware Base | OSD estilo RTSS/Afterburner com gráfico de frametime ao vivo e detecção de spillover de VRAM no PCIe |
| 08 | **CPU: IPC, Cache L1/L2/L3 e Escalonamento** | Hardware Base | Animação de hit/miss entre caches L1/L2/L3 e RAM + barras de escalonamento em P-Cores e E-Cores |
| 09 | **Airflow, Pressão Positiva/Negativa e Pasta Térmica** | Energia & Refrigeração | Túnel de vento 2D com 6 slots clicáveis (`Intake` / `Exhaust` / `Off`), partículas térmicas e entrada de poeira |
| 10 | **Latência de Ponta a Ponta, Frametime e Frame Generation** | Performance & Input | Arena interativa para sentir o input lag no cursor + decomposição do pipeline até o monitor |
| 11 | **Periféricos: Polling Rate, Sensores, Switches e Teclados** | Periféricos & Ergonomia | Medidor real de polling rate do mouse (`pointermove`), simulador Hall Effect / Rapid Trigger e calculadora de eDPI |
| 12 | **Monitores e TVs: Painéis, Taxa de Atualização e HDR** | Consoles & Display | Teste UFO de motion blur / inverse ghosting por painel + comparador visual HDR (SDR, Global, Mini-LED, OLED) |
| 13 | **Rede Gamer: Jitter, Bufferbloat, Packet Loss e DNS** | Rede & Conectividade | Simulador ao vivo da fila do roteador (`UDP Jogo` vs. `TCP Bulk`), efeito do SQM e gráfico de ping/jitter |
| 14 | **Diagnóstico de Instabilidade, Crash e Estresse** | Diagnóstico & Setup | Detetive de Hardware (4 casos clínicos com coleta de pistas) + curva interativa V/F de undervolt |

---

## Estrutura do Projeto

```text
guia-do-gamer-raiz/
├── index.html                  # Catálogo central com busca, filtros e barra de progresso geral
├── server.js                   # Servidor estático Express (porta 3000)
├── package.json                # Scripts e dependência do Express
├── metadata.json               # Metadados do projeto
├── assets/
│   ├── css/
│   │   ├── style.css           # Tokens visuais, tipografia editorial e estilos do hub
│   │   └── topic-base.css      # Layout, componentes compartilhados, Modo Bancada e responsividade dos tópicos
│   ├── data/
│   │   └── topics.json         # Catálogo central de tópicos, categorias, resumos e tags
│   └── js/
│       ├── hub.js              # Lógica de filtragem, busca e progresso no índice central
│       └── topic-core.js       # Núcleo compartilhado (progresso, Quiz, Raio-X, Modo Bancada, conexões e paginação)
└── topics/
    └── <slug-do-topico>/
        ├── index.html          # Estrutura editorial e laboratório específico do tópico
        ├── assets/data/
        │   └── content.json    # Textos de apoio, Raio-X, perguntas do quiz e referências
        └── assets/scripts/
            └── main.js         # Simulador exclusivo e inicialização via window.GGRTopicCore
```

---

## Como Executar Localmente

### Pré-requisitos

- **Node.js** 18+ (recomendado 20+)

### Instalação e Execução

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar o servidor local (http://localhost:3000)
npm run dev
```

### Scripts Disponíveis

- `npm run dev` / `npm start` — Inicia o servidor Express na porta `3000` (ou `process.env.PORT`).
- `npm run lint` — Valida a sintaxe JavaScript (`node --check`) do servidor, hub, núcleo compartilhado e todos os 14 tópicos.
- `npm run build` — Verifica a integridade estática do projeto.

---

## Tecnologias Utilizadas

- **Frontend**: HTML5, CSS3 (Custom Properties, Grid/Flexbox, Canvas 2D, SVG), JavaScript Vanilla (ES Modules / IIFE compartilhada).
- **Persistência**: `localStorage` do navegador (`ggr-theme` e `ggr-progress-v1`), sem necessidade de banco de dados externo ou login.
- **Servidor**: Node.js + Express 5 para servir arquivos estáticos.

---

Desenvolvido por **hackdiario** para fins de Aprendizado Prático e Interativo.
