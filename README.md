# 🌿 Pulve Guard — Gestão Operacional de Pulverização Agrícola

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_17-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini](https://img.shields.io/badge/Gemini_API-3.5_Flash_Lite-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Vercel](https://img.shields.io/badge/Vercel-Production-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://pulve-guard.vercel.app)

**Pulve Guard** é uma plataforma web **PWA** para gestão operacional de pulverizações no campo: importação de **Ficha de Campo / Receituário em PDF ou foto**, cálculo de **mistura de tanque** com cobertura parcial (%) e receita de tanque cheio + saideira, agendamento por **voz ou texto**, controle atômico de estoque por **foto de rótulo/NF**, avaliação climática em tempo real, relatórios em PDF, **operação offline no talhão** e **Modo Campo** de alto contraste sob sol forte.

👉 **Produção:** [https://pulve-guard.vercel.app](https://pulve-guard.vercel.app)

---

## ✨ Funcionalidades

### 🧪 1. Importação de Ficha de Campo (PDF/Foto), Mistura de Tanque & Calculadora
* **Importar Ficha de Campo em 1 clique:** suba o PDF ou foto do receituário da cooperativa/agrônomo (`POST /api/ia/ler-ficha`) para extrair automaticamente todas as glebas/áreas, produtos, doses, unidades (`L`, `kg`, `mL`, `g`) e **cobertura (%)** — ignorando sementes, adubação de base e páginas de resumo.
* **Seletor rápido de glebas & perfil do pulverizador:** alterne entre áreas da mesma ficha em 1 toque; **Taxa (L/ha)** e **Capacidade do tanque (L)** ficam salvas no aparelho para as próximas aplicações.
* **Mistura de tanque (até 8 insumos):** adicione fungicida + inseticida + adjuvante + foliar em uma mesma aplicação, com armazenamento estruturado (`pulverizacao_produtos`) e baixa atômica individual de estoque.
* **Cobertura parcial agronômica:** calcula o volume total proporcional à área tratada mantendo a dose cheia por tanque para nunca subdosar.
* **Plano na tela e em PDF:** exibe água total, quantidade de abastecimentos, receita por **tanque cheio** e **saideira (tanque fracionado)** diretamente no painel lateral e em PDF técnico.

### 📅 2. Calendário & Agendamento Inteligente (`/`)
* **Faixa climática proativa no topo:** semáforo instantâneo da janela de aplicação (*Ideal*, *Atenção* ou *Evitar*), temperatura, vento e umidade logo na abertura.
* **Agendamento rápido por voz ou texto:** dite em português (`Web Speech API`) ou escreva comandos naturais (ex.: *"Amanhã 06h, 1,5 L/ha Opera na Soja, 150 L calda"*) e `/api/ia/agendar` já preenche o painel com cultura e produto do estoque vinculados.
* **Alerta de janela crítica:** avisa automaticamente horários de pico de calor/evaporação (`10h–16h`) com ajuste em 1 clique para `06:00`.
* **Notificações nativas:** lembretes prévios via Web Notifications API para pulverizações pendentes.

### 📦 3. Estoque com Foto de Rótulo/NF & Baixa Atômica (`/estoque`)
* **Ler rótulo / NF:** foto comprimida no navegador enviada a `/api/ia/ler-produto` (Gemini Vision) preenche nome, categoria, quantidade, unidade e estoque mínimo.
* **Baixa atômica no PostgreSQL:** dedução via RPC `deduzir_estoque_produto` com bloqueio de linha (`FOR UPDATE`), evitando condições de corrida.
* Alertas visuais (*Em Estoque*, *Estoque Baixo*, *Esgotado*) e edição em painel lateral (`Sheet`).

### 🌦️ 4. Clima em Tempo Real & Janela de Pulverização
* **Proxy seguro de clima (`GET /api/clima/previsao`):** geolocalização automática por GPS + busca manual de cidade **inline**, com chave da OpenWeatherMap protegida exclusivamente no servidor e cache HTTP/local.
* **Motor agronômico instantâneo (Embrapa/ANDEF):** índice `0–100` calculado em tempo real e indicação da melhor janela prevista nos próximos dias.
* **Recomendação técnica (Gemini):** `/api/clima/analise` orienta a aplicação considerando o defensivo informado e a previsão dos próximos dias.

### 📊 5. Relatórios Gerenciais & Diagnóstico IA (`/relatorios`)
* Atalhos rápidos de período (*7 dias*, *30 dias*, *Este mês*, *Este ano*) e seletores de data.
* KPIs em `tabular-nums`, gráfico comparativo por cultura (Recharts carregado sob demanda) e ranking de conclusão.
* **Resumo operacional (Gemini):** `/api/ia/relatorio` cruza pendências do período com itens em alerta de estoque e inclui o diagnóstico automaticamente no **PDF** exportado.

### 📱 6. PWA Instalável & Operação Offline no Talhão
* **Instalável na tela inicial do celular** (`manifest.webmanifest` + Service Worker em `public/sw.js` com shell offline).
* **Cache local isolado por usuário:** agenda, culturas, estoque, áreas e último clima continuam acessíveis sem sinal 4G.
* **Fila offline de campo:** marque pulverizações como concluídas no talhão sem internet; a barra de status sincroniza automaticamente assim que o sinal voltar.

---

## 🎨 Evolução de UI / UX — "Caderno de Campo" & Modo Campo

A interface foi redesenhada com foco em uso real no campo e auditada com **0 falhas** pelo verificador visual Hallmark (`sloplint: 0 FAIL, 0 REFLEX, 0 WARN`):

| Aspecto | Melhoria aplicada |
| :--- | :--- |
| **Sistema visual *Caderno de Campo*** | Superfície fosca quente (`#F5F3EC`), cartões nítidos, verde floresta sólido (`#143D2B`) e ocre colheita (`#B4690E`), eliminando fundos translúcidos, glassmorphism e ruído decorativo. |
| **Tipografia orientada a dados** | **Plus Jakarta Sans** para leitura rápida + **JetBrains Mono** (`tabular-nums`) para doses, horários, áreas e indicadores. |
| **Zero modais empilhados** | Agendamento, Calculadora de Calda e cadastro de Estoque em **painéis laterais (`Sheet`)** de altura total com troca interna de tela; busca de cidade **inline** no modal de clima. |
| **Modo Campo (Alto Contraste)** | Alternador de 1 toque no cabeçalho (`html[data-theme="campo"]`, persistido no aparelho): fundo `#FFFFFF`, contraste > 18:1 sob sol direto, bordas de `2px` e alvos mínimos de toque de `44px`. |
| **Acessibilidade & LGPD** | Contraste AA/AAA, suporte a `prefers-reduced-motion`, foco visível instantâneo, banner de cookies e Termos de Privacidade conforme a **LGPD (Lei nº 13.709/2018)**. |

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
  subgraph Client["Frontend React + PWA"]
    UI["Caderno de Campo + Modo Campo"]
    OFF["Service Worker + Cache + Fila Offline"]
    ENGINE["Motor Local (Calda + Embrapa/ANDEF)"]
  end

  subgraph Vercel["Vercel Functions (/api/*)"]
    CLIMA["GET /api/clima/previsao"]
    IA["POST /api/clima/analise · /api/ia/agendar · /api/ia/ler-produto · /api/ia/ler-ficha · /api/ia/relatorio"]
  end

  subgraph Services["Serviços Externos (Server-Only Keys)"]
    OWM["OpenWeatherMap"]
    GEM["Gemini 3.5 Flash Lite"]
  end

  subgraph Supa["Supabase (sa-east-1)"]
    AUTH["Supabase Auth (JWT)"]
    PG["PostgreSQL 17 + RLS Otimizado + RPC Atômica"]
  end

  UI --> OFF
  UI --> ENGINE
  UI -->|"Bearer JWT"| Vercel
  UI -->|"CRUD + RLS"| Supa
  Vercel -->|"Valida JWT"| AUTH
  CLIMA --> OWM
  IA --> GEM
```

### Destaques de Engenharia & Segurança
* **RLS otimizado (`(select auth.uid())`)** e índices em todas as chaves estrangeiras (`0` alertas de RLS/FK no Supabase Advisor).
* **Chaves privadas exclusivamente no servidor** (`GEMINI_API_KEY` e `OPENWEATHER_API_KEY` jamais expostas ao navegador).
* **Code splitting:** gráfico Recharts carregado sob demanda (chunk de `RelatoriosPage` reduzido de 376 kB para ~17 kB).

---

## 🔐 Variáveis de Ambiente

### Frontend (`.env` / Vercel)
```env
VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<sua-anon-key>
# Opcional: backend externo (sem ela, CRUD usa Supabase RLS + RPC e clima/IA usam Vercel Functions /api/*)
VITE_API_URL=
```

### Servidor / Vercel Functions (somente backend — nunca prefixar com `VITE_`)
```env
GEMINI_API_KEY=<sua-chave-google-ai-studio>
OPENWEATHER_API_KEY=<sua-chave-openweathermap>
# Opcional (padrão: gemini-3.5-flash-lite)
GEMINI_MODEL=gemini-3.5-flash-lite
```

---

## 💻 Execução Local & Testes

```bash
# 1. Clonar o repositório
git clone https://github.com/zakkw92/pulve-guard.git
cd pulve-guard

# 2. Instalar dependências
npm install

# 3. Configurar o arquivo .env a partir do .env.example
cp .env.example .env

# 4. Rodar em desenvolvimento
npm run dev

# 5. Executar a suíte de testes (11 suítes / 40 testes unitários)
npm run test

# 6. Build de produção
npm run build
```

---

## 🗺️ Roadmap

- [ ] **Multiusuário por fazenda** (Gestor, Agrônomo e Operador com convite por e-mail e RLS por propriedade)
- [ ] **Offline V2** (criação de agendamentos e baixas de estoque em fila offline)
- [ ] **Exportação para Google Sheets** como complemento aos relatórios em PDF

---

## 📜 Licença

Desenvolvido por **Pulve Guard** — Todos os direitos reservados.
