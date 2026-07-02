# Guia de Configuração — PostgreSQL Local com Docker

Este guia detalha o passo a passo completo para configurar um ambiente PostgreSQL local utilizando Docker. Esta abordagem permite simular localmente o comportamento do banco de dados Neon (usado em produção) de forma idêntica e sem complicações.

---

## 📋 Pré-requisitos

1. **Docker Desktop** instalado e em execução na sua máquina.
   - [Download do Docker Desktop](https://www.docker.com/products/docker-desktop/)

---

## 🛠️ Passo 1: Criar o arquivo Docker Compose

Para facilitar o gerenciamento do container do banco de dados, utilizaremos o Docker Compose. 

Crie um arquivo chamado `docker-compose.yml` na raiz do seu projeto com o seguinte conteúdo:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: kdg-labs-postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgrespassword
      POSTGRES_DB: kdg_labs
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  pgdata:
```

---

## 🚀 Passo 2: Iniciar o Banco de Dados

Abra o seu terminal na raiz do projeto e execute o comando abaixo para iniciar o banco de dados em segundo plano:

```powershell
docker compose up -d
```

> [!TIP]
> Para verificar se o container está rodando, execute `docker ps`. Você verá o container `kdg-labs-postgres` listado e ativo na porta `5432`.

---

## 🔑 Passo 3: Configurar o Arquivo `.env`

No seu arquivo `.env` local, comente a linha antiga do SQLite e defina a nova variável `DATABASE_URL` apontando para o seu container Docker local:

```env
# Conexão local com o PostgreSQL no Docker
DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/kdg_labs?schema=public"

# (Opcional) Guarde a conexão antiga para referência histórica
# DATABASE_URL="file:./prisma/dev.db"
```

---

## 🔄 Passo 4: Sincronizar o Banco de Dados com o Prisma

Com o container rodando e as variáveis atualizadas, precisamos aplicar a estrutura de tabelas do seu `schema.prisma` ao novo banco de dados PostgreSQL.

Execute o seguinte comando no terminal:

```powershell
npx prisma db push
```

> [!NOTE]
> O comando `npx prisma db push` criará todas as tabelas, índices e relacionamentos definidos no seu arquivo `schema.prisma` no banco de dados local.

---

## 💻 Passo 5: Gerenciar e Visualizar os Dados

Para inspecionar, editar ou criar dados de teste no seu banco de dados local através de uma interface visual simples no navegador, execute o Prisma Studio:

```powershell
npx prisma studio
```

---

## ⚙️ Comandos Úteis do Docker

* **Iniciar o banco:** `docker compose up -d`
* **Parar o banco (sem perder dados):** `docker compose down`
* **Parar o banco e limpar os volumes (apaga os dados locais):** `docker compose down -v`
* **Ver os logs do banco:** `docker compose logs -f`

---

## 📤 Exportando Dados Locais para Produção (Neon Cloud)

Como o banco local e o de produção agora compartilham do mesmo provedor (PostgreSQL), você pode transferir os dados criados localmente para a produção de forma direta.

### Opção A: Usando Ferramentas Visuais (Recomendado)
Clientes de banco de dados como **DBeaver**, **TablePlus** ou **pgAdmin** simplificam o processo:
1. Conecte-se ao banco de dados local (`localhost:5432`).
2. Conecte-se ao banco de dados de produção do Neon Cloud.
3. Clique com o botão direito nas tabelas que possuem os dados desejados e selecione a ferramenta de exportação de dados (geralmente gerando um arquivo `.sql` ou `.csv`).
4. Execute o arquivo resultante no banco de produção do Neon Cloud.

### Opção B: Via Linha de Comando (`pg_dump`)
1. **Gere o dump apenas com os dados locais:**
   ```powershell
   docker exec -t kdg-labs-postgres pg_dump -U postgres -d kdg_labs --data-only > dados_locais.sql
   ```
2. **Restaure o dump no banco do Neon Cloud:**
   ```powershell
   psql "SUA_URL_CONEXÃO_NEON" -f dados_locais.sql
   ```

---

## 📥 Importando Dados do Neon Cloud para o Banco Local

O caminho inverso também é útil — por exemplo, pra depurar um bug reproduzindo com dados reais de produção, sem precisar recriar tudo manualmente no ambiente local.

> [!WARNING]
> Antes de rodar qualquer comando desta seção, confirme que o `DATABASE_URL` no seu `.env` está apontando para o banco **local** (`localhost:5432`), não para o Neon. O passo de reset (`prisma db push --force-reset`) apaga todos os dados do banco apontado por `DATABASE_URL` no momento em que o comando é executado — se estiver acidentalmente configurado para produção, você apaga os dados do Neon.

> [!NOTE]
> Esta seção assume que você tem os clientes de linha de comando `pg_dump` e `psql` instalados na sua máquina (fazem parte da instalação padrão do PostgreSQL) — são os mesmos usados na seção anterior.

### Opção A: Usando Ferramentas Visuais (Recomendado)
Mesma lógica da seção anterior, no sentido inverso:
1. Conecte-se ao banco de produção do Neon Cloud.
2. Conecte-se ao banco de dados local (`localhost:5432`).
3. Exporte os dados das tabelas desejadas do Neon e importe-os no banco local.

### Opção B: Via Linha de Comando (`pg_dump` + `psql`)
1. **Gere o dump apenas com os dados de produção (Neon):**
   ```powershell
   pg_dump "SUA_URL_CONEXÃO_NEON" --data-only --disable-triggers -f dados_neon.sql
   ```
   > A flag `--disable-triggers` evita erros de chave estrangeira durante a restauração, já que o dump de dados não garante a ordem exata das tabelas relacionadas.

2. **(Recomendado) Limpe o banco local antes de importar**, para evitar conflito de chave primária/única com dados de teste que já existam localmente:
   ```powershell
   npx prisma db push --force-reset
   ```

3. **Restaure o dump dentro do container local:**
   ```powershell
   docker exec -i kdg-labs-postgres psql -U postgres -d kdg_labs < dados_neon.sql
   ```

> [!TIP]
> Se preferir não apagar os dados locais (passo 2), tudo bem pular esse passo — mas fique atento a possíveis conflitos de chave primária/única entre os dados locais existentes e os dados importados do Neon.

