# 🚀 Walkthrough: Blindagem do Frontend e Implementação da API AWS

Implementamos com sucesso a separação arquitetural da camada de negócios:
1. **Remoção das credenciais administrativas do frontend** (`pulve-guard`).
2. **Implementação e enriquecimento da API Backend** (`agro-pulveriza-api`) com suporte nativo a **AWS Lambda + API Gateway**.
3. **Criação do cliente de integração HTTP** no frontend com injeção automática de `Bearer <JWT>`.

---

## 🔒 1. Segurança & Limpeza no Frontend (`pulve-guard`)

- [x] **Exclusão de arquivos inseguros:** `src/utils/supabase/server.ts` foi removido permanentemente, eliminando a exposição de `VITE_SUPABASE_SERVICE_ROLE_KEY` no bundle do navegador.
- [x] **Tipagem de ambiente atualizada:** `src/vite-env.d.ts` e `vite-env.d.ts` foram atualizados para incluir `VITE_API_URL`.
- [x] **Cliente de API com autenticação:** Criado [`src/services/api.ts`](file:///C:/Users/Guilherme/OneDrive/Desktop/pulve-guard/src/services/api.ts) que intercepta requisições e anexa o token de sessão retornado pelo `supabase.auth.getSession()`.
- [x] **Refatoração de `src/lib/db.ts`:** Todas as funções de persistência e consulta (`getProdutos`, `addProdutoEstoque`, `deduzirEstoqueProduto`, `getCulturas`, `getPulverizacoes`, `getAreas`, etc.) agora consomem a API REST com tratamento de erros robusto.

---

## ⚡ 2. API Backend & Suporte AWS Serverless (`agro-pulveriza-api`)

- [x] **Rotas de Produtos e Estoque:** Criado `src/routes/produtos.routes.ts` com validações de dados e rota atômica de dedução de saldo (`POST /api/produtos/deduzir`).
- [x] **Rotas de Áreas e Talhões:** Criado `src/routes/areas.routes.ts` e atualizado `src/routes/area-culturas.routes.ts`.
- [x] **Handler AWS Lambda:** Criado `src/lambda.ts` utilizando `@codegenie/serverless-express` para execução sem servidor no **AWS Lambda**.
- [x] **Infraestrutura como Código (IaC):**
  - `template.yaml` para deploy automatizado via **AWS SAM**.
  - `serverless.yml` para deploy via **Serverless Framework**.

---

## 🧪 3. Verificação & Testes

### Testes Automatizados no Frontend
```bash
cd pulve-guard
npm test
```
* **Resultado:** 4 testes unitários executados com **100% de aprovação** (`CalculadoraCalda.test.ts` e `example.test.ts`).

### Compilação de Produção
```bash
# Backend
cd agro-pulveriza-api
npm run build
# Resultado: Compilação TypeScript com 0 erros (dist/ gerado).

# Frontend
cd pulve-guard
npm run build
# Resultado: Build Vite concluído com 0 erros.
```

---

## 💻 4. Como Executar e Testar Localmente

### Passo 1: Iniciar o Backend
```bash
cd C:\Users\Guilherme\OneDrive\Desktop\agro-pulveriza-api
npm run dev
# A API iniciará em http://localhost:3000
```

### Passo 2: Iniciar o Frontend
```bash
cd C:\Users\Guilherme\OneDrive\Desktop\pulve-guard
npm run dev
# O Vite iniciará em http://localhost:5173
```

---

## ☁️ 5. Como Fazer o Deploy na AWS

Quando estiver pronto para publicar a API na AWS, utilize uma das duas opções abaixo:

### Opção A: Via AWS SAM
```bash
cd agro-pulveriza-api
sam build
sam deploy --guided
```

### Opção B: Via Serverless Framework
```bash
cd agro-pulveriza-api
npx serverless deploy
```

Após o deploy, defina a variável `VITE_API_URL` no seu `.env` do frontend com a URL gerada pelo API Gateway:
```env
VITE_API_URL=https://<api-id>.execute-api.us-east-1.amazonaws.com/api
```
