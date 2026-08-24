# 📖 Changelog — Pulve Guard

Todas as mudanças notáveis neste projeto são documentadas neste arquivo.

---

## [v1.2.0] - 2026-08-24

### 📦 Controle de Estoque & Baixa Automática
- **Nova Tela de Estoque (`/estoque`)**: Módulo para cadastro, edição e exclusão de insumos e defensivos agrícolas (Fungicidas, Herbicidas, Inseticidas, Adjuvantes, Fertilizantes).
- **Indicadores de Estoque Mínimo**: Alertas automáticos com badges de status (🟢 *Em Estoque*, 🟡 *Estoque Baixo*, 🔴 *Esgotado*).
- **Baixa Automática no Agendamento**: Ao agendar uma pulverização (`NovaIrrigacaoDialog`), o produto é selecionado do estoque com exibição do saldo em tempo real e o saldo é abatido automaticamente após a confirmação.

### 📄 Relatórios e PDFs Executivos
- **Módulo `pdfGenerator.ts`**: Gerador de relatórios PDF com cabeçalho oficial **PULVE GUARD** (`#1B4D3E`), data/hora de emissão e tabelas executivas.
- **PDF da Calculadora de Calda**: Exportação completa de parâmetros do talhão, receita de dosagem de produtos e plano de abastecimento de tanques (cheios e saideira).
- **PDF de Relatórios Gerenciais**: Botão "Baixar PDF" na tela de relatórios para exportar indicadores de desempenho (KPIs), estatísticas por cultura e histórico de operações do período.

### 🛰️ Clima & Geolocalização por GPS
- **Web Geolocation API**: O hook `useWeather` agora captura automaticamente a latitude e longitude do navegador para exibir a previsão do tempo do local exato do usuário.
- **Interface do Clima**: Adicionado badge "GPS Ativo", botão para recarregar GPS e formulário para busca/alteração manual de cidade.
- **Alto Contraste**: Botão e conteúdo do modal de clima estilizados em fonte branca de alto contraste (`text-white`) sobre fundo escuro.

### 🎨 Identidade Visual
- **Logomarca Oficial**: Atualizada a logo do aplicativo (`public/Logo.png`) e o favicon (`public/favicon.png`) para a arte oficial (escudo verde com drone e broto de planta).
- **Cabeçalho Superior**: Substituído o ícone genérico pela logomarca oficial em container branco com cantos arredondados e sombra.

### 🐛 Correções de Bugs & Infraestrutura
- **Backend API**: Corrigida a rota `PATCH /api/pulverizacoes/:id/toggle` no `agro-pulveriza-api` para salvar corretamente o booleano do status.
- **Express Middleware**: Adicionado tratamento global de erros (HTTP 500) na API Node.js.
- **HTML Clean**: Removidos comentários JSX vazados do `index.html` que apareciam na tela.
- **Testes Automatizados**: Criada suíte de testes com Vitest (`CalculadoraCalda.test.ts`) para validar a matemática do cálculo de calda (4/4 testes passando).

---

## [v1.0.0] - 2026-04-14
### 🚀 Primeira versão estável
- Estrutura inicial do projeto com React, Vite e TailwindCSS
- Integração com Supabase
- Deploy contínuo no Vercel
