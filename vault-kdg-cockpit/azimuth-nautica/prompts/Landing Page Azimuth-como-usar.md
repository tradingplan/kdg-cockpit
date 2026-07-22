Como usar o prompt reutilizável de landing page

1. Preparação (antes de abrir o Lovable)

Reúna os materiais:
- Logotipo principal (PNG/SVG, fundo transparente de preferência)
- Favicon (PNG 512×512 ou SVG)
- Logos de parceiros/certificadoras (opcional)
- Imagens de hero/seções (opcional — senão geramos com IA)
- Textos: nome do produto, headline, subheadline, bullets de benefícios, FAQ, depoimentos
- Contato: número de WhatsApp (formato internacional, ex: `5511999999999`)
- IDs de tracking: Meta Pixel ID e GA4 Measurement ID (se houver)
- Slug do subdiretório: nome curto da pasta dentro de `/lp/` (ex: `yachtmaster`, `deckhand`)
- Paleta de cores da marca (3–5 hex) ou peça para sugerirem

2. Criar o projeto

1. No Lovable, clique em New Project → comece em branco.
2. Cole o prompt reutilizável no primeiro chat, preenchendo os campos `[ENTRE COLCHETES]`:
   - `[NOME DO PRODUTO]`, `[SLUG]`, `[HEADLINE]`, `[WHATSAPP]`, `[PIXEL_ID]`, `[GA_ID]`, paleta, etc.
3. Anexe os arquivos (logo, favicon, parceiros, imagens) usando o botão de upload do chat antes de enviar.

3. Iteração

Após o primeiro build, peça ajustes pontuais:
- "Troque a cor primária para `#0A2540`"
- "Adicione uma seção de FAQ com estas perguntas: …"
- "Substitua a imagem do hero por esta" (anexe)
- "Mude o CTA do WhatsApp para abrir mensagem pré-preenchida `Olá, quero saber mais sobre X`"

Revise no preview à direita a cada mudança.

4. Gerar o build para WordPress

Quando estiver aprovada, envie:

> Gere o build de produção para `/lp/[SLUG]/` e me entregue o ZIP.

A IA vai:
- Rodar `vite build --base=/lp/[SLUG]/`
- Incluir `.htaccess` com `RewriteBase /lp/[SLUG]/` e fallback SPA
- Empacotar tudo como `[SLUG]-build.zip` em `/mnt/documents/`
- Entregar o arquivo via artifact

5. Deploy no WordPress

1. Acesse o servidor via FTP/cPanel/File Manager.
2. Vá em `public_html/lp/` (crie a pasta `lp` se não existir).
3. Crie a subpasta com o slug: `public_html/lp/[SLUG]/`.
4. Extraia o conteúdo do ZIP dentro dessa pasta (não a pasta inteira — apenas o conteúdo: `index.html`, `assets/`, `.htaccess`).
5. Acesse `https://seusite.com/lp/[SLUG]/` para conferir.

> ⚠️ Garanta que o AllowOverride está ativo no Apache (geralmente já está em hosts compartilhados com WordPress). Sem isso, o `.htaccess` é ignorado.

6. Próximas landing pages

Para criar `lp/deckhand`, `lp/hospitality`, etc.:
- Crie um novo projeto Lovable (um por landing) ou remixe este
- Reuse o mesmo prompt, mudando só `[SLUG]`, textos e logos
- A memória `mem://deploy/subdirectory` já garante que vão todos para `/lp/<slug>/` sem perguntar de novo

Dica final

Salve o prompt preenchido (com seus valores reais) em um arquivo `.md` local — assim cada nova landing começa em 30 segundos.