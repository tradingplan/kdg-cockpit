# KDG Labs Cockpit

> Cockpit centralizado para gestão de projetos, clientes e conteúdo — substituindo planilhas dispersas, pastas soltas e anotações inseguras por uma única interface integrada.

---

## ✨ Funcionalidades

### 🏠 Dashboard
- KPIs em tempo real: projetos ativos, pessoas cadastradas, biblioteca de prompts e pagamentos vencidos
- Lista dos projetos mais recentes com indicador de cor e frequência de pagamento
- Próximos vencimentos ordenados por data

### 📁 Projetos
Cada projeto representa um cliente ou projeto pessoal com:
- Nome, slug único, descrição, status (`ativo` / `pausado` / `arquivado`)
- Cor e logo para identificação visual rápida
- Dados do cliente (nome e endereço)
- Configuração financeira: periodicidade (`diário / semanal / mensal / anual / único`), valor, dia de vencimento e próxima data

**Sub-abas por projeto:**
| Aba | Descrição |
|-----|-----------|
| Visão geral | Dados gerais e responsável |
| Credenciais | Logins/senhas/URLs criptografados com AES-256-GCM |
| Links | Atalhos para Drive, Canva, IAs, deploy, repo etc. |
| Pessoas | Membros vinculados ao projeto |
| Prompts | Biblioteca de prompts filtrada por projeto |
| Calendário | Eventos de conteúdo do projeto |
| Pagamentos | Histórico e próximos pagamentos |

### 👥 Pessoas
- CRUD completo de contatos e colaboradores
- Campos: nome, email, telefone, cargo/papel, notas, avatar
- Busca por nome ou email
- Visualização dos projetos vinculados a cada pessoa

### 🏢 Clientes
- CRUD de clientes (pessoa física ou empresa), com representantes vinculados
- Cada projeto pertence a um cliente (`Project.clientId`)
- Abas por cliente: projetos, credenciais agregadas, links, prompts, documentos, calendário e pagamentos consolidados

### 📝 Biblioteca de Prompts
- Título, corpo (Markdown), tags e modelo-alvo (GPT-4o, Claude, Gemini…)
- Filtro por projeto via tabela de junção `ProjectPrompt`, e por cliente via `Prompt.clientId`
- Busca full-text por título e tags
- Duplicar prompt (cria cópia desvinculada)
- Vincular/desvincular prompt de projetos
- O banco de dados é sempre a fonte de leitura; salvar um prompt também tenta espelhar o arquivo `.md` correspondente no Google Drive (best-effort — nunca bloqueia o salvamento)

### 📁 Documentos
- **Google Drive**: link direto pra pasta do vault (contratos, propostas, anexos organizados por cliente) — funciona em qualquer lugar, sem depender de OAuth
- **Documentos Locais**: visualizador com busca e abas por cliente que lê o vault do Obsidian direto do disco — só disponível rodando o Cockpit localmente
- **Sincronizar Vault**: botão (só aparece localmente) que empurra o conteúdo do vault local pro Google Drive e atualiza os Prompts no banco a partir dos arquivos `.md` encontrados

### 🔧 Ferramentas
- Central de links úteis (IAs, hospedagem, repositórios etc.) organizados por categoria, com busca e visão em grade/lista

### 📅 Calendário de Conteúdo
- Visualização mensal (grid) e em lista
- Plataformas: Instagram, YouTube, Blog, LinkedIn, TikTok
- Status: `ideia → rascunho → agendado → publicado`
- URL de publicação por evento
- **Sync bidirecional com Google Calendar** via Google Calendar API

### 💳 Pagamentos
- Listagem com filtro por projeto e status
- Alertas visuais para pagamentos vencidos
- Marcar como pago com um clique
- Geração automática da próxima parcela para pagamentos recorrentes

### ⚙️ Configurações
- Conectar/desconectar Google Calendar (OAuth flow)
- Visualizar email logado e fazer logout

---

## 🛠 Stack

| Camada | Tecnologia |
|--------|-----------|
| Framework | [Next.js 16](https://nextjs.org) (App Router + Turbopack) |
| Linguagem | TypeScript 5 |
| Gerenciador de pacotes | pnpm (a Vercel usa `pnpm-lock.yaml`) |
| Autenticação | [NextAuth v5](https://authjs.dev) — Google OAuth, single-user |
| ORM | [Prisma 7](https://www.prisma.io) + `@prisma/adapter-pg` |
| Banco (dev e prod) | PostgreSQL via Neon (mesmo banco nos dois ambientes) |
| UI | [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS v4 |
| Formulários | React Hook Form + Zod |
| Calendário | Google Calendar API (`@googleapis/calendar`) |
| Documentos/Prompts | Google Drive API (`googleapis`) — leitura via link/local, escrita best-effort |
| Segurança | Credenciais criptografadas AES-256-GCM |
| Deploy | Vercel |

---

## 🚀 Instalação e uso

### Pré-requisitos
- Node.js 20+
- Uma conta Google com projeto no [Google Cloud Console](https://console.cloud.google.com)

### 1. Clone o repositório
```bash
git clone <url-do-repo>
cd kdg_labs
```

### 2. Instale as dependências
```bash
pnpm install
```

### 3. Configure as variáveis de ambiente
Não há `.env.example` no repo — crie um `.env` na raiz com os valores abaixo:

```env
# Postgres (Neon) — mesmo banco em dev e produção
DATABASE_URL="postgresql://usuario:senha@seu-projeto.neon.tech/neondb?sslmode=require"

# NextAuth — gere com: openssl rand -base64 32
AUTH_SECRET="seu-secret-aqui"
AUTH_URL="http://localhost:3000"

# Email do único usuário autorizado
ALLOWED_EMAIL="seu@email.com"

# Google OAuth (NextAuth) — console.cloud.google.com
AUTH_GOOGLE_ID="seu-client-id.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-..."

# Google Calendar + Drive API (server-side, mesmas credenciais acima)
GOOGLE_CLIENT_ID="seu-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-..."

# ID da pasta raiz do vault no Google Drive (Documentos + espelhamento de Prompts)
GOOGLE_DRIVE_VAULT_FOLDER_ID="id-da-pasta-no-drive"

# Caminho do vault do Obsidian no disco — SÓ no .env local, nunca na Vercel
OBSIDIAN_VAULT_PATH="C:/caminho/para/seu/vault"

# Chave de criptografia AES-256 (32 bytes hex)
# Gere com: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY="sua-chave-hex-de-64-caracteres"

# Hash SHA-256 da senha de fallback (login sem Google)
ADMIN_PASSWORD_HASH="hash-sha256-da-senha"
```

### 4. Configure o Google OAuth (Calendar + Drive)

Para um passo a passo completo sobre como configurar o Google OAuth no painel do desenvolvedor do Google Cloud (habilitar as APIs de Calendar e Drive, cadastrar e-mails de teste, adicionar os escopos necessários) e realizar a verificação formal do aplicativo, consulte a nossa documentação dedicada:
* **[Guia de Configuração do Google OAuth](docs/google-oauth-setup.md)**
* **[Guia de Verificação OAuth no Google](docs/google-verification.md)**

### 5. Sincronize o schema com o banco
O projeto usa `prisma db push` em vez de migrations formais:
```bash
npx prisma db push
```

### 6. Rode o servidor de desenvolvimento
```bash
pnpm dev
```

Acesse [http://localhost:3000](http://localhost:3000).

---

## 📐 Arquitetura

```
src/
├── app/
│   ├── api/
│   │   ├── auth/          # Handlers NextAuth
│   │   ├── gcal/          # OAuth/disconnect do Google Calendar
│   │   └── obsidian/      # sync (push local→Drive) e open (dev only)
│   ├── dashboard/         # Área protegida: clients, projects, people,
│   │                      # prompts, documentos, documentos-locais, tools…
│   ├── login/             # Tela de login com Google
│   └── layout.tsx
├── components/
│   └── ui/                # Componentes shadcn/ui
└── lib/
    ├── auth.ts            # Configuração NextAuth (provider Google)
    ├── auth.config.ts     # Config edge-compatible (middleware)
    ├── crypto.ts          # Criptografia AES-256-GCM das credenciais
    ├── db.ts              # Cliente Prisma singleton
    ├── google-auth.ts     # OAuth client compartilhado (Calendar + Drive)
    ├── gcal.ts            # Google Calendar client
    ├── google-drive.ts    # Primitivos genéricos da API do Drive
    ├── obsidian.ts        # Espelha Prompts no Drive (escrita, best-effort)
    ├── vault-sync.ts      # Push local→Drive + upsert de Prompts no banco
    ├── local-vault.ts     # Leitura do vault via fs local (Documentos Locais)
    └── utils.ts           # Utilitários gerais

prisma/
└── schema.prisma          # Modelos: User, Client, Project, Person, Prompt,
                            #  CalendarEvent, Payment, Credential…
```

---

## 🔒 Segurança

- **Single-user**: somente o email definido em `ALLOWED_EMAIL` consegue fazer login
- **Credenciais criptografadas**: senhas/tokens de projetos são armazenados com AES-256-GCM. A chave nunca vai ao banco
- **Tokens Google**: refresh tokens do Google Calendar/Drive armazenados via PrismaAdapter (tabela `Account`) — o app roda em modo "Testing" no Google Cloud, então esses tokens expiram sozinhos a cada ~7 dias e é preciso reconectar em Configurações
- **HTTPS obrigatório em produção**

---

## 🗺 Roadmap

| Fase | Status | Entregas |
|------|--------|----------|
| **MVP** | ✅ | Auth, Projetos (CRUD + sub-abas), Pessoas, Dashboard |
| **v1.1** | ✅ | Prompts — biblioteca global, filtro, duplicar, relacionamento de projetos |
| **v1.2** | ✅ | Calendário de conteúdo — visualização em grade, sync Google Calendar |
| **v1.3** | ✅ | Pagamentos — tracking, alertas, geração automática de recorrentes |
| **v1.4** | ✅ | Configurações — desconexão do Google Calendar, deploy Vercel + Postgres |
| **v1.5** | ✅ | Clientes — CRUD, representantes, projeto vinculado a cliente |
| **v1.6** | ✅ | Ferramentas — central de links por categoria |
| **v1.7** | ✅ | Documentos — link pro Google Drive, visualizador local (fs), botão "Sincronizar Vault", Prompts com espelhamento best-effort no Drive |
| **v1.8** | ⏳ | Self-Hosting na VPS Hostinger (Next.js + PM2/Docker) + Sincronização Obsidian Vault via Syncthing/Git |

---

## 🚀 Como fazer Deploy (Vercel + Neon Postgres)

Siga este passo a passo para colocar o Cockpit em produção:

### 1. Preparar o Banco de Dados (Neon Postgres)
1. Crie uma conta e um projeto no [Neon.tech](https://neon.tech).
2. Obtenha a string de conexão do banco de dados (ex: `postgresql://...`).

### 2. Schema do Prisma
`schema.prisma` já usa `provider = "postgresql"` tanto em dev quanto produção (o mesmo banco Neon é usado nos dois ambientes) — não há nada a trocar antes do deploy. Mudanças de schema são aplicadas com `npx prisma db push` (o projeto não usa `prisma migrate`).

### 3. Configurar Variáveis de Ambiente no Vercel
No painel da Vercel, nas configurações do projeto, adicione todas as variáveis do seu arquivo `.env` **exceto `OBSIDIAN_VAULT_PATH`** (essa é só local, aponta pro seu disco):
* `DATABASE_URL`: A URL do Postgres obtida no Neon.
* `AUTH_SECRET`: Segredo de autenticação (`openssl rand -base64 32`).
* `AUTH_URL`: URL oficial em produção (ex: `https://seu-cockpit.vercel.app`).
* `ALLOWED_EMAIL`: O seu e-mail Google para restringir o acesso apenas a você.
* `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`: Credenciais Google OAuth para login.
* `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: Credenciais do Google Calendar/Drive.
* `GOOGLE_DRIVE_VAULT_FOLDER_ID`: ID da pasta do vault no Google Drive.
* `ENCRYPTION_KEY`: Chave de criptografia AES-256 (64 caracteres hexadecimais).
* `ADMIN_PASSWORD_HASH`: Hash SHA-256 da senha de fallback.

### 4. Configurar as URIs no Google Cloud Console
No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), adicione as URIs de produção autorizadas nas suas credenciais OAuth:
* **Origens JavaScript autorizadas:**
  `https://seu-cockpit.vercel.app`
* **URIs de redirecionamento autorizados:**
  `https://seu-cockpit.vercel.app/api/auth/callback/google`

### 5. Comando de Build no Vercel
O build já roda `prisma generate` automaticamente (via `package.json`):
```bash
prisma generate && next build
```
A Vercel detecta e usa `pnpm-lock.yaml` — depois de adicionar/remover dependências, rode `pnpm install` localmente (não `npm install`) para manter o lockfile sincronizado, senão o build falha com `ERR_PNPM_OUTDATED_LOCKFILE`.

---

## 📄 Licença

Uso pessoal. Todos os direitos reservados.
