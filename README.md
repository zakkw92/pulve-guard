# 🌿 Pulve Guard — Smart Agricultural Spraying & Inventory Platform

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://pulve-guard.vercel.app)

### English Overview

**Pulve Guard** is a full-stack web application for agricultural spraying operations: scheduling field applications, calculating spray-tank mixtures (including partial/remainder tanks), tracking agrochemical inventory with automatic stock deduction, checking real-time GPS weather conditions, and exporting management PDF reports.

- **Stack:** React 18, TypeScript, Vite, TailwindCSS, Radix/shadcn UI, TanStack React Query, Recharts, jsPDF, Supabase (PostgreSQL + RLS), and Vitest.
- **Quick Start:** Copy `.env.example` to `.env`, run `npm install`, then `npm run dev` (or `npm test` for unit tests).
- **Active Roadmap:** Transactional/idempotent stock deduction & audit logs, weather-window safety rules (wind/rain thresholds), and expanded Vitest coverage across business logic.

---

### Visão Geral (PT-BR)

**Pulve Guard** é uma plataforma web completa para gestão agrícola inteligente, agendamento de pulverizações, cálculo de calda, controle e baixa automática de estoque de insumos, monitoramento climático via GPS e emissão de relatórios gerenciais em PDF.

---

## ✨ Principais Funcionalidades

### 📅 1. Agendamento & Calendário de Pulverizações (`/`)
* Registro detalhado de operações por cultura, data, horário, tipo de produto, dosagem (L/ha ou g/ha) e volume de calda.
* Status em tempo real (*Pendente* vs. *Concluída*) com cálculo de progresso diário.
* Notificações nativas do navegador via Web Notifications API para lembretes prévios de aplicação.

### 📦 2. Controle & Baixa Automática de Estoque (`/estoque`)
* Cadastro completo de insumos e defensivos por categoria (*Fungicidas, Herbicidas, Inseticidas, Acaricidas, Adjuvantes, Fertilizantes*).
* Monitoramento de **Estoque Mínimo** com alertas visuais automáticos:
  - 🟢 *Em Estoque* (saldo normal)
  - 🟡 *Estoque Baixo* (atingiu o limite de alerta)
  - 🔴 *Esgotado* (saldo zerado)
* **Baixa Automática**: Ao agendar uma pulverização, o sistema lê o saldo do produto no estoque em tempo real e deduz automaticamente o volume consumido após a confirmação.

### 🧪 3. Calculadora de Calda & Abastecimento de Tanques
* Cálculo preciso do volume total de calda e de água necessários para cobrir o talhão.
* Receita com dosagem por hectare, dosagem por tanque cheio e cálculo da "saideira" (tanque fracionado).
* Exportação da recomendação técnica diretamente em **PDF Profissional**.

### 🛰️ 4. Clima em Tempo Real com Geolocalização GPS
* Captura automática da latitude e longitude do navegador via Web Geolocation API (`navigator.geolocation`).
* Exibição de temperatura, velocidade do vento, umidade e probabilidade de chuva em tempo real via OpenWeatherMap API.
* Fallback inteligente com busca manual por nome da cidade e recarga de coordenadas GPS.

### 📄 5. Relatórios Gerenciais & Exportação em PDF (`/relatorios`)
* Filtros flexíveis por intervalo de datas.
* Quadro de KPIs operacionais (Total de Aplicações, Taxa de Conclusão %, Pendentes).
* Gráficos por cultura com Recharts.
* Botão **"Baixar PDF"** para exportar relatórios executivos com cabeçalho oficial **PULVE GUARD** (`#1B4D3E`), data/hora de emissão e tabelas detalhadas.

### 🛡️ 6. Transparência & Conformidade com a LGPD
* **Banner de Cookies & Privacidade** no rodapé para esclarecer o uso exclusivo de dados de GPS para a previsão meteorológica agrícola.
* **Modal de Termos de Uso & Política de Privacidade** em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).

---

## 🛠️ Arquitetura & Tecnologias

* **Frontend**: React 18, Vite, TypeScript, TailwindCSS, Shadcn/ui (Radix UI), Lucide Icons, Recharts, jsPDF, Vitest.
* **Backend API**: Node.js, Express 5, TypeScript, Supabase JS Client.
* **Banco de Dados**: Supabase (PostgreSQL com Row Level Security).
* **Desempenho & Otimização**: Imagens comprimidas em alta eficiência (-95% de tamanho), suporte a LCP acelerado, meta tags SEO completas e roteamento SPA via `vercel.json`.

---

## 💻 Instalação & Execução Local

```bash
# 1. Clonar o repositório
git clone https://github.com/zakkw92/pulve-guard.git

# 2. Entrar na pasta do projeto
cd pulve-guard

# 3. Instalar as dependências
npm install

# 4. Iniciar o servidor de desenvolvimento
npm run dev
```

---

## 🧪 Testes Automatizados

O projeto utiliza **Vitest** para garantia da qualidade e testes unitários das regras matemáticas de cálculo de calda:

```bash
# Executar a suíte de testes unitários
npm run test
```

---

## 🌐 Deploy em Produção

A aplicação está publicada e atualizada no Vercel:  
👉 **[https://pulve-guard.vercel.app](https://pulve-guard.vercel.app)**

---

## 📜 Licença

Desenvolvido por **Pulve Guard** — Todos os direitos reservados.
