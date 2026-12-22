# 🌿 Pulve Guard — Gestão Agrícola e Controle de Pulverização

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini](https://img.shields.io/badge/Gemini_API-2.5_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://pulve-guard.vercel.app)

**Pulve Guard** é uma plataforma web para gestão operacional de pulverizações agrícolas: agendamento por voz ou texto, avaliação climática em tempo real, cálculo de calda com receita de tanque cheio e saideira, controle atômico de estoque com leitura de rótulos/notas por foto, relatórios gerenciais em PDF e **Modo Campo** de alto contraste para uso sob sol forte.

---

## ✨ Funcionalidades

### 📅 1. Calendário & Agendamento Inteligente (`/`)
* **Faixa climática proativa no topo:** exibe na abertura o semáforo da janela de pulverização (*Ideal*, *Atenção* ou *Evitar*), temperatura, velocidade do vento e umidade.
* **Agendamento rápido por voz ou texto:** dite em português (Web Speech API) ou escreva frases naturais (ex.: *"Amanhã 06h, 1,5 L/ha Opera na Soja, 150 L calda"*) e a função serverless `/api/ia/agendar` (Gemini) preenche o painel lateral automaticamente, vinculando cultura e produto do estoque.
* **Alerta climático no agendamento:** dentro do painel lateral (**Sheet**), avisa sobre horários de pico de calor/vento (10h–16h) com ajuste em 1 clique para `06:00`.
* **Notificações nativas:** lembretes prévios via Web Notifications API para pulverizações pendentes.

### 🧪 2. Mistura de Tanque, Importação de Ficha PDF & Calculadora Integrada
* **Importação de Ficha de Campo (PDF ou foto):** via `/api/ia/ler-ficha` (Gemini), extrai automaticamente todas as glebas/áreas, produtos, doses, unidades (`L`, `kg`, `mL`, `g`) e **cobertura (%)** — basta informar taxa (L/ha) e tanque do pulverizador (salvos como padrão no aparelho).
* Suporte a **múltiplos produtos por aplicação** (ex.: fungicida + inseticida + adjuvante), salvos de forma estruturada em `pulverizacao_produtos` com baixa atômica individual no estoque.
* Calculadora acessível em 1 clique no Calendário e no mesmo **Sheet** de agendamento, exibindo **água total**, **número de abastecimentos**, **dosagem por tanque cheio** e **receita da saideira** para toda a mistura, com exportação em **PDF**.

### 📦 3. Controle & Baixa Atômica de Estoque (`/estoque`)
* **Cadastro por foto (rótulo ou nota fiscal):** o botão **Ler rótulo / NF** comprime a foto no navegador e envia para `/api/ia/ler-produto` (Gemini Vision), preenchendo nome, categoria, saldo, unidade e estoque mínimo automaticamente.
* **Baixa atômica no PostgreSQL:** ao agendar uma pulverização com insumo cadastrado, o saldo é deduzido via RPC `deduzir_estoque_produto` com bloqueio de linha (`FOR UPDATE`), evitando condições de corrida.
* Alertas visuais de reposição (*Em Estoque*, *Estoque Baixo* e *Esgotado*) e edição em painel lateral (**Sheet**).

### 🌦️ 4. Clima em Tempo Real & Janela de Pulverização
* Geolocalização automática via GPS (`navigator.geolocation`) com busca manual de cidade **inline**, via proxy seguro `/api/clima/previsao` (chave OpenWeatherMap mantida somente no servidor + cache local).
* **Motor agronômico instantâneo (Embrapa/ANDEF):** classifica vento, umidade, temperatura e chuva em um índice `0–100` e aponta a melhor janela nos próximos dias.
* **Recomendação técnica (Gemini):** via `/api/clima/analise`, gera orientação prática considerando o defensivo informado e a previsão dos próximos dias.

### 📊 5. Relatórios Gerenciais & Resumo Operacional (`/relatorios`)
* Atalhos rápidos de período (*7 dias*, *30 dias*, *Este mês*, *Este ano*) e seletores de data.
* KPIs operacionais em `tabular-nums`, gráfico comparativo por cultura (Recharts com lazy-loading) e ranking de conclusão.
* **Resumo operacional (Gemini):** via `/api/ia/relatorio`, cruza operações pendentes do período com insumos em alerta de estoque — quando gerado, é incluído automaticamente no **PDF** exportado.

### ☀️ 6. Visual "Caderno de Campo", Modo Campo & PWA Offline
* Interface fosca inspirada em caderno técnico agrícola (**Plus Jakarta Sans** + **JetBrains Mono** para dados e medidas).
* **Modo Campo:** alternador de 1 toque no cabeçalho (persistido no `localStorage`) que ativa alto contraste para leitura sob sol direto, bordas de `2px` e alvos de toque mínimos de `44px`.
* **PWA instalável & uso offline no talhão:** Service Worker + cache local isolado por usuário (agenda, culturas, estoque e áreas) + fila offline para concluir pulverizações sem sinal e sincronizar automaticamente quando o 4G voltar.

### 🛡️ 7. Segurança, Áreas, Culturas e LGPD
* Gestão de talhões/áreas (`/areas`), vínculo anual área × cultura, cadastro de culturas (`/culturas`) e histórico filtrável (`/historico`).
* Isolamento de dados por usuário com **Row Level Security (RLS)** otimizado no PostgreSQL (`(select auth.uid())`) e chaves de IA mantidas exclusivamente no servidor.
* Banner de cookies e modal de Termos de Uso e Privacidade em conformidade com a **LGPD (Lei nº 13.709/2018)**.

---

## 🛠️ Arquitetura & Tecnologias

* **Frontend:** React 18, Vite 5, TypeScript 5.8, TailwindCSS 3.4, Shadcn/ui (Radix UI), Lucide React, Recharts, jsPDF.
* **Serverless API (Vercel Functions):** endpoints em `api/` autenticados via JWT do Supabase Auth:
  * `GET /api/clima/previsao` — proxy seguro da OpenWeatherMap (clima atual + previsão diária)
  * `POST /api/clima/analise` — recomendação agronômica climática
  * `POST /api/ia/agendar` — extração estruturada de comando por voz/texto
  * `POST /api/ia/ler-produto` — leitura de rótulo/nota fiscal via visão computacional
  * `POST /api/ia/ler-ficha` — leitura de Ficha de Campo / receituário agronômico (PDF ou foto)
  * `POST /api/ia/relatorio` — diagnóstico executivo do período × estoque
* **Banco de Dados & Auth:** Supabase (PostgreSQL 17, Auth, RLS otimizado, índices de FK, tabela `pulverizacao_produtos` para mistura de tanque e RPC `deduzir_estoque_produto`).
* **Testes & Qualidade:** Vitest, React Testing Library, ESLint e verificação visual Hallmark (`sloplint`).

---

## 🔐 Variáveis de Ambiente

### Frontend (`.env` / Vercel)
```env
VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<sua-anon-key>
# Opcional: URL de backend externo (sem ela, CRUD usa Supabase RLS + RPC e clima/IA usam Vercel Functions /api/*)
VITE_API_URL=
```

### Servidor / Vercel Functions (somente backend — nunca prefixar com `VITE_`)
```env
GEMINI_API_KEY=<sua-chave-google-ai-studio>
OPENWEATHER_API_KEY=<sua-chave-openweathermap>
# Opcional (padrão: gemini-2.5-flash)
GEMINI_MODEL=gemini-2.5-flash
```

---

## 💻 Execução Local

```bash
# 1. Clonar o repositório
git clone https://github.com/zakkw92/pulve-guard.git
cd pulve-guard

# 2. Instalar dependências
npm install

# 3. Configurar o arquivo .env com as variáveis acima

# 4. Rodar em desenvolvimento
npm run dev
```

---

## 🧪 Testes Automatizados

O projeto possui **11 suítes (40 testes unitários)** cobrindo cálculo de calda, mistura de tanque com cobertura parcial, motor de janela climática, validações, notificações, relatórios, Modo Campo, cache/fila offline e endpoints serverless (clima + IA):

```bash
npm run test
```

---

## 🌐 Produção

👉 **[https://pulve-guard.vercel.app](https://pulve-guard.vercel.app)**

---

## 📜 Licença

Desenvolvido por **Pulve Guard** — Todos os direitos reservados.
