# Prompt de Migração: Transformando "KDG Labs Cockpit" em "Cockpit Base"

Você é um Agente de Software Sênior especializado em Next.js, Prisma, APIs de Armazenamento em Nuvem (Google Drive, Dropbox, OneDrive) e arquitetura multi-tenant.

O seu objetivo é migrar este repositório clonado ("KDG Labs Cockpit") para uma versão genérica e portável chamada **"Cockpit Base"**.

Siga rigorosamente as diretrizes abaixo para executar a migração.

---

## 🎯 Escopo da Migração

1. **Remover o Vínculo com o Obsidian e Sistema de Arquivos Local:**
   * Qualquer lógica que leia ou grave no disco rígido local (ex: caminhos absolutos, `OBSIDIAN_VAULT_PATH`) deve ser removida.
   * Toda a gestão de arquivos/documentos deve ser feita via nuvem do cliente.

2. **Implementar a Abstração de Armazenamento (Interface Adapter Pattern):**
   * Crie uma interface `StorageProvider` em TypeScript que declare os métodos:
     * `createFolder(path: string, folderName: string): Promise<string>` (retorna o ID ou o caminho absoluto da pasta)
     * `listFiles(folderId: string): Promise<File[]>`
     * `uploadFile(folderId: string, file: Buffer, name: string): Promise<string>`
     * `deleteFile(fileId: string): Promise<void>`
     * `getShareableLink(fileId: string): Promise<string>`
   * Desenvolva implementações desta interface para:
     * **Local Synced Folder** (Lê e escreve diretamente na pasta local sincronizada pelo app do Google Drive/Dropbox/OneDrive usando o módulo `fs` do Node.js — ideal para rodar o Cockpit localmente).
     * **Google Drive API** (utilizando `@googleapis/drive` — para rodar em servidores na nuvem).
     * **Dropbox API** (utilizando o SDK oficial do Dropbox — para nuvem).
     * **OneDrive API** (utilizando a Microsoft Graph API — para nuvem).

3. **Arquitetura de Pastas Dinâmica:**
   * Ao criar um Cliente ou Projeto no banco de dados, o provedor de nuvem ativo deve gerar a estrutura de pastas correspondente de forma automatizada:
     ```text
     /Clientes
     ├── /<Nome do Cliente>
     │   ├── /Documentos
     │   │   ├── /Propostas
     │   │   ├── /Contratos
     │   │   ├── /Reuniões
     │   │   └── /Notas
     │   ├── /<Nome do Projeto A>
     │   │   ├── /Briefing
     │   │   ├── /Documentação
     │   │   ├── /Reuniões
     │   │   └── /Notas
     │   └── /Links Úteis
     ```

4. **Gerenciamento de Autenticação OAuth (Token Storage):**
   * O aplicativo deve usar o **NextAuth.js** existente para gerenciar o login e tokens de terceiros.
   * Expanda o schema do Prisma para armazenar tokens OAuth (`access_token`, `refresh_token`, `expires_at`) associados a cada Conta de usuário de forma criptografada.
   * Crie um painel de "Configurações de Armazenamento" onde o administrador seleciona o serviço ativo (Google Drive, Dropbox, OneDrive) e faz o login para vincular a conta da nuvem institucional.
   * Implemente o fluxo de renovação automática do token (refresh token flow) antes de cada chamada de API.

5. **Sistema de Permissões (RBAC) no Prisma:**
   * Adicione regras de acesso aos dados. No `schema.prisma`, defina roles para os usuários:
     * `ADMIN`: Acesso total e configuração do painel.
     * `MANAGER`: Gerencia clientes, projetos e visualiza relatórios.
     * `CLIENT`: Acesso restrito apenas aos dados e pastas do seu próprio cliente/projeto.
   * Proteja rotas de API e componentes de página com base na Role do usuário autenticado no NextAuth.

---

## 🛠️ Plano de Execução Passo a Passo

### Passo 1: Atualização do Banco de Dados
* Edite o arquivo `prisma/schema.prisma`:
  * Crie a enum `UserRole { ADMIN, MANAGER, CLIENT }` e adicione `role UserRole @default(CLIENT)` no modelo `User`.
  * Crie o modelo `StorageConfig` para armazenar o tipo de provedor ativo e as credenciais encriptadas.
  * Crie e execute a migration correspondente.

### Passo 2: Criar o Serviço de Storage Abstrato
* Crie a pasta `src/lib/storage/` com:
  * `types.ts` (definição de interfaces de dados de arquivos e pastas).
  * `storage-provider.ts` (classe abstrata ou interface `StorageProvider`).
  * `google-drive.ts`, `dropbox.ts`, `onedrive.ts`, `local.ts` (implementações específicas de cada SDK ou filesystem local).
  * `storage-factory.ts` (função que retorna a instância correta do provedor baseada na configuração ativa no banco de dados).

### Passo 3: Substituição do Componente "Documentos"
* Remova o componente `local-documents-client.tsx`.
* Modifique `cloud-drive-client.tsx` para listar as pastas dinâmicas do cliente consumindo o `StorageProvider` selecionado através de uma nova rota de API `/api/storage/files`.

### Passo 4: Integração de Criação de Pastas
* Nos arquivos de rotas de criação de Clientes e Projetos (ex: `/api/clients/route.ts` e `/api/projects/route.ts`), adicione gatilhos para que, após salvar no banco, o `StorageProvider` crie a estrutura de diretórios e salve os IDs das pastas geradas no banco de dados.

### Passo 5: Painel de Integração do Administrador
* Crie a interface visual na página de configurações do Cockpit para permitir que o usuário conecte/desconecte as contas de armazenamento externo, salvando o status e tipo ativo no banco de dados.

---

## 🔍 Instruções Adicionais para a IA
* Mantenha o design system atual usando Tailwind CSS e Shadcn UI.
* Preserve a qualidade e a componentização existente nas telas de Dashboard, Calendário, Pessoas e Finanças.
* Certifique-se de validar todas as alterações com `npx tsc --noEmit` para garantir conformidade com o TypeScript.
