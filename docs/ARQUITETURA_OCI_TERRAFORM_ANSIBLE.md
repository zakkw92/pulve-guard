# 🌿 Pulve Guard — Arquitetura Visual Completa (OCI + Terraform + Ansible + PostgreSQL)

Este documento consolida toda a arquitetura de transição do **Pulve Guard** (saindo da Vercel e do Supabase) para uma infraestrutura **100% independente na Oracle Cloud (OCI Always Free)**, provisionada via **Terraform + HCP Terraform** e configurada com **Ansible**.

---

## 1. ☁️ Topologia de Rede, Segurança e Instâncias na OCI

Divisão estratégica dos **4 OCPUs ARM Ampere A1 e 24 GB de RAM gratuitos** em duas máquinas virtuais isoladas por sub-rede e listas de segurança (*Security Lists*):

```mermaid
flowchart TB
    subgraph ClientLayer["📱 Camada de Acesso (Campo / Escritório)"]
        User["Produtor / Agrônomo / Operador\n(Browser Desktop & Mobile PWA)"]
    end

    subgraph ExternalAPIs["🌦️ Serviços Externos"]
        OWM["OpenWeatherMap API\n(Chave protegida no Backend)"]
    end

    subgraph OCIRegion["☁️ Oracle Cloud Infrastructure — Região sa-saopaulo-1 (Vinhedo)"]
        Budget["💰 OCI Budget Alert\nAlerta automático em R$ 1,00"]
        ObjStore["📦 OCI Object Storage (Always Free 20 GB)\nBucket: pulveguard-db-backups"]

        subgraph VCN["🌐 VCN pulve-vcn (10.0.0.0/16)"]
            IGW["🚪 Internet Gateway"]

            subgraph PubSubnet["🟢 Subnet Pública de Aplicação (10.0.1.0/24)"]
                SecApp["🛡️ Security List App\nIngress: 80, 443 (0.0.0.0/0)\nIngress: 22 (IP Admin / Runner CI)"]
                
                subgraph VM1["🖥️ VM 1: pulve-app-server (VM.Standard.A1.Flex — 2 OCPU / 12 GB RAM / 50 GB Boot)"]
                    Nginx["⚡ Container Nginx (Portas 80/443)\n• Terminação SSL (Let's Encrypt)\n• Servindo SPA React/Vite (/dist)\n• Reverse Proxy (/api/*)"]
                    NodeAPI["🚀 Container agro-pulveriza-api (127.0.0.1:3000)\n• Node.js + Express + TypeScript\n• Autenticação JWT (bcrypt)\n• Cálculos de Calda e Validações"]
                end
            end

            subgraph PrivSubnet["🔒 Subnet Isolada de Banco de Dados (10.0.2.0/24)"]
                SecDB["🛡️ Security List DB\nIngress: 5432 SOMENTE de 10.0.1.0/24\nIngress: 22 SOMENTE Bastion / Ansible"]

                subgraph VM2["🗄️ VM 2: pulve-db-server (VM.Standard.A1.Flex — 2 OCPU / 12 GB RAM / 100 GB Block)"]
                    Postgres["🐘 PostgreSQL 16 (Porta 5432)\n• Schema público completo\n• Pool de conexões otimizado p/ 12 GB RAM"]
                    BackupCron["⏰ Cronjob Diário (03:00 AM)\n• pg_dump + compressão gzip + criptografia"]
                end
            end
        end
    end

    User -->|"HTTPS (443)"| IGW
    IGW --> SecApp
    SecApp --> Nginx
    Nginx -->|"/api/* (Loopback)"| NodeAPI
    NodeAPI -->|"HTTPS Server-to-Server"| OWM
    NodeAPI -->|"TCP 5432 (Rede Interna VCN)"| SecDB
    SecDB --> Postgres
    Postgres --> BackupCron
    BackupCron -->|"Upload HTTPS"| ObjStore
```

---

## 2. 🗄️ Diagrama Entidade-Relacionamento (Schema PostgreSQL Puro)

Ao sair do Supabase, substituímos a dependência de `auth.users` por uma tabela própria `public.users` e adicionamos a tabela `public.produtos` (com vínculo opcional `produto_id` e `area_id` em `pulverizacoes` para permitir cálculo e estorno exato de estoque):

```mermaid
erDiagram
    USERS ||--o{ CULTURAS : "possui"
    USERS ||--o{ AREAS : "possui"
    USERS ||--o{ PRODUTOS : "controla_estoque"
    USERS ||--o{ PULVERIZACOES : "agenda"
    AREAS ||--o{ AREA_CULTURAS : "vincula_safra"
    CULTURAS ||--o{ AREA_CULTURAS : "plantada_em"
    CULTURAS ||--o{ PULVERIZACOES : "recebe"
    AREAS ||--o{ PULVERIZACOES : "aplicada_em (opcional)"
    PRODUTOS ||--o{ PULVERIZACOES : "consome_insumo (opcional)"

    USERS {
        uuid id PK "DEFAULT gen_random_uuid()"
        text email UK "NOT NULL UNIQUE"
        text nome "NOT NULL"
        text password_hash "NOT NULL (bcrypt)"
        timestamptz created_at "DEFAULT now()"
        timestamptz updated_at "DEFAULT now()"
    }

    PRODUTOS {
        uuid id PK "DEFAULT gen_random_uuid()"
        uuid user_id FK "NOT NULL -> users(id)"
        text nome "NOT NULL"
        text categoria "Herbicida | Fungicida | Inseticida | Acaricida"
        numeric quantidade_atual "NOT NULL CHECK (>= 0)"
        text unidade "L | mL | kg | g"
        numeric estoque_minimo "NOT NULL DEFAULT 0"
        timestamptz created_at "DEFAULT now()"
        timestamptz updated_at "DEFAULT now()"
    }

    CULTURAS {
        uuid id PK "DEFAULT gen_random_uuid()"
        uuid user_id FK "NOT NULL -> users(id)"
        text nome "NOT NULL"
        text cor "NOT NULL DEFAULT '#1B5E20'"
        timestamptz created_at "DEFAULT now()"
        timestamptz updated_at "DEFAULT now()"
    }

    AREAS {
        uuid id PK "DEFAULT gen_random_uuid()"
        uuid user_id FK "NOT NULL -> users(id)"
        text nome "NOT NULL"
        numeric tamanho_ha "DEFAULT NULL (Área em hectares)"
        timestamptz created_at "DEFAULT now()"
        timestamptz updated_at "DEFAULT now()"
    }

    AREA_CULTURAS {
        uuid id PK "DEFAULT gen_random_uuid()"
        uuid user_id FK "NOT NULL -> users(id)"
        uuid area_id FK "NOT NULL -> areas(id)"
        uuid cultura_id FK "NOT NULL -> culturas(id)"
        int ano "NOT NULL (UNIQUE area+cultura+ano)"
        timestamptz created_at "DEFAULT now()"
    }

    PULVERIZACOES {
        uuid id PK "DEFAULT gen_random_uuid()"
        uuid user_id FK "NOT NULL -> users(id)"
        uuid cultura_id FK "NOT NULL -> culturas(id)"
        uuid area_id FK "NULLABLE -> areas(id)"
        uuid produto_id FK "NULLABLE -> produtos(id)"
        date data "NOT NULL"
        time horario "NOT NULL"
        text produto "NOT NULL"
        text dosagem "DEFAULT ''"
        numeric quantidade_deduzida "DEFAULT 0 (Para estorno seguro)"
        text volume_calda "DEFAULT ''"
        text observacao "DEFAULT ''"
        boolean concluida "DEFAULT false"
        numeric temperatura "NULLABLE"
        numeric umidade "NULLABLE"
        numeric vento "NULLABLE"
        text clima_alerta "NULLABLE"
        timestamptz created_at "DEFAULT now()"
        timestamptz updated_at "DEFAULT now()"
    }
```

---

## 3. ⚙️ Fluxo de Infraestrutura como Código (Terraform + HCP + Ansible + CI/CD)

Como o **Terraform**, o **HashiCorp Cloud (HCP)**, o **Ansible** e o **GitHub Actions / Azure DevOps** trabalham juntos do `git push` até o servidor no ar:

```mermaid
sequenceDiagram
    autonumber
    actor Dev as 👨‍💻 Dev Team
    participant Git as 📦 GitHub / Azure DevOps
    participant HCP as 🔐 HashiCorp Cloud (HCP Terraform)
    participant OCI as ☁️ Oracle Cloud (API)
    participant Ansible as 🤖 Ansible Control Node
    participant VM2 as 🗄️ VM 2 (pulve-db)
    participant VM1 as 🖥️ VM 1 (pulve-app)

    Dev->>Git: git push origin main (Alteração em infra/ ou código)
    Git->>HCP: Inicia Run remota (terraform plan & apply)
    HCP->>OCI: Provisiona VCN, Subnets, Security Lists, Budget e 2 VMs ARM
    OCI-->>HCP: Retorna IPs Públicos e Privados das VMs
    HCP-->>Git: Salva terraform.tfstate seguro e exporta inventory.ini

    Git->>Ansible: Executa ansible-playbook -i inventory.ini site.yml
    
    rect rgb(30, 60, 45)
        Note over Ansible,VM2: Fase 1: Playbook de Banco de Dados (db.yml)
        Ansible->>VM2: Hardening SSH + Firewall UFW (libera 5432 só p/ 10.0.1.0/24)
        Ansible->>VM2: Instala PostgreSQL 16 + aplica tuning de memória (12 GB)
        Ansible->>VM2: Executa migrations SQL (init.sql) e configura Cron de Backup
    end

    rect rgb(25, 50, 70)
        Note over Ansible,VM1: Fase 2: Playbook de Aplicação (app.yml)
        Ansible->>VM1: Hardening SSH + Firewall UFW (80, 443) + Instala Docker
        Ansible->>VM1: Sobe container agro-pulveriza-api conectado a 10.0.2.x:5432
        Ansible->>VM1: Compila e publica build do Frontend React no Nginx + Certbot SSL
    end

    VM1-->>Dev: Site https://pulveguard... online e 100% independente!
```

---

## 4. 🔄 Fluxo de Autenticação JWT e Transação Atômica de Pulverização

Como o aplicativo funcionará em tempo de execução sem o Supabase:

```mermaid
sequenceDiagram
    autonumber
    actor User as 📱 Usuário no Campo
    participant Nginx as ⚡ Nginx (VM 1)
    participant API as 🚀 API Node.js (VM 1)
    participant DB as 🐘 PostgreSQL (VM 2)

    Note over User,DB: 1. Autenticação Própria (Substituindo Supabase Auth)
    User->>Nginx: POST /api/auth/login { email, password }
    Nginx->>API: Proxy Pass (127.0.0.1:3000)
    API->>DB: SELECT id, password_hash FROM users WHERE email = $1
    DB-->>API: Retorna registro do usuário
    API->>API: bcrypt.compare(password, password_hash) + Assina JWT (HS256)
    API-->>User: 200 OK { token: "eyJ...", user: { id, email, nome } }

    Note over User,DB: 2. Agendamento com Dedução Atômica de Estoque
    User->>Nginx: POST /api/pulverizacoes (Header Authorization: Bearer <JWT>)
    Nginx->>API: Proxy Pass
    API->>API: Middleware valida JWT e extrai userId (req.user.id)
    API->>DB: BEGIN TRANSACTION
    API->>DB: INSERT INTO pulverizacoes (user_id, cultura_id, produto_id, quantidade_deduzida...)
    API->>DB: UPDATE produtos SET quantidade_atual = quantidade_atual - $1 WHERE id = $2 AND user_id = $3
    DB-->>API: COMMIT (Sucesso garantido ou Rollback completo)
    API-->>User: 201 Created (Pulverização agendada e estoque atualizado!)
```

---

## 5. 📈 Roadmap de Escalabilidade e Controle de Custos

```mermaid
flowchart LR
    Stage1["🌱 Fase 1: Soberania & Custo Zero\n• 2 VMs OCI Ampere A1 (Always Free)\n• Terraform + HCP + Ansible\n• Docker Compose + Nginx + Postgres\n• Custo: R$ 0,00/mês"]
    
    Stage2["🚀 Fase 2: Alta Disponibilidade & CDN\n• Cloudflare Free na frente (WAF + CDN Global)\n• OCI Load Balancer (1 Free incluso)\n• Réplica de leitura do Postgres\n• Observabilidade (Grafana + Prometheus)"]
    
    Stage3["🏢 Fase 3: Escala Comercial Agro\n• Kubernetes (OCI OKE - Control Plane Grátis)\n• PgBouncer para milhares de conexões\n• Filas assíncronas (Redis/BullMQ) p/ alertas WhatsApp"]

    Stage1 --> Stage2 --> Stage3
```

---

## 📁 Estrutura de Pastas Proposta

```text
pulve-guard/
├── database/
│   └── init.sql                  # Schema PostgreSQL 16 puro (users, produtos, culturas, areas, pulverizacoes)
├── infra/
│   ├── terraform/
│   │   ├── provider.tf           # Conexão OCI + Backend remoto no HCP Terraform
│   │   ├── variables.tf          # OCIDs, região (sa-saopaulo-1), chaves SSH
│   │   ├── network.tf            # VCN, Subnets (Pública e Banco), IGW, Security Lists
│   │   ├── compute.tf            # 2 VMs Ampere A1 (pulve-app e pulve-db)
│   │   ├── budget.tf             # Alerta de orçamento OCI (Trava de custo zero)
│   │   └── outputs.tf            # IPs + geração automática do arquivo ansible/inventory.ini
│   └── ansible/
│       ├── ansible.cfg
│       ├── inventory.ini.tpl     # Template preenchido automaticamente pelo Terraform
│       ├── site.yml              # Playbook mestre
│       ├── db.yml                # Configuração do PostgreSQL 16 + Firewall + Backups na VM 2
│       └── app.yml               # Configuração do Docker + Nginx + API + React na VM 1
└── docker-compose.prod.yml       # Orquestração dos containers de produção
```
