# Backup do Neon Cloud e Visualização Local com PostgreSQL

Este documento serve como referência rápida para realizar o backup dos dados do banco Neon Cloud, identificar o container/imagem do Docker Desktop pertencente ao projeto e restaurar/visualizar os dados no ambiente local.

---

## 1. Identificação da Imagem Docker do Projeto

No arquivo [`docker-compose.yml`](../docker-compose.yml), a imagem do PostgreSQL definida é:

* **Imagem:** `postgres:15-alpine`
* **Nome do Container:** `kdg-labs-postgres`
* **Porta:** `5432`

Na lista de imagens do seu **Docker Desktop**, a imagem correspondente é a **`postgres`** com a tag **`15-alpine`** (Image ID `cd17e2ac9824`).

---

## 2. Como Fazer o Backup dos Dados da Neon (Cloud)

Como a Neon está utilizando o PostgreSQL versão **18.4** e o seu container local roda a versão **15**, o utilitário `pg_dump` padrão do container local falhará por incompatibilidade de versão. 

Para resolver isso, vamos subir um container temporário do **Postgres 18** (que você já possui instalado no seu Docker Desktop) apenas para extrair os dados em um formato SQL compatível:

1. **Gere o dump SQL usando o Postgres 18 temporário (salvando direto na sua pasta atual):**
   No seu terminal do Windows, rode o comando abaixo. Ele montará a pasta atual do seu projeto (`${PWD}`) e salvará o backup nela:
   ```powershell
   docker run --rm -v ${PWD}:/backup postgres:18 pg_dump "postgresql://neondb_owner:npg_uZnzY4B0wWyO@ep-frosty-brook-ac8r7pm3.sa-east-1.aws.neon.tech/neondb?sslmode=require" --clean --no-owner --no-privileges -f /backup/neon_backup.sql
   ```

---

## 3. Como Visualizar os Dados Localmente

### Passo A: Iniciar o PostgreSQL Local
O seu container `kdg-labs-postgres` (Postgres 15) já está rodando ativo (Up). Sendo assim, não é necessário fazer nada para iniciá-lo. 

*Caso precise iniciá-lo ou reiniciá-lo futuramente:*
```powershell
docker compose up -d
```

### Passo B: Restaurar o Backup no Banco Local
Como o arquivo `neon_backup.sql` foi gerado em formato texto puro compatível, vamos copiá-lo para dentro do container local e executá-lo usando o `psql`:

1. **(Recomendado) Limpe o banco local antes de importar** para evitar conflitos de registros antigos:
   ```powershell
   npx prisma db push --force-reset
   ```

2. **Copie o arquivo SQL para dentro do container local:**
   ```powershell
   docker cp ./neon_backup.sql kdg-labs-postgres:/tmp/neon_backup.sql
   ```

3. **Execute a restauração usando o psql dentro do container local:**
   ```powershell
   docker exec -it kdg-labs-postgres psql -U postgres -d kdg_labs -f /tmp/neon_backup.sql
   ```

4. **Apague os arquivos temporários:**
   * No container local:
     ```powershell
     docker exec -it kdg-labs-postgres rm /tmp/neon_backup.sql
     ```
   * Na sua máquina física (opcional, caso queira limpar o arquivo local):
     ```powershell
     Remove-Item ./neon_backup.sql
     ```

### Passo C: Configurar o Projeto para o Banco Local
Altere temporariamente as variáveis de ambiente no seu arquivo [`.env`](../.env) para utilizar a conexão local:

```env
# Conexão local com o PostgreSQL no Docker
DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/kdg_labs?schema=public"

# Conexão cloud com Neon
# DATABASE_URL="postgresql://neondb_owner:npg_uZnzY4B0wWyO@ep-frosty-brook-ac8r7pm3.sa-east-1.aws.neon.tech/neondb?sslmode=require"
```

### Passo D: Aplicativos de Visualização do Banco de Dados
Para gerenciar e visualizar os dados graficamente, use um dos clientes abaixo configurado com os dados locais:

* **Ferramentas recomendadas:**
  * **DBeaver** (Gratuito e open-source)
  * **Beekeeper Studio** ou **TablePlus** (Interface moderna e limpa)
  * **pgAdmin 4** (Ferramenta padrão do PostgreSQL)

* **Dados de Conexão Local:**
  * **Host:** `localhost` ou `127.0.0.1`
  * **Porta:** `5432`
  * **Usuário:** `postgres`
  * **Senha:** `postgrespassword`
  * **Banco de dados:** `kdg_labs`
  * **SSL Mode:** `disable` (desativado)

### Passo E: Visualização rápida com Prisma Studio
Como o projeto utiliza o Prisma, você também pode visualizar os dados rapidamente rodando:
```powershell
pnpm prisma studio
```
Isso abrirá uma interface web interativa em `http://localhost:5555`.

---

## 4. Mantendo o Banco Local Atualizado com a Neon

### Método A: Sincronização Sob Demanda (Recomendado)
Para não ter que rodar comandos longos manualmente toda vez, configuramos um script automatizado. 

Sempre que desejar atualizar o banco local com os dados da Neon:
1. Certifique-se de que o container `kdg-labs-postgres` está ativo.
2. Execute o comando no seu terminal:
   ```powershell
   pnpm db:sync
   ```
O script fará todo o trabalho de forma autônoma: extrairá os dados compatíveis da Neon via container temporário, resetará o banco local e aplicará os novos registros.

### Método B: Sincronização Automática com o Agendador do Windows
Caso você prefira que o banco se atualize sozinho periodicamente (ex: diariamente antes de começar a trabalhar):

1. **Crie um arquivo executável simples chamado `sync-db.bat` na raiz do seu projeto:**
   ```bat
   @echo off
   cd /d "D:\projects\tradingplan\kdg-cockpit"
   pnpm db:sync
   ```
2. **Configure o Agendador de Tarefas (Task Scheduler) do Windows:**
   - Abra o menu Iniciar e digite **Agendador de Tarefas**.
   - No painel direito, clique em **Criar Tarefa Básica...**.
   - Dê um nome (ex: `Sync DB KDG Cockpit`) e avance.
   - Escolha a frequência (ex: *Diariamente* às 08:00 ou *Ao inicializar o sistema*).
   - Em **Ação**, selecione **Iniciar um programa**.
   - Em **Programa/script**, navegue e selecione o arquivo `sync-db.bat` que você criou na raiz do projeto.
   - Conclua o assistente. Pronto! Seu banco local se manterá atualizado nos horários agendados sem nenhuma intervenção manual.
