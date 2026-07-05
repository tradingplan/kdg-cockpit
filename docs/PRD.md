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

### 2. Clientes
Entidade própria (`Client`), pai de um ou mais projetos.

**Dados:** nome, slug, status (ativo / inativo / arquivado), representantes (pessoas vinculadas)
**Sub-abas por cliente:**
- **Info** — dados gerais e representantes
- **Projetos** — projetos vinculados ao cliente
- **Credenciais** — agregação das credenciais de todos os projetos do cliente
- **Links**, **Prompts**, **Documentos**, **Calendário**, **Pagamentos** — agregados a partir dos projetos do cliente

### 3. Projetos
Cada projeto pertence a um cliente (opcional) ou é um projeto pessoal.

**Dados:**
- Nome, slug, descrição, status (ativo / pausado / arquivado)
- Cor e logo (para identificação visual rápida)
- Cliente vinculado (FK para `Client`), endereço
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

### 4. Pessoas
Tabela independente de contatos/colaboradores.

**Dados:** nome, email, telefone, cargo/papel, notas, avatar
**Funcionalidades:**
- CRUD completo
- Busca por nome/email
- Visualização de quais projetos a pessoa está vinculada

### 5. Prompts (biblioteca e gestão de templates)
- **Biblioteca Global vs. Cliente**:
  - **Prompts Globais**: Prompts salvos em `global-prompts/` no Obsidian ou criados sem cliente vinculados no Cockpit (`isGlobal: true`). Estão disponíveis para vinculação em qualquer projeto de qualquer cliente.
  - **Prompts de Cliente**: Prompts salvos na subpasta `Prompts/` de um cliente no Obsidian (ex: `vault/<client-slug>/Prompts/`). Ficam associados ao cliente no banco (`clientId: id_do_cliente`, `isGlobal: false`) e só podem ser vinculados a projetos pertencentes a esse mesmo cliente.
- **Funcionamento de Vínculo (Cópia Independente)**:
  - Ao vincular um prompt (seja global ou de cliente) a um projeto, o sistema realiza um *upsert* criando uma cópia do prompt no banco de dados com o ID no formato `${promptId}-${projectId}`.
  - O projeto é então associado a este prompt-cópia através da tabela `ProjectPrompt`.
  - Isso garante isolamento: edições feitas em um prompt vinculado a um projeto afetam **apenas** aquele projeto, preservando o template original e outros projetos vinculados intactos.
- **Sincronização com Obsidian**:
  - O sincronizador de vault (`vault-sync.ts`) lê arquivos `.md` das pastas `global-prompts/` e `<client-slug>/Prompts/` do Obsidian e atualiza a tabela `Prompt` no banco. Se o arquivo for excluído no Obsidian, o prompt correspondente (original/global/do cliente) é limpo do banco (as cópias de projetos permanecem intactas).
- **Buscas e Ações**:
  - Filtro e visualização de prompts dos projetos na aba de cada cliente e de cada projeto.
  - Busca full-text por título, corpo e tags.
  - Duplicar prompt → cria uma cópia global desvinculada.
  - Botão de cópia rápida com feedback visual na interface de visualização.

### 6. Documentos
- **Documentos (Google Drive)** — link estático para a pasta do vault no Google Drive; sem chamada de API ao vivo, funciona sempre (evita bugs de `invalid_grant` do OAuth em modo "Testing")
- **Documentos Locais** — visualizador que lê o vault do Obsidian direto do disco (`OBSIDIAN_VAULT_PATH`); só disponível rodando localmente, mostra aviso em produção
- **Sincronizar Vault** — botão (dev only) que empurra o vault local para o Drive e faz upsert de `.md` dentro de pastas `Prompts*` como Prompts no banco

### 7. Calendário de Conteúdo
- Visualização mensal (grid) e lista
- Campos: título, descrição, plataforma (Instagram/YouTube/Blog/LinkedIn/TikTok), status (ideia/rascunho/agendado/publicado), data, URL de publicação
- **Sync Google Calendar:** criar/atualizar/deletar eventos reflete no GCal do projeto (usa `gcalId` do projeto)
- Filtro por projeto e por plataforma

### 8. Pagamentos
- Listagem de todos os pagamentos com filtro por projeto e status
- Marcar como pago
- Geração automática da próxima parcela ao marcar pago (para recorrentes)
- Alerta visual para vencidos

### 9. Ferramentas
- Central de links/ferramentas de trabalho organizados por categoria/tags (websites, serviços, IAs, Receita, Nota fiscal, etc.)

### 10. Configurações
- Conectar/desconectar Google Calendar (OAuth flow)
- Customização do nome da empresa exibido no Cockpit
- Ver email logado, fazer logout

---

## Requisitos não-funcionais
- **Segurança:** credenciais criptografadas AES-256-GCM; auth single-user; HTTPS em produção
- **Performance:** Server Components para leitura; mutations via Route Handlers + revalidação
- **Deploy:** Vercel (free tier suficiente para uso solo)
- **Backup:** Postgres (Neon) — mesmo banco em dev e produção, backup automático Neon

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
| **v1.5** | Entidade Clientes, vault do Obsidian via Google Drive (Documentos, Documentos Locais, Sincronizar Vault), Ferramentas |
| **v1.6** | Self-Hosting na VPS Hostinger (Next.js + PM2/Docker) + Sincronização Obsidian Vault via Syncthing/Git |
