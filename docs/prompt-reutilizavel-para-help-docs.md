# Solicitação de Implementação: Central de Ajuda integrada com Markdown (help-docs)

Preciso implementar uma Central de Ajuda neste projeto. O objetivo é ler arquivos Markdown (.md) de uma pasta local e renderizá-los dinamicamente em uma rota de ajuda, adicionando também um link de acesso na nossa Sidebar principal.

## 🛠️ Contexto do Projeto
* **Framework:** Next.js (App Router, sob a pasta `src/app`)
* **Linguagem:** TypeScript
* **Estilização:** Tailwind CSS (estilo Shadcn UI instalado)
* **Origem dos Documentos:** Diretório raiz `/help-docs` (contendo arquivos `.md` como `Cloudflare-R3.md`)

## 🎯 Requisitos da Implementação

### 1. Leitura e Processamento dos Arquivos Markdown (.md)
* Crie um utilitário (ex: em `src/lib/help.ts`) para ler o diretório `/help-docs`.
* O utilitário deve ser capaz de:
  * Listar todos os arquivos `.md` disponíveis para gerar um menu/lista de navegação.
  * Ler o conteúdo de um arquivo `.md` específico com base no seu nome (slug).
  * (Opcional) Fazer o parse de frontmatter (metadados como título, descrição) se disponíveis no arquivo `.md`.

### 2. Rota de Central de Ajuda (`src/app/help` ou similar)
* Crie as rotas necessárias para a central de ajuda:
  * Rota principal (ex: `/help` ou `/help/[slug]`):
    * Deve apresentar uma barra lateral de navegação interna listando os tópicos de ajuda disponíveis.
    * Deve carregar e renderizar o conteúdo do arquivo `.md` correspondente usando uma biblioteca leve como `react-markdown` ou convertendo markdown para HTML no servidor (Server Component) para máxima performance.
    * Use a classe `prose` do Tailwind CSS (se `@tailwindcss/typography` estiver instalado) ou crie estilos consistentes para cabeçalhos, listas, links e blocos de código do Markdown respeitando o design system atual.

### 3. Integração com a Sidebar Principal
* Identifique o componente da Sidebar do Cockpit (geralmente sob `src/components/` ou `src/app/`) e adicione um novo link chamado "Ajuda" (ou ícone correspondente) apontando para `/help` ou para o primeiro artigo da pasta.
* Certifique-se de que o estado ativo do link funcione corretamente ao navegar nas páginas de ajuda.

### 4. Estilo & UI/UX
* O design deve ser limpo, moderno e responsivo, adaptando-se perfeitamente aos temas dark/light do Cockpit.
* Os arquivos `.md` devem ser renderizados de forma legível (tipografia agradável, bom espaçamento, realce de blocos de código se houver).

## 🚀 O que você deve entregar:
1. Os novos arquivos de rotas e utilitários criados.
2. A modificação realizada no componente da Sidebar.
3. Instruções de dependências novas que precisam ser instaladas (ex: `gray-matter`, `react-markdown` ou `@tailwindcss/typography`).