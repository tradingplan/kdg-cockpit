Crie uma landing page estática para Yachtmaster Offshore, a ser hospedada em /lp/yachtmaster-v2/ dentro de uma pasta `public_html` que contém um WordPress na raiz.

## Stack
- Vite + React + TypeScript (sem SSR)
- Tailwind v4 com tokens semânticos HSL em src/index.css (sem cores hardcoded)
- shadcn/ui sob demanda
- lucide-react para ícones
- Imagens importadas via ES6 (import hero from '@/assets/hero.jpg')

## Identidade visual
- Logo: [anexar arquivo]
- Favicon: [anexar arquivo]
- Logos de parceiros: [anexar arquivos, se houver]
- Paleta e Tipografia: [anexar arquivo]
- Tipografia via <link> no index.html]

## Conteúdo
[COLE O CONTEÚDO AQUI]



- CTA principal: botão WhatsApp → https://wa.me/5512991798966?text=[MENSAGEM_URLENCODED]

https://wa.me/5512991798966?text=Ol%C3%A1!%20Gostaria%20de%20mais%20informa%C3%A7%C3%B5es%20sobre%20o%20treinamento%20de%20Yachtmaster%C2%A0Offshore

- Sem formulários de lead (apenas WhatsApp), salvo pedido contrário

## Tracking (GTM compartilhado)
- GTM ID fixo do projeto (mesmo para todas as LPs em /lp/): GTM-MPH2SRH5
- Injete no index.html:
  - <script> do GTM no <head>, logo após <title>
  - <noscript><iframe> do GTM logo após a abertura do <body>
- NÃO instalar Meta Pixel nem GA4 direto no código — disparados via tags dentro do GTM.
- No boot da LP, identifique a landing no dataLayer:
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ landing: 'yachtmaster-v2' });
- Dispare eventos padrão via dataLayer (sempre incluir { landing: 'yachtmaster-v2' }):
  - cta_whatsapp_click — { location: 'hero' | 'pricing' | 'footer' }
  - form_submit — se houver formulário
  - scroll_75 — usuário rolou 75% da página
  - video_play — se houver vídeo
- Listar no README os eventos disparados, para configurar as tags no GTM uma única vez.

## SEO
- <title> e <meta description> únicos
- og:title, og:description, og:image, twitter:card
- Favicon configurado
- Alt text em todas as imagens
- Single H1, HTML semântico

## Build & deploy
- Comando: npx vite build --base=/lp/yachtmaster-v2/
- Incluir .htaccess no dist com:
  RewriteEngine On
  RewriteBase /lp/yachtmaster-v2/
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /lp/yachtmaster-v2/index.html [L]
  # Cache de assets
  <FilesMatch "\.(js|css|jpg|jpeg|png|webp|svg|woff2)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
- Empacotar conteúdo de dist/ (não a pasta dist em si) como yachtmaster-v2-build.zip em /mnt/documents/

## Checklist automático antes de entregar
- index.html referencia assets como /lp/yachtmaster-v2/assets/...
- GTM presente no <head> e <noscript> no <body>
- dataLayer.push({ landing: 'yachtmaster-v2' }) no boot
- .htaccess incluído no ZIP com RewriteBase /lp/yachtmaster-v2/
- Imagens importadas via ES6 aparecem em dist/assets/
- Nenhum caminho começa com ./ ou ../
