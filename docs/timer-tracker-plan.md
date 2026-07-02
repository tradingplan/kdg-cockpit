# Plano de Implementação: Rastreador de Tempo (Time Tracker)

Este documento descreve a proposta de arquitetura técnica e interface de usuário para a futura implementação de um **Rastreador de Tempo (Timer)** integrado aos projetos no Cockpit, permitindo precificar horas trabalhadas sob demanda ($/hora).

---

## 🏗️ 1. Modelagem de Dados (Prisma Schema)

Para armazenar as sessões de trabalho e vincular taxas horárias específicas a cada projeto, adicionaremos um modelo `TimeLog` e estenderemos o modelo `Project`.

### Alterações no `schema.prisma`

```prisma
model Project {
  id          String      @id @default(cuid())
  // ... campos existentes
  hourlyRate  Float?      // Preço padrão cobrado por hora no projeto (opcional)
  timeLogs    TimeLog[]
}

model TimeLog {
  id          String    @id @default(cuid())
  projectId   String
  description String?   // Opcional: O que foi feito durante a sessão (ex: "Correção de bugs")
  startTime   DateTime
  endTime     DateTime? // Se nulo, indica que o timer está rodando ativamente
  durationSec Int?      // Duração calculada em segundos após a finalização da sessão
  hourlyRate  Float?    // Valor da hora no momento da sessão (protege histórico de reajustes)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  project     Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
}
```

---

## ⚡ 2. Arquitetura das APIs (Endpoints REST)

Criaremos rotas em `/api/projects/[id]/time-logs` para controlar o fluxo de sessões:

1. **`GET /api/projects/[id]/time-logs`**: Lista o histórico de sessões do projeto.
2. **`POST /api/projects/[id]/time-logs`**:
   * **Iniciar Timer**: Envia apenas `startTime` (agora) e cria o registro com `endTime = null`.
   * **Lançamento Manual**: Permite cadastrar uma sessão retroativa enviando `startTime`, `endTime`, `description` e calculando a duração.
3. **`PUT /api/projects/[id]/time-logs/[logId]`**:
   * **Parar Timer**: Seta o `endTime = agora`, calcula a `durationSec` e grava o `hourlyRate` atual do projeto.
   * **Editar Entrada**: Permite corrigir notas ou horários de logs antigos.
4. **`DELETE /api/projects/[id]/time-logs/[logId]`**: Remove um log de tempo.
5. **`GET /api/time-logs/active`**: Rota global para verificar se o usuário possui algum timer ativo rodando no momento (retorna a sessão com `endTime: null` ou status 204 se não houver nenhuma).

---

## 🎨 3. Design da Interface do Usuário (UI/UX)

Para garantir uma navegação fluida sem interromper a contagem do tempo, a UI será dividida em três frentes:

### A. Botão de Play Rápido
* Na listagem de projetos e na barra lateral de projetos recentes, adicionaremos um botão compacto de `Play`/`Stop`.
* Se o usuário iniciar o timer de um projeto, qualquer outro timer de projeto ativo será finalizado automaticamente para evitar contagens duplicadas.

### B. Widget Global do Timer (Floating / Layout Sidebar)
Como o Next.js re-renderiza as views ao navegar, o timer será inserido no **Layout Global** (`src/app/dashboard/layout.tsx`):
* Um widget persistente e discreto no topo do Header ou no rodapé do menu lateral.
* Exibirá o cronômetro correndo em tempo real (`00:45:12`), o nome do projeto ativo e um botão de `Stop` (vermelho).
* **Fluxo de Parada (Stop):** Ao clicar em parar, abre-se um pequeno modal contendo:
  * Campo de texto opcional: *"O que você desenvolveu nesta sessão?"*
  * Resumo das horas e valor estimado ganho (ex: `0.75h x R$ 100/h = R$ 75,00`).
  * Botão de "Confirmar e Gravar".

```
+------------------------------------------------------+
| ⏳ Timer Ativo: Projeto Azimuth (00:45:12)  [■ Parar] |
+------------------------------------------------------+
```

### C. Sub-aba "Horas" nos Detalhes do Projeto
Adicionaremos uma aba `Horas` (ao lado de Pagamentos e Credenciais) com:
* **KPI Cards:** Total de horas trabalhadas no mês, valor total acumulado em aberto a cobrar e valor histórico faturado.
* **Tabela de Histórico:** Lista de todas as sessões com botões de editar/excluir.
* **Lançamento manual:** Formulário simples para registrar horas que o usuário esqueceu de cronometrar ao vivo.

---

## 🔄 4. Lógica de Sincronização e Tolerância a Falhas

* **Persistência no Banco:** Ao guardar a data de início no banco e calcular a diferença apenas na renderização, evitamos problemas como:
  * O usuário fechar a aba do navegador por engano.
  * Quedas de energia ou travamentos do PC.
  * O cronômetro continuará contando normalmente, pois a lógica compara `Data Atual - Data de Início`.
* **State Sync:** O widget global fará um fetch inicial em `/api/time-logs/active` para carregar o timer ativo e, após isso, usará um `setInterval` local simples no React para incrementar o relógio na tela a cada 1 segundo.
