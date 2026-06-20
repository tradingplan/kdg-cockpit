# PRD — KDG Labs Cockpit

## Visão
Cockpit centralizado para gestão de todos os projetos pessoais e de clientes de um freelancer/gestor de conteúdo digital. Substitui planilhas dispersas, pastas soltas no Drive, Obsidian desconexo e anotações de senha em lugares inseguros.

## Usuário
Um único usuário (dono). Acesso via Google OAuth restrito ao email do dono.

---

## Módulos

### 1. Dashboard
- KPIs: projetos ativos, pessoas cadastradas, prompts, pagamentos vencidos
- Resumo de projetos recentes
- Próximos vencimentos

### 2. Projetos
Cada projeto representa um cliente ou projeto pessoal.

**Dados:**
- Nome, slug, descrição, status (ativo / pausado / arquivado)
- Cor e logo (para identificação visual rápida)
- Nome do cliente, endereço
- Periodicidade de pagamento: diário / semanal / mensal / anual / único
- Valor, dia de vencimento, próxima data

**Sub-abas por projeto:**
- **Visão geral** — dados e responsável
- **Credenciais** — logins/senhas/URLs (criptografados)
- **Links** — atalhos para Drive, Canva, IAs, deploy, repo etc.
- **Pessoas** — membros vinculados ao projeto
- **Prompts** — prompts globais filtrados por projeto + criar novo
- **Calendário** — eventos de conteúdo do projeto
- **Pagamentos** — histórico e próximos

### 3. Pessoas
Tabela independente de contatos/colaboradores.

**Dados:** nome, email, telefone, cargo/papel, notas, avatar
**Funcionalidades:**
- CRUD completo
- Busca por nome/email
- Visualização de quais projetos a pessoa está vinculada

### 4. Prompts (biblioteca global)
- Título, corpo (markdown suportado), tags (array), modelo-alvo (GPT-4o, Claude, Gemini…)
- Filtro por projeto (join via `ProjectPrompt`)
- Busca full-text por título e tags
- Duplicar prompt → cria cópia desvinculada
- Vincular/desvincular prompt de um projeto

### 5. Calendário de Conteúdo
- Visualização mensal (grid) e lista
- Campos: título, descrição, plataforma (Instagram/YouTube/Blog/LinkedIn/TikTok), status (ideia/rascunho/agendado/publicado), data, URL de publicação
- **Sync Google Calendar:** criar/atualizar/deletar eventos reflete no GCal do projeto (usa `gcalId` do projeto)
- Filtro por projeto e por plataforma

### 6. Pagamentos
- Listagem de todos os pagamentos com filtro por projeto e status
- Marcar como pago
- Geração automática da próxima parcela ao marcar pago (para recorrentes)
- Alerta visual para vencidos

### 7. Configurações
- Conectar/desconectar Google Calendar (OAuth flow)
- Ver email logado, fazer logout

---

## Requisitos não-funcionais
- **Segurança:** credenciais criptografadas AES-256-GCM; auth single-user; HTTPS em produção
- **Performance:** Server Components para leitura; mutations via Route Handlers + revalidação
- **Deploy:** Vercel (free tier suficiente para uso solo)
- **Backup:** SQLite em dev (arquivo local); Postgres em prod (backup automático Neon)

---

## Fora do escopo (v1)
- Multi-usuário / permissões granulares
- App mobile nativo
- Integração com ferramentas de projeto (Linear, Jira, Trello)
- Relatórios financeiros avançados / contabilidade
- Notificações push / email

---

## Roadmap sugerido

| Fase | Entregas |
|------|---------|
| **MVP** | Auth, Projetos (CRUD + sub-abas), Pessoas, Dashboard |
| **v1.1** | Prompts (biblioteca global, filtro, duplicar) |
| **v1.2** | Calendário de conteúdo + sync Google Calendar |
| **v1.3** | Pagamentos (tracking + alertas) |
| **v1.4** | Configurações, deploy Vercel + Postgres |
