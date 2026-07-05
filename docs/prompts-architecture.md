# Arquitetura e Ciclo de Vida dos Prompts

Este documento descreve como os prompts de inteligência artificial são armazenados, sincronizados através do Obsidian e vinculados aos projetos de clientes no **KDG Labs Cockpit**.

---

## 1. Modelo de Dados (Prisma Schema)

Os prompts e suas relações estão definidos em duas tabelas principais no banco de dados:

```prisma
model Prompt {
  id        String          @id @default(cuid())
  title     String
  body      String
  tags      String          @default("[]") // JSON string contendo array de tags
  model     String?         // Ex: gpt-4o, claude-3-5-sonnet
  clientId  String?         // Opcional, vincula o prompt a um cliente
  isGlobal  Boolean         @default(false)
  folder    String?         // Subpasta opcional dentro do Obsidian
  client    Client?         @relation(fields: [clientId], references: [id], onDelete: SetNull)
  createdAt DateTime        @default(now())
  updatedAt DateTime        @updatedAt
  projects  ProjectPrompt[]
}

model ProjectPrompt {
  projectId String
  promptId  String
  project   Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  prompt    Prompt  @relation(fields: [promptId], references: [id], onDelete: Cascade)

  @@id([projectId, promptId])
}
```

---

## 2. Origem dos Prompts (Sincronização com Obsidian)

Os prompts podem ser gerenciados na interface do Cockpit ou ser lidos a partir de arquivos `.md` estruturados no vault do Obsidian local (processado via `vault-sync.ts`). A estrutura de diretórios define se o prompt é **Global** ou de **Cliente**:

### Prompts Globais
- **Localização no Vault**: `/global-prompts/` (ou qualquer subpasta dentro dele).
- **Mapeamento**:
  - `isGlobal` é definido como `true`.
  - `clientId` é definido como `null`.
  - Estão disponíveis para qualquer projeto de qualquer cliente cadastrado.

### Prompts de Cliente
- **Localização no Vault**: `/<client-slug>/Prompts/` (ou qualquer subpasta dentro dele).
- **Mapeamento**:
  - `isGlobal` é definido como `false`.
  - `clientId` é associado ao ID do cliente correspondente ao slug da pasta raiz.
  - Estão disponíveis para vinculação **apenas** nos projetos pertencentes a esse mesmo cliente.

> [!NOTE]
> Sincronizar o vault exclui do banco de dados os prompts originais (globais ou de clientes) que foram apagados no Obsidian para manter a consistência. Contudo, as cópias vinculadas a projetos permanecem intactas (ver seção abaixo).

---

## 3. Fluxo de Vínculo e Isolamento de Projetos

Para permitir que cada projeto personalize seus prompts sem interferir nos templates originais ou em outros projetos, o Cockpit utiliza um modelo de **Cópia na Vinculação**:

```mermaid
graph TD
    A[Template Original: Prompt Global ou de Cliente] -->|Vincular ao Projeto| B(Criar Cópia do Prompt no Banco)
    B -->|ID: original-id-project-id| C[Registrar Cópia]
    C -->|Relacionamento| D[Criar registro em ProjectPrompt]
    E[Edições no Projeto] -->|Afeta apenas| C
```

1. **Geração de Cópia**: Ao vincular o prompt (por exemplo, `meu-prompt`) ao projeto `projeto-alpha`, o sistema gera uma nova linha na tabela `Prompt` com o ID `meu-prompt-projeto-alpha`, `isGlobal: false` e associa a `clientId` do projeto.
2. **Registro de Associação**: É inserida uma linha na tabela `ProjectPrompt` conectando a cópia ao projeto.
3. **Isolamento de Edição**: Quando o usuário clica em "Editar" a partir de um projeto, a alteração é feita diretamente sobre a cópia (`meu-prompt-projeto-alpha`). O template original permanece inalterado e pronto para ser reutilizado.

---

## 4. Endpoints de API Relacionados

### `GET /api/prompts?clientId={id}`
- Retorna os prompts disponíveis para o usuário.
- Se o parâmetro `clientId` for informado, retorna todos os prompts globais (`isGlobal: true`) **e** os prompts específicos daquele cliente. Caso contrário, retorna apenas os globais.

### `GET /api/projects/{projectId}/prompts`
- Retorna os prompts que já estão vinculados àquele projeto específico.

### `POST /api/projects/{projectId}/prompts`
- Vincula um prompt existente ao projeto.
- Corpo da requisição: `{ promptId: "id-do-prompt-original" }`.
- Cria a cópia do prompt e insere a relação na tabela `ProjectPrompt`.

### `PUT /api/prompts/{promptCopyId}`
- Atualiza as informações (título, corpo, tags, modelo) de um prompt (geralmente uma cópia vinculada a projeto).
