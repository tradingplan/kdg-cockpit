# Verificação do Aplicativo no Google (OAuth Verification)

Este guia descreve os requisitos, etapas e recomendações para lidar com a tela de aviso de verificação do Google ("Este app não foi verificado pelo Google") e como submeter o **KDG Labs Cockpit** para análise oficial, caso seja necessário.

---

## 🌓 Escolhendo o Melhor Caminho

Como o Cockpit é uma ferramenta de uso pessoal/administrativo de único usuário, existem duas formas de gerenciar o acesso:

### Opção A: Manter em Modo de Teste (Recomendado)
Se o cockpit for utilizado apenas por você e colaboradores diretos (limite de até 100 e-mails), **não há necessidade de passar pelo processo de homologação do Google**.

* **Como funciona:** O aplicativo permanece no status **"Testing"** (Em testes) dentro do Google Cloud Console.
* **Usuários autorizados:** Apenas os e-mails listados em **Test Users** na tela de consentimento conseguirão autenticar.
* **Tela de aviso:** No primeiro login, o Google exibirá um aviso de "App não verificado". Para prosseguir, o usuário clica em **Avançado (Advanced)** e depois em **Ir para KDG Labs Cockpit (inseguro)**.
* **Vantagem:** Sem burocracia, sem custos e ativação imediata.

### Opção B: Verificação Oficial do Google
Necessário se você deseja liberar o login para clientes finais sem restrição de e-mails de teste e remover o aviso de "App não verificado".

---

## 🛠️ Passo a Passo para a Verificação Oficial (Opção B)

A integração do Google Calendar utiliza o escopo `https://www.googleapis.com/auth/calendar`, classificado pelo Google como **Escopo Sensível (Sensitive Scope)**. Isso exige uma validação por parte da equipe de segurança deles.

### Passo 1: Pré-requisitos Técnicos e Legais
Antes de solicitar a verificação, certifique-se de que possui:
1. **Domínio Próprio e Público:** O cockpit deve estar rodando sob HTTPS em um domínio público (ex: `https://kdg-labs-cockpit.vercel.com`).
2. **Propriedade do Domínio no Search Console:** Você deve validar que é proprietário do domínio no [Google Search Console](https://search.google.com/search-console) usando a mesma conta Google administradora do projeto no Cloud Console.
3. **Página de Política de Privacidade:** Publique uma página web (acessível publicamente no seu domínio) descrevendo a sua política de privacidade. O texto deve declarar de forma clara que:
   - Os dados coletados (e-mail, perfil e calendário) são usados estritamente para o funcionamento do painel interno do usuário.
   - Nenhuma informação pessoal ou de agenda é compartilhada com terceiros.
4. **Página de Termos de Serviço (Recomendado):** Um documento simples descrevendo as regras de uso do sistema.

---

### Passo 2: Preparação da Tela de Consentimento no Console
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/).
2. Vá em **APIs & Services > OAuth consent screen**.
3. Altere o status do aplicativo de **Testing** para **In Production** clicando em **Publish App**.
4. Clique em **Prepare for verification** (Preparar para verificação) e preencha:
   - Os links para a **Política de Privacidade** e **Termos de Serviço**.
   - As origens e URLs de redirecionamento autorizadas do domínio de produção.
   - Justificativa do uso dos escopos: explique detalhadamente que o aplicativo necessita do escopo do Google Calendar exclusivamente para permitir que o usuário gerencie e visualize os eventos de seus projetos de conteúdo diretamente no dashboard.

---

### Passo 3: Gravação do Vídeo de Demonstração (Obrigatório)
Como parte do processo de revisão de escopos sensíveis, o Google exige o envio de um link de vídeo (pode ser carregado como "Não Listado" no YouTube) demonstrando o fluxo do app.

**O vídeo deve conter obrigatoriamente:**
1. **Exibição da URL com Client ID:** No início do vídeo, você deve iniciar o login com o Google no app e dar zoom/mostrar a barra de endereços do navegador. É necessário que apareça claramente o parâmetro `client_id` na URL de autenticação do Google para que eles vinculem o vídeo ao seu projeto.
2. **Fluxo de Consentimento:** Mostrar o usuário escolhendo a conta Google, a tela de consentimento listando as permissões solicitadas (perfil, e-mail e gerenciamento de calendário) e o usuário concedendo as permissões.
3. **Demonstração de Uso no App:** Mostrar o funcionamento da funcionalidade na prática. Entre na aba **Calendário** do Cockpit, crie um evento de conteúdo novo, edite-o e depois exclua-o, mostrando que a operação refletiu com sucesso na interface.

---

### Passo 4: Submissão e Acompanhamento
1. Conclua o formulário de solicitação de verificação anexando o link do vídeo.
2. A equipe do Google enviará uma notificação por e-mail (para o e-mail cadastrado como contato do desenvolvedor) em um prazo de **3 a 7 dias úteis**.
3. Responda prontamente a quaisquer questionamentos ou pedidos de ajuste enviados pela equipe do Google para evitar o cancelamento da solicitação.

## Prazo para Verificação do App
**Não existe nenhum prazo.** Você pode fazer uso pessoal do aplicativo em modo de teste indefinidamente sem precisar verificá-lo com o Google.

Aqui estão os detalhes importantes sobre o funcionamento do modo de teste sem verificação:

1. **Sem Expiração do Status**: O Google Cloud Console não impõe um prazo limite para que você publique ou verifique o aplicativo. Ele pode permanecer no status "Testing" (Em testes) para sempre.
2. **Aviso Ocasional**: A única "desvantagem" é a tela de aviso de segurança ("Este app não foi verificado...") que aparece apenas no primeiro login da conta, a qual você pode pular clicando em **Avançado > Ir para [Nome do App]**.
3. **Validade dos Tokens**: O fluxo de sincronização do Google Calendar continuará funcionando normalmente por tempo indeterminado. O refresh token (que o app usa para renovar o acesso em segundo plano) não expira sozinho, a menos que:
    - Você remova as permissões do aplicativo diretamente na página de segurança da sua Conta Google.
    - Você altere a senha da sua conta do Google (isso revoga os tokens antigos por segurança).
    - O aplicativo fique totalmente sem uso por mais de 6 meses (caso em que o token pode ser invalidado, exigindo apenas que você faça login novamente pelo painel para renová-lo).
Portanto, para o seu uso pessoal, **manter o app em modo de teste é a solução definitiva e livre de burocracias**.
