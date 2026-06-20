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
