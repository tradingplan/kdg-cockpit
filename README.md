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

### 📝 Biblioteca de Prompts
- Título, corpo (Markdown), tags e modelo-alvo (GPT-4o, Claude, Gemini…)
- Filtro por projeto via tabela de junção `ProjectPrompt`
- Busca full-text por título e tags
- Duplicar prompt (cria cópia desvinculada)
- Vincular/desvincular prompt de projetos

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
| Autenticação | [NextAuth v5](https://authjs.dev) — Google OAuth, single-user |
| ORM | [Prisma 7](https://www.prisma.io) + better-sqlite3 |
| Banco (dev) | SQLite (arquivo local) |
| Banco (prod) | PostgreSQL via Neon |
| UI | [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS v4 |
| Formulários | React Hook Form + Zod |
| Calendário | Google Calendar API (`@googleapis/calendar`) |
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
npm install
```

### 3. Configure as variáveis de ambiente
```bash
cp .env.example .env
```

Edite o `.env` com seus valores:

```env
DATABASE_URL="file:./prisma/dev.db"

# NextAuth — gere com: openssl rand -base64 32
AUTH_SECRET="seu-secret-aqui"
AUTH_URL="http://localhost:3000"

# Email do único usuário autorizado
ALLOWED_EMAIL="seu@email.com"

# Google OAuth (NextAuth) — console.cloud.google.com
AUTH_GOOGLE_ID="seu-client-id.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-..."

# Google Calendar API (server-side)
GOOGLE_CLIENT_ID="seu-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-..."
GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/gcal/callback"

# Chave de criptografia AES-256 (32 bytes hex)
# Gere com: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY="sua-chave-hex-de-64-caracteres"
```

### 4. Configure o Google OAuth

Para um passo a passo completo sobre como configurar o Google OAuth no painel do desenvolvedor do Google Cloud, cadastrar e-mails de teste, habilitar a API e realizar a verificação formal do aplicativo, consulte a nossa documentação dedicada:
* **[Guia de Configuração do Google OAuth](docs/google-oauth-setup.md)**
* **[Guia de Verificação OAuth no Google](docs/google-verification.md)**

### 5. Inicialize o banco de dados
```bash
npx prisma migrate dev
```

### 6. Rode o servidor de desenvolvimento
```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

---

## 📐 Arquitetura

```
src/
├── app/
│   ├── api/auth/          # Handlers NextAuth + Google Calendar OAuth
│   ├── dashboard/         # Página principal com KPIs
│   ├── login/             # Tela de login com Google
│   └── layout.tsx
├── components/
│   └── ui/                # Componentes shadcn/ui
└── lib/
    ├── auth.ts            # Configuração NextAuth (provider Google)
    ├── auth.config.ts     # Config edge-compatible (middleware)
    ├── crypto.ts          # Criptografia AES-256-GCM das credenciais
    ├── db.ts              # Cliente Prisma singleton
    └── utils.ts           # Utilitários gerais

prisma/
├── schema.prisma          # Modelos: User, Project, Person, Prompt,
│                          #          CalendarEvent, Payment, Credential…
└── migrations/
```

---

## 🔒 Segurança

- **Single-user**: somente o email definido em `ALLOWED_EMAIL` consegue fazer login
- **Credenciais criptografadas**: senhas/tokens de projetos são armazenados com AES-256-GCM. A chave nunca vai ao banco
- **Tokens Google**: refresh tokens do Google Calendar armazenados via PrismaAdapter (tabela `Account`)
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

---

## 🚀 Como fazer Deploy (Vercel + Neon Postgres)

Siga este passo a passo para colocar o Cockpit em produção:

### 1. Preparar o Banco de Dados (Neon Postgres)
1. Crie uma conta e um projeto no [Neon.tech](https://neon.tech).
2. Obtenha a string de conexão do banco de dados (ex: `postgresql://...`).

### 2. Configurar o Schema do Prisma
Antes de commitar ou fazer build para produção, mude o driver de banco no arquivo [schema.prisma](file:///d:/projects/kdg_labs/prisma/schema.prisma):
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### 3. Configurar Variáveis de Ambiente no Vercel
No painel da Vercel, nas configurações do projeto, adicione todas as variáveis do seu arquivo `.env`:
* `DATABASE_URL`: A URL do Postgres obtida no Neon.
* `AUTH_SECRET`: Segredo de autenticação (`openssl rand -base64 32`).
* `AUTH_URL`: URL oficial em produção (ex: `https://seu-cockpit.vercel.app`).
* `ALLOWED_EMAIL`: O seu e-mail Google para restringir o acesso apenas a você.
* `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`: Credenciais Google OAuth para login.
* `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: Credenciais do Google Calendar.
* `ENCRYPTION_KEY`: Chave de criptografia AES-256 (64 caracteres hexadecimais).

### 4. Configurar as URIs no Google Cloud Console
No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), adicione as URIs de produção autorizadas nas suas credenciais OAuth:
* **Origens JavaScript autorizadas:**
  `https://seu-cockpit.vercel.app`
* **URIs de redirecionamento autorizados:**
  `https://seu-cockpit.vercel.app/api/auth/callback/google`
  `https://seu-cockpit.vercel.app/api/auth/gcal/callback`

### 5. Comando de Build no Vercel
Para garantir que as migrations de banco rodem em produção automaticamente ao fazer deploy, você pode configurar o comando de build na Vercel como:
```bash
prisma generate && prisma migrate deploy && next build
```

---

## 📄 Licença

Uso pessoal. Todos os direitos reservados.
