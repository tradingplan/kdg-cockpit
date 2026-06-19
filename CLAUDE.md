# KDG Labs Cockpit — CLAUDE.md

## O que é este projeto
Cockpit pessoal de gestão de projetos/clientes. Um único usuário (dono). Stack: Next.js 15 App Router, Prisma, SQLite (dev) / Postgres (prod na Vercel), NextAuth v5, shadcn/ui, Tailwind.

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
      projects/          ← CRUD de projetos + credenciais + links + pessoas
      people/            ← CRUD de pessoas
      prompts/           ← biblioteca global de prompts
      calendar/          ← calendário de conteúdo + sync Google Calendar
      payments/          ← tracking de pagamentos
      settings/          ← configurações (gcal oauth, conta)
    api/
      auth/[...nextauth]/
      projects/
      people/
      prompts/
      gcal/
  components/
    ui/                  ← shadcn (não editar)
    sidebar.tsx
  lib/
    auth.ts              ← NextAuth config
    db.ts                ← Prisma singleton
    crypto.ts            ← AES-256-GCM encrypt/decrypt
    gcal.ts              ← Google Calendar client
prisma/
  schema.prisma
```

## Variáveis de ambiente obrigatórias
Ver `.env.example`. Nunca commitar `.env`.

## Comandos úteis
```bash
npx prisma migrate dev --name <nome>   # nova migration
npx prisma studio                      # UI do banco
npm run dev                            # dev server
npm run build && npm start             # testar prod build
```

## Deploy (Vercel)
1. Trocar `provider = "sqlite"` por `"postgresql"` no schema.prisma
2. Adicionar Neon Postgres no painel da Vercel
3. Configurar todas as env vars do `.env.example` no projeto Vercel
