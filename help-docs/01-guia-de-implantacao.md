# Guia de Implantação e Configuração

Este guia descreve o processo passo a passo para configurar, integrar e implantar o **Cockpit Base** para novos clientes.

---

## 🔑 1. Configurando o E-mail e Senha do Administrador

Tanto o e-mail autorizado quanto a senha administrativa são definidos nas variáveis de ambiente do arquivo `.env`.

### Como alterar o e-mail do administrador:
Altere o valor da variável `ALLOWED_EMAIL` para o e-mail do seu cliente final:
`ALLOWED_EMAIL="email-do-cliente@dominio.com"`

### Como alterar a senha do administrador:
Para segurança, a senha é armazenada no `.env` como um hash **SHA-256**.
1. Execute o comando abaixo no terminal da raiz do projeto:
   `node -e "console.log(require('crypto').createHash('sha256').update('sua_nova_senha_aqui').digest('hex'))"`
2. Copie o hash de 64 caracteres impresso.
3. Configure a variável `ADMIN_PASSWORD_HASH` no `.env`:
   `ADMIN_PASSWORD_HASH="hash_gerado"`

---

## 🛢️ 2. Configurando o Banco de Dados no Neon.tech

O **Neon** fornece bancos de dados PostgreSQL serverless de alta performance.

1. Acesse [Neon.tech](https://neon.tech) e crie uma conta.
2. Crie um novo projeto (ex: `cockpit-cliente-abc`).
3. Copie a URI de conexão (certifique-se de usar a opção **Pooled**).
4. No arquivo `.env`, substitua o valor de `DATABASE_URL` pela string de conexão.
5. No terminal, execute as migrações do Prisma:
   `npx prisma migrate dev --name init_storage_migration`

---

## 🌐 3. Configurando Integrações de Armazenamento na Nuvem

### 🔷 A. Google Cloud (Login, Calendar e Google Drive)
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/).
2. Crie um novo projeto e ative a **Tela de consentimento OAuth**.
3. Adicione os escopos: `openid`, `email`, `profile`, `calendar` e `drive`.
4. Em **Usuários de teste**, adicione o e-mail administrativo.
5. Crie um **ID do cliente OAuth** para Aplicativo da Web.
6. Adicione as URIs de redirecionamento:
   - `https://seu-dominio.com/api/auth/callback/google`
   - `https://seu-dominio.com/api/storage/callback`
7. Salve as credenciais no `.env`:
   `AUTH_GOOGLE_ID="id"`
   `AUTH_GOOGLE_SECRET="segredo"`

### 📥 B. Dropbox (API Scoped)
1. Acesse o [Dropbox App Console](https://www.dropbox.com/developers/apps).
2. Crie um app com acesso **Scoped access** e **Full Dropbox**.
3. Na aba **Permissions**, marque: `files.metadata.write`, `files.metadata.read`, `files.content.write`, `files.content.read`, `sharing.write` e `sharing.read`.
4. Em **Redirect URIs**, adicione: `https://seu-dominio.com/api/storage/callback`.
5. Salve as credenciais no `.env`:
   `STORAGE_DROPBOX_CLIENT_ID="app_key"`
   `STORAGE_DROPBOX_CLIENT_SECRET="app_secret"`

### ☁️ C. OneDrive / Microsoft Graph
1. Acesse o [Portal do Azure](https://portal.azure.com/).
2. Vá em **Registros de aplicativo** > **Novo registro** (Multilocatário).
3. Adicione a URI de redirecionamento: `https://seu-dominio.com/api/storage/callback`.
4. Crie um **Segredo do cliente** e copie o valor gerado.
5. Em **Permissões de APIs**, adicione as permissões delegadas do Microsoft Graph: `Files.ReadWrite`, `Files.ReadWrite.All`, `User.Read` e `offline_access`.
6. Salve as credenciais no `.env`:
   `STORAGE_ONEDRIVE_CLIENT_ID="client_id"`
   `STORAGE_ONEDRIVE_CLIENT_SECRET="secret"`
