# Comparativo de Hospedagem: Vercel vs. VPS Hostinger

Este documento analisa as vantagens, desvantagens e diferenças técnicas entre hospedar o **KDG Labs Cockpit** na Vercel (arquitetura Serverless/PaaS atual) e migrá-lo para uma VPS na Hostinger (infraestrutura dedicada/IaaS), visando orientar as próximas decisões de infraestrutura (Fase v1.8 do Roadmap).

---

## 📊 Tabela Comparativa

| Critério | ⚡ Vercel (Serverless / PaaS) | 🖥️ VPS Hostinger (Máquina Virtual / IaaS) |
| :--- | :--- | :--- |
| **Modelo de Serviço** | Plataforma como Serviço. A Vercel gerencia toda a infraestrutura; você foca apenas no código. | Infraestrutura como Serviço. Você tem acesso root a um servidor Linux completo sob seu controle. |
| **Custo** | **Gratuito** (Plano Hobby) para projetos pessoais de uso solo. | **Fixo Mensal** (baixo custo, variando de acordo com RAM/vCPU). |
| **Persistência de Disco** | **Nula.** O disco das funções serverless é efêmero e somente-leitura. | **Total e permanente.** Armazenamento permanente em SSD disponível para o sistema de arquivos. |
| **Obsidian Vault** | **Indireto.** Exige a integração e sync online através da API do Google Drive. | **Nativo.** Lê do próprio disco local da VPS sincronizado em tempo real com o PC. |
| **Banco de Dados** | Requer banco externo em nuvem (ex: Neon Postgres no plano gratuito). | Pode rodar o banco Postgres localmente na própria VPS (sem custos externos). |
| **Deploy e CD** | **Automático.** Compilação e distribuição global imediata a cada `git push`. | **Manual/Semi-automático.** Exige setup inicial de CI/CD, PM2/Docker ou scripts git. |
| **Manutenção** | **Zero.** Atualizações de segurança, SSL/TLS, CDN e firewall são automáticas. | **Manual.** Administração do servidor, atualizações do Linux e monitoramento de uptime sob sua responsabilidade. |
| **Performance / Latência**| Sujeito a *Cold Starts* (atraso de ~1s a 2s para ativar a função após inatividade). | **Instantânea.** O servidor Next.js roda continuamente na memória (24/7), sem atrasos. |

---

## ⚡ Hospedagem na Vercel

A Vercel é excelente para deploys rápidos e aplicações onde a infraestrutura não deve ser uma preocupação do desenvolvedor.

### Vantagens
* **Custo Zero:** A conta gratuita atende perfeitamente a demanda de um usuário único.
* **Segurança e SSL nativo:** Gerenciamento automático de certificados Let's Encrypt e proteção contra ataques básicos.
* **Zero Ops:** Nenhuma necessidade de configurar firewalls, servidores proxy (Nginx) ou gerenciadores de processos (PM2).
* **Integração com o Git:** Deploys automáticos a cada commit na branch de produção.

### Desvantagens
* **Sem Persistência de Arquivos:** Impede o uso de diretórios locais como fonte para o visualizador de **Documentos Locais** do Obsidian. É obrigatório passar pelo Google Drive.
* **Timeout Serverless:** Funções serverless na conta Hobby possuem limite estrito de 10 segundos de execução por requisição.
* **Dependência de Serviços de Terceiros:** Exige a manutenção de serviços paralelos (Neon Postgres, Google API Console).

---

## 🖥️ Hospedagem em VPS Hostinger

A migração para uma VPS Linux própria na Hostinger (ou similar) dá controle absoluto e abre espaço para a sincronização nativa com o Obsidian.

### Vantagens
* **Leitura Direta do Obsidian Vault:** Você pode rodar um utilitário de sincronização contínua (como o **Syncthing** ou scripts baseados em **Git**) para espelhar as notas do seu computador na VPS. O Cockpit lerá os arquivos direto do disco com performance máxima.
* **Ambiente Unificado:** O servidor Next.js, o banco de dados Postgres e o vault do Obsidian podem residir na mesma máquina virtual, centralizando a aplicação de forma segura e privada.
* **Sem Timeout de Requisição:** Execução contínua sem interrupções arbitrárias de 10 segundos.
* **Ausência de Cold Starts:** O site carrega instantaneamente em qualquer visita, pois o servidor Node está sempre em execução ativa.

### Desvantagens
* **Configuração Inicial e Manutenção:** Exige conhecimentos de sysadmin para configurar o Nginx (como proxy reverso), Certbot (para certificados SSL), firewall (UFW) e PM2/Docker para reinicialização automática da aplicação caso o servidor reinicie.
* **Custo Financeiro:** Custo fixo recorrente mensal da hospedagem.

---

## 🔄 Cenário de Sincronização do Obsidian na VPS (Fase v1.8)

Ao hospedar na VPS, a arquitetura de sincronização do Obsidian é otimizada:

```mermaid
flowchart LR
    A[Obsidian no PC] <-->|Syncthing / Git| B[Pasta no Disco da VPS]
    B <-->|Leitura direta fs/promises| C[Next.js Cockpit na VPS]
    C <-->|Conexão Local| D[Postgres na VPS]
```

1. **Syncthing (Recomendado):** Mantém a pasta do vault local do seu PC e a pasta `/var/www/obsidian-vault` da VPS sincronizadas bidirecionalmente em tempo real.
2. **Obsidian Git (Alternativa):** O plugin do Obsidian no PC faz commits e pushes a cada alteração. Um script Cron na VPS roda `git pull` a cada X minutos para atualizar os arquivos visualizados pelo Cockpit.
