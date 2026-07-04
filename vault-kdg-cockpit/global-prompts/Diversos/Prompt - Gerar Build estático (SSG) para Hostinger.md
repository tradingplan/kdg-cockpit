---
id: 202606020117
base: "[[My Prompts (Udemy & Internet Sources).base]]"

---
Copie e cole o bloco abaixo em uma nova conversa do Lovable (ou em qualquer agente com acesso ao terminal do projeto) sempre que quiser produzir o pacote estático pronto para subir no **File Manager / hPanel da Hostinger** (pasta `public_html`).

> Contexto: este projeto é **TanStack Start v1 + React 19 + Vite 7**, configurado para rodar em Cloudflare Workers (SSR). Para hospedar como site estático na Hostinger precisamos **pré-renderizar todas as rotas para HTML** (SSG) e gerar apenas assets estáticos — sem servidor Node nem Workers.

---

## **📋 PROMPT (copie tudo abaixo desta linha)**

Gere um **build estático pré-renderizado (SSG)** desta aplicação TanStack Start para hospedagem na **Hostinger** (servidor Apache, site 100% estático em `public_html`). Siga rigorosamente os passos abaixo e **não pule nenhum**.

### **Restrições**

- **Não** alterar a arquitetura SSR de Cloudflare Workers em produção do Lovable. Todo o trabalho deve ficar isolado em scripts e arquivos de build paralelos.
- **Não** remover `wrangler.jsonc`, `vite.config.ts` atual, nem o plugin `@lovable.dev/vite-tanstack-config`.
- O resultado final deve ser uma pasta `dist-static/` contendo apenas HTML, CSS, JS e assets — pronta para arrastar para `public_html` da Hostinger.
- Cada rota do TanStack Router precisa virar um arquivo `index.html` próprio (`/index.html`, `/sobre/index.html`, `/areas/index.html`, `/metodologia/index.html`, `/contato/index.html`), preservando os `<title>`, `<meta>` e Open Graph definidos em cada rota.
- Imagens importadas via `src/assets/*` precisam ser empacotadas com hash e referenciadas corretamente nos HTMLs gerados.
- Links internos devem continuar funcionando após refresh em qualquer URL profunda. Adicionar um `.htaccess` na raiz do build com fallback para `index.html` (cobrindo o caso de a Hostinger não encontrar o `index.html` da subpasta) e regras de cache para assets com hash.

### **Passos a executar**

1. **Adicionar dependências de build estático** (sem mexer nas existentes):
    - `vite` já está instalado.
    - Instalar `@tanstack/router-cli` se ainda não estiver, e `happy-dom` ou `linkedom` para renderizar React no Node sem navegador.
    - Instalar `react-dom/server` (já vem com `react-dom`).
2. **Criar **`**scripts/build-static.mjs**` que:
    - Roda `vite build` com uma config dedicada (`vite.static.config.ts`) que **não usa** o plugin Cloudflare nem o entry de servidor do TanStack Start — apenas o plugin `@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-tsconfig-paths` e `@tanstack/router-plugin/vite` em modo SPA, com `base: './'` para caminhos relativos (compatível com Hostinger em subdiretórios).
    - Após o build SPA, importa o `routeTree.gen.ts`, instancia o router em memory history para cada rota da lista `['/', '/sobre', '/areas', '/metodologia', '/contato']`, renderiza com `renderToString` envolvido por `<RouterProvider>`, e injeta o HTML + `<HeadContent>` (title/meta) dentro do template `dist-static/index.html` gerado pelo Vite.
    - Salva cada rota como `dist-static/<rota>/index.html` (a raiz fica em `dist-static/index.html`).
    - Escreve `dist-static/.htaccess` com:
```plain text
RewriteEngine On
RewriteBase /
RewriteRule ^index\.html$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]

<IfModule mod_headers.c>
  <FilesMatch "\.(js|css|woff2?|jpg|jpeg|png|webp|svg|ico)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
```
3. **Adicionar script no **`**package.json**`:
```json
"build:static": "node scripts/build-static.mjs"
```
4. **Executar **`**npm run build:static**` (ou `bun run build:static`) e verificar:
    - `dist-static/index.html` existe e tem o conteúdo da home renderizado (não apenas `<div id="root"></div>` vazio).
    - `dist-static/sobre/index.html`, `dist-static/areas/index.html`, `dist-static/metodologia/index.html` e `dist-static/contato/index.html` existem, cada um com seu `<title>` e `<meta description>` corretos.
    - `dist-static/assets/` contém os JS/CSS com hash.
    - `dist-static/.htaccess` existe.
    - Abrir um dos HTMLs com `cat` e confirmar que os caminhos para `assets/` são **relativos** (`./assets/...` ou `/assets/...`, sem domínio `lovable.app`).
5. **Validar localmente** servindo a pasta com:
```bash
npx serve dist-static -p 4173
```
E confirmar que `/`, `/sobre`, `/areas`, `/metodologia` e `/contato` carregam ao acessar diretamente a URL (não apenas via navegação client-side).
6. **Empacotar para upload**:
```bash
cd dist-static && zip -r ../mamute-hostinger.zip . && cd ..
```
Mover o ZIP para `/mnt/documents/mamute-hostinger.zip` e emitir:
```plain text
<presentation-artifact path="mamute-hostinger.zip" mime_type="application/zip"></presentation-artifact>
```

### **Tratamento de erros comuns**

- Se `import.meta.env.SSR` causar comportamento indesejado durante a pré-renderização, adicionar `define: { 'import.meta.env.SSR': 'false' }` no `vite.static.config.ts`.
- Se algum componente usar `window`/`document` no render inicial, envolver com guard `typeof window !== 'undefined'` ou mover para `useEffect`.
- Se o `routeTree.gen.ts` não estiver atualizado, rodar `vite build` uma vez antes do script para forçar a regeneração pelo plugin do TanStack Router.

### **Entrega final**

Ao terminar, responder com:

7. Caminho do ZIP gerado.
8. Instruções de upload na Hostinger:
    - hPanel → **Gerenciador de Arquivos** → `public_html` → **excluir** o conteúdo atual (se houver) → **Upload** do ZIP → **Extrair**.
    - Garantir que `index.html` e `.htaccess` fiquem **diretamente** dentro de `public_html`, não em uma subpasta.
9. Lembrete: para futuras atualizações, basta rodar `npm run build:static` novamente e re-enviar o ZIP.

---

## **💡 Notas**

- Este prompt **não modifica** a versão SSR que roda no preview do Lovable — ele apenas adiciona um pipeline paralelo para gerar o estático.
- Se você adicionar novas rotas em `src/routes/`, atualize o array de rotas dentro de `scripts/build-static.mjs` antes de rodar de novo.
- Para domínio próprio na Hostinger, configure o domínio normalmente no hPanel apontando para `public_html`. Não precisa de Node.js nem de plano com SSR.