# Configuração do Google OAuth & Calendário

Este guia fornece o passo a passo completo para configurar as credenciais do Google OAuth necessárias para o login de usuário e sincronização com o Google Calendar no **KDG Labs Cockpit**, tanto para testes locais (`localhost`) quanto para produção na Vercel (`https://kdg-labs-cockpit.vercel.com`).

---

## 🚀 Visão Geral

O KDG Labs Cockpit utiliza o **NextAuth v5** com banco de dados SQLite (em desenvolvimento) e PostgreSQL (em produção) para autenticar o administrador. O mesmo login de administrador com escopo estendido é usado para ler/escrever eventos no Google Calendar.

Para que tudo funcione, precisamos configurar:
1. **Google Calendar API** habilitada no Google Cloud.
2. **Tela de Consentimento OAuth (OAuth Consent Screen)** com usuários de teste permitidos.
3. **Credenciais do Cliente OAuth 2.0** com as URIs de redirecionamento corretas.
4. **Variáveis de Ambiente** configuradas localmente e na Vercel.

---

## 🛠️ Passo a Passo de Configuração no Google Cloud

### Passo 1: Criar um Projeto no Google Cloud Console
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/).
2. Faça login com a conta Google que deseja usar.
3. No topo esquerdo, clique no seletor de projetos e escolha **New Project** (Novo Projeto).
4. Nomeie o projeto como `kdg-labs-cockpit` e clique em **Create** (Criar).

---

### Passo 2: Habilitar a API do Google Calendar
1. No menu lateral esquerdo do Google Cloud Console, vá em **APIs & Services** (APIs e Serviços) > **Library** (Biblioteca).
2. Pesquise por `Google Calendar API`.
3. Clique no resultado retornado e depois no botão **Enable** (Ativar).

---

### Passo 3: Configurar a Tela de Consentimento (OAuth Consent Screen)
Como o aplicativo é para uso pessoal/administrativo de um único usuário (`ALLOWED_EMAIL`), ele não precisa passar pela verificação formal do Google, contanto que configuremos a tela de consentimento como "Testing" e declaremos o e-mail de teste.

1. No menu lateral esquerdo, selecione **APIs & Services** > **OAuth consent screen** (Tela de consentimento OAuth).
2. Escolha o tipo de usuário (**User Type**): **External** (Externo).
3. Clique em **Create** (Criar).
4. Preencha as informações obrigatórias da primeira tela:
   - **App name**: `KDG Labs Cockpit`
   - **User support email**: Selecione o seu e-mail da lista.
   - **Developer contact information**: Seu endereço de e-mail.
5. Clique em **Save and Continue** (Salvar e Continuar).
6. **Scopes (Escopos)**:
   - O aplicativo necessita ler o e-mail e gerenciar o calendário do usuário.
   - Clique em **Add or Remove Scopes** (Adicionar ou Remover Escopos).
   - Adicione os seguintes escopos da lista (ou pesquise-os):
     - `.../auth/userinfo.email` (E-mail da conta do usuário)
     - `.../auth/userinfo.profile` (Perfil básico do usuário)
     - `openid` (Autenticação do usuário)
     - `https://www.googleapis.com/auth/calendar` (Gerenciar calendários do usuário - escopo vindo da API do Calendar)
   - Clique em **Update** (Atualizar) e depois em **Save and Continue**.
7. **Test Users (Usuários de teste)**:
   - **CRÍTICO:** Como o app está em modo de testes, apenas contas cadastradas aqui conseguirão fazer login.
   - Clique em **Add Users** (Adicionar usuários) e informe seu e-mail administrativo:
     - Exemplo: `carlos.cadilhe@gmail.com`
   - Clique em **Add** / **Save** e prossiga até o final para salvar a tela de consentimento.

---

### Passo 4: Criar Credenciais OAuth 2.0
1. No menu lateral esquerdo, vá em **APIs & Services** > **Credentials** (Credenciais).
2. Clique no botão **Create Credentials** (Criar credenciais) no topo e selecione **OAuth client ID** (ID do cliente OAuth).
3. Selecione **Application type** (Tipo de aplicativo): **Web application** (Aplicativo da Web).
4. Nomeie como `KDG Labs Cockpit Web Client`.
5. Configure as seções de redirecionamento:

#### A. Authorized JavaScript origins (Origens JavaScript autorizadas)
Estas são as URLs raiz da sua aplicação:
- Para desenvolvimento local: `http://localhost:3000`
- Para produção na Vercel: `https://kdg-labs-cockpit.vercel.com`

#### B. Authorized redirect URIs (URIs de redirecionamento autorizadas)
Estas são as rotas específicas configuradas no NextAuth da aplicação para processar a autenticação. É obrigatório configurar ambas:

- **Desenvolvimento Local:**
  - `http://localhost:3000/api/auth/callback/google`

- **Produção (Vercel):**
  - `https://kdg-labs-cockpit.vercel.com/api/auth/callback/google`

6. Clique em **Create** (Criar).
7. Uma janela pop-up exibirá o seu **Client ID** e **Client Secret**. Copie-os imediatamente (vamos usá-los no próximo passo).

---

## 🔑 Configuração das Variáveis de Ambiente

As credenciais obtidas devem ser inseridas no arquivo `.env` (para desenvolvimento local) e nas configurações de variáveis de ambiente do projeto na Vercel (para produção).

### Variáveis Obrigatórias:

```env
# E-mail administrativo autorizado a acessar o cockpit
ALLOWED_EMAIL="carlos.cadilhe@gmail.com"

# Google OAuth Credentials (utilizadas pelo NextAuth)
AUTH_GOOGLE_ID="COLE_AQUI_O_CLIENT_ID"
AUTH_GOOGLE_SECRET="COLE_AQUI_O_CLIENT_SECRET"

# Google Calendar API (utilizadas na integração do lado do servidor)
# Devem ser preenchidas com os mesmos valores acima
GOOGLE_CLIENT_ID="COLE_AQUI_O_CLIENT_ID"
GOOGLE_CLIENT_SECRET="COLE_AQUI_O_CLIENT_SECRET"
```

---

## 🧪 Validando a Configuração

### Em Ambiente Local:
1. Inicie a aplicação localmente:
   ```bash
   npm run dev
   ```
2. Acesse `http://localhost:3000/login` e tente fazer login usando o botão "Entrar com Google".
3. Use a conta de e-mail declarada em `ALLOWED_EMAIL` e cadastrada em **Test Users**.
4. Conceda as permissões adicionais (incluindo acesso ao Google Calendar) na tela de consentimento que abrir.

### Em Produção (Vercel):
1. Acesse o painel da Vercel para o seu projeto `kdg-labs-cockpit`.
2. Vá em **Settings** > **Environment Variables** e cadastre as variáveis listadas acima com seus respectivos valores.
3. Efetue um novo deploy para carregar as alterações.
4. Acesse `https://kdg-labs-cockpit.vercel.com/login` e faça o login seguro.
