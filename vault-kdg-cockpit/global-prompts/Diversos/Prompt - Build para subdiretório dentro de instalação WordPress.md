---
tags:
  - lovable
id: 202606020115
base: "[[My Prompts (Udemy & Internet Sources).base]]"
URL: https://docs.lovable.dev/prompting/prompting-one

---
Aqui está um prompt reutilizável que você pode colar em qualquer projeto Lovable:

---

**PROMPT — Build para subdiretório dentro de instalação WordPress**

> Gere um build de produção desta aplicação React/Vite para ser hospedado em um **subdiretório** dentro da raiz de um site WordPress, sem exigir qualquer alteração no `.htaccess` do WordPress na raiz.
> **Regras obrigatórias:**
>
> 1. **Subdiretório**: pergunte-me o nome do subdiretório (ex: `en`, `app`, `pt`) **somente na primeira vez**. Memorize a resposta em `mem://deploy/subdirectory` e reutilize em todos os builds futuros deste projeto sem perguntar de novo.
> 2. **Build command**: use `npx vite build --base=//` para que todos os assets (JS, CSS, imagens, fontes) tenham caminhos absolutos corretos a partir do subdiretório.
> 3. **React Router**: garanta que `BrowserRouter` use `basename="/"` (ou `import.meta.env.BASE_URL`) para que rotas internas funcionem.
> 4. `**.htaccess**`** isolado dentro do subdiretório** (não toca no WordPress da raiz). Crie em `dist/.htaccess`:
> ```plain text
>
>   RewriteEngine On
>   RewriteBase //
>   # Não interferir em arquivos/pastas reais (assets do build)
>   RewriteCond %{REQUEST_FILENAME} -f [OR]
>   RewriteCond %{REQUEST_FILENAME} -d
>   RewriteRule ^ - [L]
>   # SPA fallback — só dentro deste subdiretório
>   RewriteRule ^ index.html [L]
>
>
> # Cache de assets versionados
>
>   ExpiresActive On
>   ExpiresByType text/css "access plus 1 year"
>   ExpiresByType application/javascript "access plus 1 year"
>   ExpiresByType image/jpeg "access plus 1 year"
>   ExpiresByType image/png "access plus 1 year"
>   ExpiresByType image/webp "access plus 1 year"
>   ExpiresByType image/svg+xml "access plus 1 year"
>   ExpiresByType font/woff2 "access plus 1 year"
> ```
> Esse `.htaccess` herda e **sobrescreve** as regras do WordPress apenas dentro do subdiretório — a raiz continua intocada.
> 5. **Empacotamento**: zipe o conteúdo de `dist/` (não a pasta `dist` em si — os arquivos vão direto para dentro de `//` no servidor) como `build.zip` em `/mnt/documents/` e me entregue via ``.
> 6. **Checklist automático antes de entregar** (sem me perguntar):
>     - `index.html` referencia assets como `//assets/...`
>     - `.htaccess` está incluído no ZIP
>     - Imagens importadas via ES6 (ex: hero, services) aparecem em `dist/assets/`
>     - Nenhum caminho começa com `./` ou `../`
> 7. **Resposta final**: uma frase confirmando o build + o ZIP. Não repita instruções de upload a menos que eu pergunte.

---

Cole isso uma vez por projeto. Depois basta dizer **"gere novo build"** que eu reutilizo o subdiretório memorizado e sigo todas as regras.

Prompt reutilizável entregue acima — copie e cole em qualquer projeto Lovable.

Memorizar subdiretório 'en' deste projeto
Gerar novo build com o prompt