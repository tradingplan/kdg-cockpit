# Gestão de Arquivos no Cloud Drive

O Cockpit Base utiliza uma arquitetura de armazenamento desacoplada baseada no padrão de projeto **Adapter**. Toda a gestão de arquivos é feita na nuvem do cliente.

---

## 📂 1. Estrutura de Pastas Automática

Sempre que um novo **Cliente** ou **Projeto** é cadastrado no painel, o sistema cria automaticamente a seguinte árvore de diretórios no provedor de armazenamento ativo (Google Drive, Dropbox, OneDrive ou Pasta Local):

```text
/Clientes
├── /<Nome do Cliente>
│   ├── /Documentos
│   │   ├── Propostas
│   │   ├── Contratos
│   │   ├── Reuniões
│   │   └── Notas
│   ├── /Links Úteis
│   └── /<Nome do Projeto A>
│       ├── Briefing
│       ├── Documentação
│       ├── Reuniões
│       └── Notas
```

---

## 🔒 2. Controle de Acesso (RBAC)

O explorador de arquivos respeita a regra de multi-tenancy e funções do usuário (Roles):

- **ADMIN / MANAGER**: Possuem acesso total a todas as pastas. Podem criar diretórios, fazer upload de novos arquivos, apagar arquivos e gerar links de compartilhamento.
- **CLIENT (Cliente)**: Quando um usuário do tipo cliente faz login, ele é direcionado automaticamente apenas para a pasta associada ao seu `clientId`.
  - O cliente **não consegue visualizar** arquivos de outros clientes.
  - Ele pode visualizar, fazer download e upload de novos arquivos na sua própria pasta.
  - O botão de **Excluir** fica ocultado para garantir a integridade dos dados da nuvem.

---

## 🔗 3. Compartilhamento de Arquivos

Para enviar links de arquivos a terceiros:
1. No painel **Cloud Drive**, navegue até o arquivo desejado.
2. Clique no ícone de **Copiar Link** (ícone de prancheta/cópia) ao lado do arquivo.
3. O link de visualização oficial gerado pela nuvem (ex: Google Drive, Dropbox) será copiado diretamente para a área de transferência do seu computador.
