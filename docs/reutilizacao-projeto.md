# Reutilização do Projeto para Outras Empresas

Este documento descreve as estratégias e o passo a passo para reutilizar a base de código deste cockpit para outras empresas/clientes, mantendo a integridade do projeto original.

---

## Estratégias Disponíveis

Dependendo do nível de customização que a nova empresa exigirá, você pode optar por uma das três abordagens abaixo:

```mermaid
graph TD
    A[Reutilizar Código] --> B{As regras de negócio ou telas serão muito diferentes?}
    B -- Sim --> C[Abordagem de Repositórios Separados (Clone/Template)]
    B -- Não --> D[Abordagem Multi-tenant (Mesmo código, envs diferentes)]
    
    C --> C1[Opção A: Git Clone + Upstream Remote]
    C --> C2[Opção B: GitHub Template Repository]
    
    D --> D1[Opção C: Variáveis de Ambiente & Subdomínios]
```

---

## 1. Abordagem de Repositórios Separados (Recomendada para projetos com personalização média/alta)

Se cada empresa necessita de customizações exclusivas no código que não farão sentido para os outros clientes, criar um repositório isolado é o melhor caminho.

### Opção A: Git Clone com Upstream (Melhor para manter atualizações)
Essa configuração permite que você crie um repositório separado para a nova empresa, mas mantenha uma ligação com o repositório original para puxar correções de bugs e melhorias genéricas de forma simples.

#### Passo a Passo:
1. **Clone o repositório original** em uma nova pasta específica para o novo cliente:
   ```powershell
   git clone <URL_DO_REPOSITORIO_ORIGINAL> kdg-cockpit-cliente-b
   cd kdg-cockpit-cliente-b
   ```

2. **Renomeie o remote padrão (`origin`) para `upstream`**:
   O `upstream` representará o seu repositório original (molde).
   ```powershell
   git remote rename origin upstream
   ```

3. **Crie um novo repositório vazio** no seu provedor Git (GitHub, GitLab, etc.) para o novo cliente.

4. **Adicione este novo repositório como o novo `origin`**:
   ```powershell
   git remote add origin <URL_DO_NOVO_REPOSITORIO_CLIENTE_B>
   ```

5. **Envie o código para o novo repositório**:
   ```powershell
   git push -u origin main
   ```

#### Como sincronizar melhorias futuras do projeto original:
Se você corrigiu um bug ou implementou uma funcionalidade geral no repositório original e quer trazer para o projeto do cliente:
```powershell
# Puxe as alterações do repositório molde (upstream) para o seu branch local
git pull upstream main

# Resolva conflitos se houver e envie para o repositório do cliente (origin)
git push origin main
```

---

### Opção B: Transformar em Repositório de Template (GitHub/GitLab)
Se você usa o GitHub, pode definir este projeto como um modelo para novos projetos.

#### Passo a Passo:
1. No GitHub, acesse a página do repositório original.
2. Vá em **Settings** > **General**.
3. Marque a caixa **Template repository**.
4. Agora, qualquer pessoa com acesso verá o botão **"Use this template"** no topo da página.
5. Ao clicar, o GitHub criará um novo repositório com o estado atual do código (iniciando o histórico de commits do zero se preferir).
6. Clone o novo repositório gerado na sua máquina e comece a desenvolver.

---

## 2. Abordagem Multi-tenant (Recomendada para projetos idênticos com dados isolados)

Se o sistema para a nova empresa for **exatamente o mesmo**, mudando apenas a logo, o banco de dados e chaves de API, a melhor prática é **não duplicar o código**.

Duplicar código (fazer cópias físicas do projeto) para sistemas idênticos gera um custo de manutenção altíssimo a longo prazo.

### Como estruturar o Multi-tenant:
1. **Isolamento de Banco de Dados por Cliente:**
   Configure a aplicação para ler a string de conexão do banco (`DATABASE_URL` no `.env`) dependendo da URL ou do subdomínio que está acessando o sistema.
   
2. **Configuração via `.env`:**
   Mantenha todas as chaves específicas em variáveis de ambiente:
   * `NEXT_PUBLIC_CLIENT_NAME="Empresa B"`
   * `NEXT_PUBLIC_PRIMARY_COLOR="#FF5733"`
   * `DATABASE_URL="postgresql://user:pass@host:port/db_empresa_b"`

3. **Deploy Independente:**
   Faça deploy do mesmo repositório em servidores/serviços diferentes (ex: instâncias diferentes na Vercel ou VPS), cada uma com o seu próprio painel de variáveis de ambiente configurado.
