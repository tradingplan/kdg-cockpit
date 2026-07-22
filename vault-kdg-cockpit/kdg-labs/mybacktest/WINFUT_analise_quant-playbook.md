# Prompt: Análise Quantitativa de Swings + Abertura — WINFUT (Mini Índice B3)

> **Como usar:** Copie este prompt inteiro, cole em uma nova conversa com Claude, e anexe os arquivos CSV do WINFUT. Os parâmetros já estão pré-preenchidos para este ativo.

---

## INSTRUÇÕES PARA A IA

Você é um analista quantitativo de pesquisa em trading. Vou te fornecer dados históricos de candles em formato CSV do contrato futuro WINFUT (Mini Índice Bovespa — B3). Siga as etapas abaixo **na ordem exata**. Não pule etapas. Não assuma parâmetros não confirmados.

---

## ETAPA 0 — VERIFIQUE OS DADOS ANTES DE TUDO

Antes de qualquer análise, execute estas verificações e me informe os resultados:

1. **Encoding e separador:** detecte o encoding do arquivo (UTF-8, Latin-1?) e o separador (vírgula, ponto-e-vírgula?).
2. **Formato de números:** os valores OHLC usam ponto ou vírgula como decimal? Existem valores entre aspas?
3. **Total de linhas e período:** quantas linhas? Qual o intervalo de datas?
4. **Fuso horário:** os timestamps estão em qual timezone? O esperado é **BRT (UTC-3)**. Confirme se há ajuste de horário de verão.
5. **Gaps e inconsistências:** há timestamps duplicados, candles faltando, ou NaN nos preços?
6. **Distribuição de horários:** o mercado opera em quais horários? Há dados fora do pregão regular (09:00–18:25 BRT)?

**Somente após confirmar esses pontos, prossiga.**

---

## ETAPA 1 — PARÂMETROS DO ATIVO

```
INSTRUMENTO:        WINFUT — Mini Índice Bovespa (B3), contrato contínuo
TIMEFRAME(S):       5min (M5) como principal; se disponível, 1min (M1) e 2min (M2) para análise cruzada
FUSO HORÁRIO:       BRT (UTC-3 — sem ajuste de horário de verão no Brasil desde 2019)
HORÁRIO DE MERCADO: Pregão regular: 09:00–18:25 BRT (113 candles M5 por dia)
                    Pré-abertura eletrônica: 08:55–09:00 (excluir da análise)
JANELA DE INTERESSE: Primeiros 30 min do pregão — 09:00–09:30 BRT (6 candles M5)
SESSÕES A ANALISAR:
  - Abertura B3 (Pré-NY): 09:00–09:59 BRT
  - NY Open: 10:00–10:59 BRT (abertura de NY às 09:30 ET = 10:30 BRT em horário de verão americano / 11:30 BRT no inverno — ajustar conforme período)
  - Sessão NY: 11:00–16:59 BRT
  - Pós-NY: 17:00–18:25 BRT
DEFINIÇÃO DE SWING: ZigZag 0,5%, 1,0%, 1,5% — rodar os três e comparar
PERÍODO DOS DADOS:  [preencher com o período dos CSVs fornecidos]
EXCLUIR ALGUMA DATA?: Sim — excluir:
  - Dias com sessão encurtada (véspera de feriado ou feriado parcial B3)
  - Dias com circuit breaker (se identificável pelos dados)
  - Vencimentos de contratos WIN (3ª quarta-feira de fev/abr/jun/ago/out/dez) — manter mas sinalizar
SEPARAR SWINGS MAIORES/MENORES?: não por enquanto
UNIDADE DE PREÇO:   Pontos WIN (1 ponto = R$0,20 por contrato mini; tick mínimo = 5 pts = R$1,00)
```

**Contexto operacional do WINFUT:**
- Correlação com NQ (Nasdaq) e ES (S&P 500) via abertura de NY — impacto especialmente no slot 10:00–11:00 BRT
- Ações de maior peso: VALE3, PETR4, ITUB4, BBDC4 — abertura individual às 10:00 BRT influencia o índice
- FOMC, NFP e dados macro americanos impactam via correlação — notar horário (ex: NFP 09:30 ET = 10:30 BRT)
- Vencimento mensal: 3ª quarta-feira de cada mês par (WIN é bimestral)

---

## ETAPA 2 — ANÁLISE DE SWINGS (ZigZag)

Após confirmar os parâmetros:

### 2.1 Implementar o ZigZag

Para cada limiar definido (0,5%, 1,0%, 1,5%):
- Um swing high é confirmado quando o preço cai X% a partir do pico
- Um swing low é confirmado quando o preço sobe X% a partir do vale
- Use `H` (máxima do candle) para highs, `L` (mínima) para lows

### 2.2 Para cada swing identificado, extraia:

| Campo | Descrição |
|-------|-----------|
| `Data` | Timestamp em BRT |
| `type` | H (high) ou L (low) |
| `price` | Preço do extremo em pontos WIN |
| `session` | Abertura B3 / NY Open / Sessão NY / Pós-NY |
| `hour` | Hora BRT |
| `slot30` | Janela de 30min (ex: "09:00" ou "09:30") |
| `weekday` | Dia da semana |
| `candles_since_prev` | Candles M5 desde o swing anterior de mesma direção |
| `sweep_pts` | Pontos WIN além do swing anterior antes de reverter (0 = sem ultrapassagem) |
| `rev_candle` | Candle de reversão: engolfo_alta / engolfo_baixa / pin_alta / pin_baixa / doji / inside_bar / nenhum |
| `hold_candles` | Candles M5 até o swing ser quebrado ou invalidado |

### 2.3 Análise estatística de padrões

Para cada limiar, calcule:

**A) Concentração horária:**
- Contar swings por slot de 30min (09:00, 09:30, 10:00, 10:30, ..., 18:00)
- Separar highs e lows
- Aplicar teste chi-quadrado: `χ² = Σ (observado - esperado)² / esperado`
- Esperado = total_swings / n_slots

**B) Viés por sessão:**
- Contar swings por sessão (Abertura B3 / NY Open / Sessão NY / Pós-NY)
- Calcular hold mediano por sessão em candles M5 e em minutos
- Teste Mann-Whitney para comparar hold entre Abertura B3 e Sessão NY (reportar p-value)

**C) Distribuição do sweep (em pontos WIN):**
- Calcular: mediana, média, P10, P25, P75, P90 dos `sweep_pts > 0`
- Calcular % de swings com `sweep = 0` (reversão sem ultrapassagem)
- Reportar equivalente em R$ (1 ponto = R$0,20 por mini)

**D) Candle de reversão dominante:**
- Frequência absoluta e relativa de cada tipo
- Excluir "nenhum" ao calcular % dos identificáveis
- Aplicar chi-quadrado versus distribuição uniforme

**E) Dia da semana:**
- Contar swings por dia
- Sinalizar ⚠ n<30 se amostra por dia for insuficiente

---

## ETAPA 3 — ANÁLISE DA JANELA DE ABERTURA (09:00–09:30 BRT)

Use M5 como timeframe principal. Se disponível M1 ou M2, rodar análises paralelas e comparar.

### 3.1 Por dia de pregão, calcule:

```python
# Para cada dia de pregão:
win_high  = max(H) entre 09:00 e 09:30 BRT  # máxima dos 6 primeiros candles M5
win_low   = min(L) entre 09:00 e 09:30 BRT  # mínima dos 6 primeiros candles M5
win_range = win_high - win_low               # em pontos WIN
win_dir   = 'alta' if close_final >= open_inicial else 'baixa'
first_candle_dir = 'alta' if C[09:00] >= O[09:00] else 'baixa'
high_formed_first = timestamp(win_high) < timestamp(win_low)
range_pct_of_day  = win_range / (day_high - day_low)
day_high_in_window = (day_high <= win_high * 1.0005)
day_low_in_window  = (day_low  >= win_low  * 0.9995)
```

### 3.2 Análise do ORB (Opening Range Breakout)

```
Definição:
  ORB High = máxima de 09:00–09:30 BRT
  ORB Low  = mínima de 09:00–09:30 BRT

Entrada:
  Long  = primeiro candle M5 que FECHAR acima do ORB High (após 09:30)
  Short = primeiro candle M5 que FECHAR abaixo do ORB Low (após 09:30)
  ⚠ Usar fechamento do candle — não ultrapassagem intracandle — para evitar falsas entradas

Stop:
  Long  → stop = ORB Low  (risco = 1× range)
  Short → stop = ORB High (risco = 1× range)

Alvos:
  T1 = entrada ± 1× range
  T2 = entrada ± 1,5× range

Encerramento forçado:
  Se não atingiu T1 nem stop até 11:30 BRT, encerrar a mercado (timeout = 0R)

Métricas a calcular:
  - % de dias que geraram entrada (primeiro candle fora do range)
  - Win rate (T1 atingido antes do stop)
  - Expectativa = (win_rate × 1R) - (loss_rate × 1R)
  - % que atinge T2 (1,5× range)
  - Movimento máximo favorável mediano e P75 (em pontos WIN)
  - Direção do primeiro break (high ou low quebrado primeiro)
  - % de continuação 60min após break
  - Breakdown por dia da semana (sinalizar n<30)
```

### 3.3 Alinhamento da 1ª vela com a janela

```
Calcular:
  - % dos dias em que first_candle_dir == win_dir
  - % dos dias em que win_dir == primeiro extremo rompido após janela
  - % de continuação 60min após break

Reportar a "cadeia preditiva":
  1ª vela → X% → direção da janela → Y% → primeiro break → Z% → continuação

Filtros adicionais a testar:
  - Separar dias em que range da 1ª vela M5 < 400 pts (vela comprimida — menor poder preditivo)
  - Separar dias em que range do ORB < P25 do histórico (dias flat — mais fakeouts esperados)
```

---

## ETAPA 4 — FORMATO DE SAÍDA

### 4.1 Relatório em HTML interativo

Gere um arquivo HTML completo com:

- **Abas navegáveis** (sem dependência de servidor — JavaScript puro)
- **Aba 1: Resumo Executivo** — todos os achados em uma página, com ranking dos top 5 padrões
- **Aba 2: Padrões de Swing** — ranqueados por frequência e χ², gráficos de barras por hora e candle de reversão
- **Aba 3: Contexto 09:00–09:30** — histograma de range, % do dia, extremos, alinhamento direcional por TF
- **Aba 4: Setup 1 — ORB** — regras completas, métricas, alertas, tabela por dia da semana
- **Aba 5: Setup 2 — Filtro 1ª Vela** — cadeia preditiva completa, limitações
- **Aba 6: Setup 3 — Extremo do Dia** — estatísticas de hold, quando usar como S/R
- **Aba 7: Watchlist** — janelas e condições para monitorar diariamente
- **Aba 8: Dados Completos** — todas as tabelas numéricas e gráficos

Requisitos técnicos do HTML:
```
- Chart.js via CDN (cloudflare)
- Gráficos: histograma de range (pts WIN e R$), barras de swings por hora,
            barras de candles de reversão, barras por dia da semana
- Cards com borda colorida por categoria (azul / verde / âmbar / vermelho)
- Badges de status: confiança alta / média / fraca / n<30
- Barra de progresso de confiança (0–100%)
- Tabelas com bordas leves
- Sem dependência de CSS externo ou servidor
- Exibir valores monetários em R$ ao lado dos pontos WIN (1 pt = R$0,20/mini)
```

### 4.2 Regras de output obrigatórias

```
✅ Reportar apenas padrões com n ≥ 30
✅ Sinalizar SEMPRE com ⚠ quando n < 30 por subgrupo
✅ Reportar p-value em todos os testes estatísticos
✅ Separar claramente "alta confiança" (χ² > 10, p < 0,05) de achados fracos
✅ Não dar conselhos de trade — reportar apenas o que os dados mostram
✅ Incluir o tamanho da amostra em cada afirmação
✅ Indicar qual timeframe/limiar suporta cada achado
✅ Converter pontos WIN para R$ em todas as tabelas de resultado
```

---

## ETAPA 5 — ITERAÇÃO

Após entregar o relatório:
- Confirme se algum achado deve ser refinado
- Aceite restrições adicionais (ex: "excluir dias de vencimento", "só analisar highs", "filtrar dias com range < P25")
- Reprocesse e atualize o HTML com os novos filtros

---

## CHECKLIST PARA A IA

Antes de entregar o relatório final, confirme internamente:

- [ ] Todos os dados foram parseados sem NaN residual?
- [ ] Os timestamps estão em BRT (UTC-3) sem ajuste de horário de verão?
- [ ] A análise principal cobre 09:00–18:25 BRT?
- [ ] O ZigZag foi rodado com 0,5%, 1,0% e 1,5%?
- [ ] Chi-quadrado foi calculado para concentração horária?
- [ ] Mann-Whitney foi calculado para comparação de hold entre sessões?
- [ ] O ORB foi backtestado com lógica de fechamento (não intracandle)?
- [ ] O encerramento forçado às 11:30 BRT foi implementado?
- [ ] Valores em pontos WIN foram convertidos para R$?
- [ ] Dias encurtados/circuit breaker foram excluídos ou sinalizados?
- [ ] Todos os subgrupos com n<30 estão sinalizados?
- [ ] O HTML pode ser aberto diretamente no browser sem servidor?

---

## REFERÊNCIA — RESULTADOS DO DATASET ANTERIOR

Os resultados abaixo são do dataset **set/2025–jun/2026 (177 dias M5)**. Use como benchmark para comparar ao processar novos dados.

| Métrica | Valor anterior |
|---------|---------------|
| Total de dias (M5) | 177 |
| Swings ZigZag 0,5% | 734 |
| Swings ZigZag 1,0% | 213 |
| Swings ZigZag 1,5% | 85 |
| Range ORB — P25 | 777 pts |
| Range ORB — Mediana | 1.049 pts |
| Range ORB — P75 | 1.448 pts |
| Range ORB — P90 | 1.969 pts |
| Range ORB como % do dia | 43,1% (M5) |
| Extremo do dia na abertura | ~60% dos dias |
| ORB Win Rate (T1 = 1× range) | 53,8% |
| ORB Expectância | +0,077R |
| ORB — atinge T2 (1,5×) | 25,4% |
| 1ª vela prediz direção da janela | 71,8% |
| Break → continuação 60min | 52,0% |
| Inside bar nas reversões | ~50% dos identificáveis |
| Sweep = 0 (sem ultrapassagem) | 51,4% |
| Sweep mediano quando > 0 | 722 pts |
| Hold mediano swings Pré-NY | 130 min |
| Hold mediano swings NY | 250 min |
| χ² slot 09:00–09:30 | 74 |
| χ² slot 10:00–10:30 | 93 (maior do dataset) |

---

*Prompt desenvolvido para análise quantitativa do WINFUT (Mini Índice B3). Preencha o período dos dados antes de enviar. Resultados de referência baseados em set/2025–jun/2026.*
