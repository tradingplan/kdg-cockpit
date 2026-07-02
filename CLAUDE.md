# KDG Labs Cockpit — CLAUDE.md

## O que é este projeto
Cockpit pessoal de gestão de projetos/clientes. Um único usuário (dono). Stack: Next.js 16 App Router, Prisma, PostgreSQL (Neon — mesmo banco em dev e produção na Vercel), NextAuth v5, shadcn/ui, Tailwind. Gerenciador de pacotes: `pnpm` (há um `package-lock.json` mantido em paralelo só por compatibilidade, mas o lockfile que a Vercel usa é o `pnpm-lock.yaml`).

## Regras de código

### Geral
- Português nos labels de UI, nomes de variáveis em inglês.
- Server Components por padrão; `"use client"` apenas quando necessário (interatividade, hooks).
- Não adicionar comentários desnecessários. Só comentar WHY quando não óbvio.
- Sem feature flags, sem abstrações prematuras, sem backward-compat shims.

### Banco de dados
- Toda query passa pelo singleton `src/lib/db.ts` (Prisma Client).
- Senhas e credenciais SEMPRE criptografadas com `src/lib/crypto.ts` (AES-256-GCM) antes de persistir.
- Nunca expor `passwordEnc` raw em API responses; retornar decriptado (ou omitir em listagens).

### Auth
- Middleware em `src/middleware.ts` protege todas as rotas exceto `/login` e `/api/auth/*`.
- Guard de single-user em `src/lib/auth.ts` — callback `signIn` compara com `ALLOWED_EMAIL`.

### API Routes
- Route Handlers (`app/api/...`) para operações de escrita.
- Validar payloads com Zod antes de qualquer operação de banco.
- Retornar erros como `{ error: string }` com status HTTP apropriado.

### Google Calendar
- OAuth token do usuário fica em `Account.access_token` (gerenciado pelo NextAuth).
- Integração encapsulada em `src/lib/gcal.ts` — nunca chamar Google API diretamente nas páginas.
- `src/lib/google-auth.ts` tem o helper compartilhado (`getGoogleAuthClient`) que pega/atualiza o token; usado tanto pelo Calendar quanto pelo Drive.

### Vault (Prompts + Documentos)
O vault do Obsidian do dono fica localmente em `OBSIDIAN_VAULT_PATH` (só no `.env` local, **nunca** na Vercel — lá não existe disco). A regra de ouro: **nenhuma página lê a API do Drive ao vivo** — isso já causou bugs recorrentes de `invalid_grant` (o app roda em modo "Testing" no Google, então o `refresh_token` expira sozinho a cada ~7 dias).
- **Prompts**: o banco (`Prompt.body`) é a fonte de leitura em todo lugar. Criar/editar/excluir um Prompt pelo Cockpit também tenta espelhar o `.md` no Drive (`src/lib/obsidian.ts`), mas isso é best-effort — falha de Drive nunca deve impedir salvar no banco.
- **Documentos (Google Drive)**: `/dashboard/documentos` é só um link estático pra pasta do vault no Drive (`GOOGLE_DRIVE_VAULT_FOLDER_ID`) — sem chamada de API, funciona sempre.
- **Documentos Locais**: `/dashboard/documentos-locais` lê o vault direto do disco via `fs` (`src/lib/local-vault.ts`) — zero OAuth, só funciona rodando localmente (mostra aviso quando `OBSIDIAN_VAULT_PATH` não está setada, o que é sempre o caso em produção).
- **Sincronizar Vault**: botão no sidebar (só aparece quando `OBSIDIAN_VAULT_PATH` está configurada) que empurra o vault local pro Drive (`src/lib/vault-sync.ts`) e também faz upsert no banco de qualquer `.md` dentro de uma pasta `Prompts*`, setando `Prompt.clientId` a partir do nome da pasta de primeiro nível (= `Client.slug`).
- `src/lib/google-drive.ts` tem os primitivos genéricos do Drive (listar/criar pasta, achar arquivo por nome) reaproveitados por `obsidian.ts` e `vault-sync.ts`.

### UI
- Componentes shadcn/ui em `src/components/ui/` — não editar diretamente.
- Layout principal: `src/app/dashboard/layout.tsx` com `<Sidebar />`.
- Cores de projeto: campo `color` (hex) — usar inline style onde necessário.

## Estrutura de pastas-chave
```
src/
  app/
    login/               ← página de login (pública)
    dashboard/           ← área protegida (layout com sidebar)
      clients/           ← CRUD de clientes + abas (projetos, credenciais, prompts, documentos)
      projects/          ← CRUD de projetos + credenciais + links + pessoas
      people/            ← CRUD de pessoas
      prompts/           ← biblioteca global de prompts (DB-first, espelha no Drive)
      documentos/        ← link estático pro vault no Google Drive
      documentos-locais/ ← visualizador que lê o vault direto do disco (dev only)
      calendar/          ← calendário de conteúdo + sync Google Calendar
      payments/          ← tracking de pagamentos
      tools/             ← central de links/ferramentas
      settings/          ← configurações (google oauth, conta)
    api/
      auth/[...nextauth]/
      clients/
      projects/
      people/
      prompts/
      gcal/
      obsidian/
        open/            ← abre arquivo local no app padrão (dev only)
        sync/            ← botão "Sincronizar Vault"
  components/
    ui/                  ← shadcn (não editar)
    sidebar.tsx
  lib/
    auth.ts              ← NextAuth config
    db.ts                ← Prisma singleton
    crypto.ts            ← AES-256-GCM encrypt/decrypt
    google-auth.ts       ← OAuth client compartilhado (Calendar + Drive)
    gcal.ts              ← Google Calendar client
    google-drive.ts      ← primitivos genéricos da API do Drive
    obsidian.ts          ← espelha Prompts no Drive (escrita, best-effort)
    vault-sync.ts        ← push local→Drive + upsert de Prompts no banco
    local-vault.ts       ← leitura do vault via fs local (Documentos Locais)
prisma/
  schema.prisma
```

## Variáveis de ambiente obrigatórias
Não existe `.env.example` no repo — usar `docs/google-oauth-setup.md` como referência (Google OAuth/Calendar/Drive) e o `.env` local como fonte da lista completa. Nunca commitar `.env`. `OBSIDIAN_VAULT_PATH` é a única variável que deve existir **só localmente**, nunca na Vercel.

## Comandos úteis
```bash
npx prisma db push                     # aplicar mudança de schema no banco (projeto usa db push, não migrations)
npx prisma studio                      # UI do banco
pnpm dev                               # dev server
pnpm build && pnpm start               # testar prod build
```

## Deploy (Vercel)
- `schema.prisma` já usa `provider = "postgresql"` (Neon) tanto em dev quanto produção — nada a trocar no deploy.
- Configurar as env vars (ver `.env` local e `docs/google-oauth-setup.md`) no painel da Vercel — exceto `OBSIDIAN_VAULT_PATH`, que nunca deve ser setada lá.
- A Vercel usa `pnpm-lock.yaml` — depois de mudar dependências rodar `pnpm install` (não `npm install`) pra manter o lockfile em sincronia, senão o build falha com `ERR_PNPM_OUTDATED_LOCKFILE`.
