# 📘 Documentação do Projeto — Pulve Guard

Este repositório contém a aplicação web do **Pulve Guard**, uma plataforma de gestão agrícola inteligente voltada para o monitoramento, agendamento, cálculo de calda, controle de estoque e relatórios de pulverização.

---

## 🚀 Tecnologias Utilizadas

* **Frontend**: React 18, Vite, TypeScript, TailwindCSS, Shadcn/ui, Radix UI, Lucide Icons, Recharts, jsPDF, Vitest.
* **Backend API**: Node.js, Express 5, TypeScript, Supabase JS Client.
* **Banco de Dados & Autenticação**: Supabase (PostgreSQL com Row Level Security).
* **Deploy**: Vercel.

---

## 🛠️ Principais Módulos & Funcionalidades

### 1. Calendário e Agendamento de Pulverizações (`/`)
- Visualização de operações por data no calendário.
- Agendamento de pulverizações informando cultura, horário, produto, dosagem, volume de calda e observações.
- Marcação de conclusão/pendência e lembretes com Web Notifications API.

### 2. Controle e Baixa Automática de Estoque (`/estoque`)
- Cadastro e gestão de insumos agrícolas por categoria (Herbicidas, Fungicidas, Inseticidas, Adjuvantes, Fertilizantes).
- Definição de **Estoque Mínimo** com alerta visual de reposição (🟢 *Em Estoque*, 🟡 *Estoque Baixo*, 🔴 *Esgotado*).
- **Baixa Automática**: Ao agendar uma pulverização, o saldo disponível é exibido em tempo real e o produto utilizado é abatido automaticamente do estoque.

### 3. Calculadora de Calda e Abastecimento de Tanque
- Cálculo automático do volume de água necessário para cobrir o talhão.
- Distribuição de dosagens por hectare, dosagem por tanque cheio e cálculo da "saideira" (tanque fracionado).
- Exportação de recomendação técnica em **PDF Profissional**.

### 4. Clima em Tempo Real com Geolocalização GPS
- Detecção automática de latitude e longitude via Web Geolocation API (`navigator.geolocation`).
- Previsão do tempo e condições ideais de aplicação via OpenWeatherMap API.
- Opção de busca e troca manual de cidade.

### 5. Relatórios e Exportação de Operações (`/relatorios`)
- Filtros por intervalo de datas.
- Indicadores KPIs (Total, Concluídas, Pendentes, Taxa de Conclusão %).
- Gráficos por cultura com Recharts.
- Botão **"Baixar PDF"** para exportar relatórios gerenciais consolidados.

---

## 🧪 Testes Automatizados

O projeto utiliza **Vitest** para garantia da qualidade e testes unitários das regras matemáticas:

```bash
npm run test
```

---

## 📜 Licença
Desenvolvido por **Pulve Guard** — Todos os direitos reservados.
