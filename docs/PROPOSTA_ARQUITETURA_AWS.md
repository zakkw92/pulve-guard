# 🌿 Pulve Guard — Proposta de Evolução Arquitetural
## Migração da Camada de Negócios para AWS (API Gateway + Lambda + Supabase)

**Data de Elaboração:** 15 de Setembro de 2026  
**Documento para:** Alinhamento Técnico e Societário  
**Autores:** Especialistas em Engenharia de Software, Cloud (AWS) e Segurança  

---

## Executive Summary (Resumo Executivo para Sócios)

Atualmente, o **Pulve Guard** opera em um modelo no qual o aplicativo web (Frontend) se comunica diretamente com o banco de dados Supabase. Embora essa arquitetura tenha sido ideal para o lançamento rápido do MVP, a evolução para uma plataforma comercial robusta exige maior controle, segurança e proteção da propriedade intelectual.

Esta proposta técnica detalha a migração da lógica de negócio para uma arquitetura **Serverless na AWS** (**AWS API Gateway + AWS Lambda**), mantendo o **Supabase** exclusivamente como banco de dados relacional (PostgreSQL) e provedor de autenticação (Supabase Auth).

### 🎯 Principais Benefícios da Mudança
1. **Proteção da Propriedade Intelectual (IP):** Os algoritmos de cálculo de calda, regras de dedução de estoque e inteligência operacional saem do navegador do cliente e passam a rodar em servidores fechados e seguros na nuvem.
2. **Segurança Reforçada (Zero Trust & Defense in Depth):** Fim da dependência exclusiva de políticas do cliente, com validação de tokens na borda da AWS e barramento de abusos antes de atingir o banco.
3. **Custo Incremental Quase Nulo:** O acréscimo estimado na infraestrutura AWS é de **menos de \$2,00/mês** para 1 milhão de requisições, aproveitando a gratuidade do AWS Free Tier e a alta eficiência do modelo Serverless sob demanda.
4. **Escalabilidade & Prontidão para o Futuro:** Criação de uma base pronta para integrações corporativas, relatórios assíncronos pesados, mensageria (WhatsApp/SMS) e aplicativos mobile futuros.

---

## 1. 🏗️ Arquitetura Proposta

### 1.1 Diagrama de Fluxo em Camadas

```text
+-----------------------------------------------------------------------------------+
| 1. CAMADA DE CLIENTE (Frontend SPA)                                               |
|    React 18 + Vite + TypeScript (Hospedado na Vercel ou CloudFront + S3)           |
|    - Login via Supabase Auth -> Recebe Access Token (JWT)                         |
|    - Todas as chamadas de dados passam a enviar: `Authorization: Bearer <JWT>`   |
+----------------------------------------+------------------------------------------+
                                         |
                                         | HTTPS (JSON)
                                         v
+-----------------------------------------------------------------------------------+
| 2. CAMADA DE ENTRADA & BORDA (AWS API Gateway - HTTP API v2)                      |
|    - CORS Preflight automático para domínios autorizados                          |
|    - Rate Limiting e Throttling centralizado contra ataques de negação            |
|    - JWT Authorizer Nativo: valida assinatura e expiração via JWKS do Supabase    |
|      (Rejeita chamadas inválidas com 401 na borda sem cobrar execução de Lambda)  |
+----------------------------------------+------------------------------------------+
                                         | Invocação síncrona com Claims do Token
                                         v
+-----------------------------------------------------------------------------------+
| 3. CAMADA DE COMPUTAÇÃO & NEGÓCIO (AWS Lambda - Node.js 20 / ARM64 Graviton)     |
|    Funções agrupadas por domínio de negócio:                                      |
|    ├── /produtos         -> CRUD de defensivos e baixa atômica de estoque         |
|    ├── /pulverizacoes    -> Agendamentos, filtros por data e status de conclusão  |
|    ├── /culturas         -> Gestão de culturas agrícolas                          |
|    └── /areas            -> Gestão de talhões e vínculos sazonais                 |
|                                                                                   |
|    Responsabilidades do Lambda:                                                   |
|    - Extrair `user_id` de forma inviolável do token (`claims.sub`)                |
|    - Validações estritas de negócio (reaproveitando regras do `validations.ts`)    |
|    - Log estruturado no AWS CloudWatch Logs                                       |
+----------------------------------------+------------------------------------------+
                                         | HTTPS / PostgREST (Porta 443)
                                         v
+-----------------------------------------------------------------------------------+
| 4. CAMADA DE BANCO DE DADOS & IDENTIDADE (Supabase Managed Platform)              |
|    - Supabase Auth: Emissor de Tokens JWT e chaves públicas JWKS                  |
|    - Supabase Client (PostgREST): Executa consultas em HTTPS sem risco de esgotar|
|      pools de conexões de banco                                                   |
|    - PostgreSQL: RLS (Row Level Security) nativo garantindo isolamento por tenant|
+-----------------------------------------------------------------------------------+
```

---

### 1.2 Decisões Técnicas Fundamentais

| Ponto de Decisão | Opção Escolhida | Justificativa Técnica |
| :--- | :--- | :--- |
| **Conexão Lambda ↔ Supabase** | **Supabase JS Client (PostgREST)** via HTTPS | Evita esgotamento de conexões TCP no Postgres durante picos de concorrência e dispensa a configuração de VPCs complexas na AWS. |
| **Validação de Autenticação** | **HTTP API JWT Authorizer Nativo** | Valida os tokens do Supabase na borda da AWS. Requisições não autenticadas são bloqueadas instantaneamente com custo zero de Lambda. |
| **Granularidade das Funções** | **1 Lambda por Domínio de Negócio** (4 funções) | Equilibra facilidade de manutenção, tempo rápido de deploy e minimização de *cold starts*. |
| **Arquitetura de CPU** | **ARM64 (AWS Graviton)** | 20% mais econômica e ~15% mais rápida na inicialização e execução do Node.js. |

---

## 2. 📁 Estrutura de Código e Monorepo

Para reaproveitar todos os tipos TypeScript (`src/types/`) e regras de validação (`src/lib/validations.ts`) sem duplicar código, propõe-se a organização em **Monorepo**:

```plaintext
pulve-guard/
├── apps/
│   ├── web/                          # Frontend SPA atual (React + Vite)
│   │   ├── src/services/api/         # Novos clientes HTTP (substituem db.ts)
│   │   └── package.json
│   │
│   └── api/                          # Backend Serverless (AWS Lambda)
│       ├── src/
│       │   ├── handlers/             # 1 Handler por Domínio
│       │   │   ├── produtos.ts       # Operações de produtos e estoque
│       │   │   ├── pulverizacoes.ts  # Operações de pulverizações
│       │   │   ├── culturas.ts       # Operações de culturas
│       │   │   └── areas.ts          # Operações de áreas
│       │   ├── middleware/           # Tratamento de erros e extração de contexto
│       │   └── lib/supabase.ts       # Instanciação do client com contexto de usuário
│       └── package.json
│
├── packages/
│   └── core/                         # Pacote Compartilhado (Tipos + Validações)
│       ├── src/
│       │   ├── types/                # Definições TypeScript
│       │   ├── validations/          # Regras de validação (validations.ts)
│       │   └── index.ts
│       └── package.json
│
├── infra/                            # Infraestrutura como Código (AWS CDK)
│   ├── lib/pulve-guard-stack.ts      # Definição de API Gateway, Lambdas e Permissões
│   └── bin/infra.ts
└── package.json                      # Configuração raiz (NPM Workspaces)
```

---

## 3. 🔐 Segurança & Governança de Dados

### 3.1 Defesa em Profundidade (Row Level Security Preservado)
> [!IMPORTANT]
> A `Service Role Key` do Supabase ignora as políticas de RLS. Por isso, a arquitetura adotará **dois níveis de proteção**:

1. **Repasse de Token (Padrão para 95% das operações):**  
   O Lambda inicializa o cliente Supabase repassando o próprio JWT do usuário. Com isso, o banco de dados PostgreSQL continua aplicando rigorosamente o `auth.uid() = user_id` através do RLS.
2. **Isolamento Explícito de Tenant em Operações Especiais:**  
   Em rotinas que exigem privilégios elevados (como baixa atômica de estoque em lotes), o Lambda extrai o `user_id` verificado pelo API Gateway e o injeta obrigatoriamente em todas as cláusulas SQL (`.eq("user_id", userId)`).

### 3.2 Armazenamento de Segredos
* **Variáveis Públicas (URL e Anon Key):** Variáveis de ambiente padrão do Lambda.
* **Segredos Sensíveis (Service Role Key):** Armazenados no **AWS Systems Manager (SSM) Parameter Store** com criptografia **KMS (SecureString)**, garantindo custo zero e máxima segurança.

---

## 4. 💰 Comparativo de Custos e Performance

### 4.1 Estimativa Financeira (Base: 1 Milhão de Requisições/mês)

| Componente | Custo Atual | Custo na Nova Arquitetura |
| :--- | :---: | :---: |
| **AWS API Gateway (HTTP API v2)** | \$0.00 | ~\$1.00 / mês |
| **AWS Lambda (ARM64, 512MB, 100ms médios)** | \$0.00 | ~\$0.83 / mês *(Grátis no 1º ano via Free Tier)* |
| **AWS SSM Parameter Store & KMS** | \$0.00 | \$0.00 *(Camada gratuita padrão)* |
| **Supabase (Plano Pro)** | \$25.00 / mês | \$25.00 / mês |
| **Total Mensal Estimado** | **~\$25.00 / mês** | **~\$26.83 / mês** |

> **Conclusão de Custo:** O acréscimo de custo de infraestrutura é insignificante (< \$2,00 mensais), enquanto os ganhos em segurança, robustez e auditoria são expressivos.

### 4.2 Mitigação de Cold Start e Latência
* Utilização de **Node.js 20 com ESM nativo** e bundling enxuto via **esbuild** (tamanho total do pacote < 5MB).
* Inicialização de conexões HTTP com **Keep-Alive ativo**, mantendo a latência das operações quentes em **menos de 35ms** adicionais.

---

## 5. 🗺️ Plano de Ação e Migração Incremental (Strangler Fig)

A migração será realizada sem interrupção de serviço, utilizando chaveamento por variáveis de ambiente no Frontend:

```text
[ FASE 1: Fundação ]
  ├── Configuração do Monorepo (NPM Workspaces)
  ├── Extração do pacote `@pulve-guard/core` (tipos e validações)
  └── Implementação da esteira de IaC (AWS CDK em TypeScript)

[ FASE 2: Módulo Piloto ]
  ├── Migração do módulo "Culturas" (baixo risco, isolado)
  ├── Homologação da integração API Gateway + JWT Authorizer
  └── Ativação gradual no frontend via Feature Flag

[ FASE 3: Áreas e Produtos ]
  ├── Migração do módulo "Áreas" e relações "Área-Cultura"
  ├── Migração do módulo "Produtos / Estoque"
  └── Criação da função atômica no PostgreSQL para dedução de estoque

[ FASE 4: Pulverizações & Conclusão ]
  ├── Migração do módulo de "Pulverizações"
  ├── Testes de carga e testes ponta a ponta (E2E)
  └── Remoção definitiva do código legado de acesso direto (`db.ts`)
```

---

## ⏱️ Estimativa de Esforço e Prazos

| Etapa | Escopo Técnico | Esforço | Prazo Estimado |
| :--- | :--- | :---: | :---: |
| **1. Setup Monorepo & Core** | Estruturação de workspaces, compartilhamento de tipos e regras de validação | **Baixo** | 1 a 2 dias |
| **2. Infraestrutura IaC (CDK)** | Criação da stack AWS (API Gateway, Authorizer JWT, Lambdas, Roles) | **Médio** | 2 a 3 dias |
| **3. Módulos Culturas & Áreas** | Implementação das funções Lambda e integração com o frontend | **Baixo** | 2 dias |
| **4. Módulo Produtos & Estoque** | Handlers de estoque, RPC atômica de dedução e testes unitários | **Médio** | 3 a 4 dias |
| **5. Módulo Pulverizações** | Handlers de agendamento, filtros e status de conclusão | **Médio** | 3 a 4 dias |
| **6. Homologação & Cutover** | Testes integrados, auditoria de segurança e corte final | **Baixo** | 2 dias |
| **TOTAL** | **Migração completa com zero downtime** | — | **~2 a 3 semanas** |

---

## ⚖️ Recomendação Final

A migração é **tecnicamente sólida, de baixo risco e altamente recomendada** para a fase atual do Pulve Guard. Ela profissionaliza a arquitetura, blinda as regras de negócio e viabiliza a evolução comercial do produto sem inflacionar a folha de custos de infraestrutura.
