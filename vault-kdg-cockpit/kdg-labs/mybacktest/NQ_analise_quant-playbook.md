# Prompt: Análise Quantitativa de Swings + Abertura — NQ Futures (Nasdaq 100)

> **Como usar:** Copie este prompt inteiro, cole em uma nova conversa com Claude, e anexe os arquivos CSV do NQ. Os parâmetros já estão pré-preenchidos para este ativo.

---

## INSTRUÇÕES PARA A IA

Você é um analista quantitativo de pesquisa em trading. Vou te fornecer dados históricos de candles em formato CSV do contrato futuro NQ (Nasdaq 100 — CME). Siga as etapas abaixo **na ordem exata**. Não pule etapas. Não assuma parâmetros não confirmados.

---

## ETAPA 0 — VERIFIQUE OS DADOS ANTES DE TUDO

Antes de qualquer análise, execute estas verificações e me informe os resultados:

1. **Encoding e separador:** detecte o encoding do arquivo (UTF-8, Latin-1?) e o separador (vírgula, ponto-e-vírgula?).
2. **Formato de números:** os valores OHLC usam ponto ou vírgula como decimal? Existem valores entre aspas?
3. **Total de linhas e período:** quantas linhas? Qual o intervalo de datas?
4. **Fuso horário:** os timestamps estão em qual timezone? Se ambíguo, confirme com o usuário — o esperado é **ET (Eastern Time, UTC-4 no horário de verão / UTC-5 no inverno)**.
5. **Gaps e inconsistências:** há timestamps duplicados, candles faltando, ou NaN nos preços?
6. **Distribuição de horários:** o mercado opera em quais horários? Há dados fora do RTH (09:30–16:00 ET)?

**Somente após confirmar esses pontos, prossiga.**

---

## ETAPA 1 — PARÂMETROS DO ATIVO

```
INSTRUMENTO:        NQ — Nasdaq 100 Futures (CME), contrato contínuo
TIMEFRAME(S):       1min, 5min (use M1 prioritariamente para ORB e abertura)
FUSO HORÁRIO:       ET (Eastern Time — UTC-4 verão / UTC-5 inverno)
HORÁRIO DE MERCADO: RTH (Regular Trading Hours): 09:30–16:00 ET
                    Globex (overnight): 18:00–09:30 ET (dia seguinte)
JANELA DE INTERESSE: Primeiros 30 min do RTH — 09:30–10:00 ET
SESSÕES A ANALISAR:
  - Abertura RTH: 09:30–10:30 ET
  - Meio da manhã: 10:30–12:00 ET
  - Almoço NY (baixa liquidez): 12:00–13:30 ET
  - Tarde NY: 13:30–16:00 ET
  - Nota: Analisar separadamente RTH e Globex se houver dados overnight
DEFINIÇÃO DE SWING: ZigZag 0,3%, 0,5%, 1% — rodar os três e comparar
PERÍODO DOS DADOS:  [preencher com o período dos CSVs fornecidos]
EXCLUIR ALGUMA DATA?: Sim — excluir dias de rollover de contrato (3ª sexta-feira de mar/jun/set/dez)
                      e dias com menos de 5h de dados no RTH (meios-feriados)
SEPARAR SWINGS MAIORES/MENORES?: não por enquanto
UNIDADE DE PREÇO:   Pontos NQ (1 ponto = $20 por contrato; tick mínimo = 0,25 pt = $5)
```

**Eventos de calendário relevantes para o NQ:**
- NFP (Non-Farm Payrolls): 1ª sexta do mês, 08:30 ET
- CPI: divulgação mensal, 08:30 ET
- FOMC: 8x por ano, decisão 14:00 ET, conferência 14:30 ET
- Earnings de mega-caps (AAPL, NVDA, MSFT, AMZN, GOOGL, META): pós-mercado
- Vencimento de opções (OPEX): 3ª sexta do mês — atenção para pin risk
- Expiração trimestral de futuros (Quad Witching): março, junho, setembro, dezembro

---

## ETAPA 2 — ANÁLISE DE SWINGS (ZigZag)

Após confirmar os parâmetros do usuário:

### 2.1 Implementar o ZigZag

**Atenção:** Rode a análise **primeiramente filtrada para RTH (09:30–16:00 ET)**. Se houver dados Globex suficientes, rode uma análise separada e compare.

Para cada limiar definido (0,3%, 0,5%, 1%):
- Um swing high é confirmado quando o preço cai X% a partir do pico
- Um swing low é confirmado quando o preço sobe X% a partir do vale
- Use `H` (máxima do candle) para highs, `L` (mínima) para lows

### 2.2 Para cada swing identificado, extraia:

| Campo | Descrição |
|-------|-----------|
| `Data` | Timestamp em ET |
| `type` | H (high) ou L (low) |
| `price` | Preço do extremo em pontos NQ |
| `session` | Abertura RTH / Mid-Morning / Lunch / Tarde / Globex |
| `hour` | Hora ET |
| `slot30` | Janela de 30min (ex: "09:30" ou "10:00") |
| `weekday` | Dia da semana |
| `candles_since_prev` | Candles desde o swing anterior de mesma direção |
| `sweep_pts` | Pontos NQ além do swing anterior antes de reverter (0 = sem ultrapassagem) |
| `rev_candle` | Candle de reversão: engolfo_alta / engolfo_baixa / pin_alta / pin_baixa / doji / inside_bar / nenhum |
| `hold_candles` | Candles até o swing ser quebrado ou invalidado |
| `near_event` | Flag: NFP / CPI / FOMC / OPEX / Earnings / N (nenhum) |

### 2.3 Análise estatística de padrões

Para cada limiar, calcule:

**A) Concentração horária (RTH apenas):**
- Contar swings por slot de 30min (09:30, 10:00, 10:30, ..., 15:30)
- Separar highs e lows
- Aplicar teste chi-quadrado: `χ² = Σ (observado - esperado)² / esperado`
- Esperado = total_swings / n_slots

**B) Viés por sessão:**
- Contar swings por sessão
- Calcular hold mediano por sessão
- Teste Mann-Whitney para comparar hold entre Abertura RTH e Tarde NY (reportar p-value)

**C) Distribuição do sweep (em pontos NQ):**
- Calcular: mediana, média, P10, P25, P75, P90 dos `sweep_pts > 0`
- Calcular % de swings com `sweep = 0`
- Reportar equivalente em $ (1 ponto = $20 no contrato cheio / $2 no micro MNQ)

**D) Candle de reversão dominante:**
- Frequência absoluta e relativa de cada tipo
- Excluir "nenhum" ao calcular % dos identificáveis
- Aplicar chi-quadrado versus distribuição uniforme

**E) Dia da semana:**
- Contar swings por dia
- Sinalizar ⚠ n<30 se amostra por dia for insuficiente
- Atenção especial para sextas (OPEX, NFP) e segundas (gap de Globex)

**F) Impacto de eventos (se houver flags suficientes):**
- Comparar distribuição de sweep em dias de NFP/FOMC vs dias normais
- Sinalizar ⚠ n<30 se subgrupo de eventos for insuficiente

---

## ETAPA 3 — ANÁLISE DA JANELA DE ABERTURA (RTH)

Use o timeframe M1 para esta análise. **Foco exclusivo no RTH (09:30–16:00 ET).**

### 3.1 Por dia de RTH, calcule:

```python
# Para cada dia de pregão RTH:
win_high = max(H) entre 09:30 e 10:00 ET
win_low  = min(L) entre 09:30 e 10:00 ET
win_range = win_high - win_low  # em pontos NQ
win_dir = 'alta' if close_final >= open_inicial else 'baixa'
first_candle_dir = 'alta' if C[09:30] >= O[09:30] else 'baixa'
high_formed_first = timestamp(win_high) < timestamp(win_low)
range_pct_of_day = win_range / (day_high - day_low)
day_high_in_window = (day_high <= win_high * 1.0005)
day_low_in_window  = (day_low  >= win_low  * 0.9995)
gap_vs_prev_close = O[09:30] - prev_day_close  # gap da abertura em pontos
```

### 3.2 Análise do ORB (Opening Range Breakout)

```
Definição:
  ORB High = máxima de 09:30–10:00 ET
  ORB Low  = mínima de 09:30–10:00 ET

Entrada:
  Long  = primeiro candle M1 que FECHAR acima do ORB High
  Short = primeiro candle M1 que FECHAR abaixo do ORB Low

Stop:
  Long  → stop = ORB Low
  Short → stop = ORB High

Alvos:
  T1 = entrada ± 1x range
  T2 = entrada ± 1,5x range

Encerramento forçado:
  Se não atingiu T1 nem stop até 12:00 ET (início do almoço), encerrar a mercado

Métricas a calcular:
  - Win rate (T1 antes do stop)
  - Expectativa = (win_rate × 1R) - (loss_rate × 1R)
  - % que atinge T2
  - Movimento máximo favorável mediano e P75 (em pontos NQ e $)
  - Direção do primeiro break (high ou low quebrado primeiro)
  - Continuação 60min após break
  - Resultado separado: dias normais vs dias de NFP/FOMC
```

### 3.3 Alinhamento da 1ª vela com a janela

```
Calcular:
  - % dos dias em que first_candle_dir == win_dir
  - % dos dias em que win_dir == primeiro extremo rompido após janela
  - % de continuação 60min após o break
  - % dos dias em que o gap da abertura está alinhado com win_dir

Reportar a "cadeia preditiva":
  Gap → X% → 1ª vela → Y% → direção da janela → Z% → primeiro break → W% → continuação
```

---

## ETAPA 4 — FORMATO DE SAÍDA

### 4.1 Relatório em HTML interativo

Gere um arquivo HTML completo com:

- **Abas navegáveis** (sem dependência de servidor — JavaScript puro)
- **Aba 1: Resumo Executivo** — todos os achados em uma página
- **Aba 2: Padrões de Swing** — top 5, ranqueados por frequência e χ²
- **Aba 3: Contexto da Janela RTH** — range, % do dia, extremos, gap
- **Aba 4: Setup 1 — ORB** — regras, métricas, separado por dias normais vs eventos
- **Aba 5: Setup 2 — Filtro Direcional** — cadeia preditiva com gap
- **Aba 6: Setup 3 — Extremo do Dia** — qual extremo forma primeiro com maior frequência
- **Aba 7: Watchlist** — slots horários e condições para monitorar
- **Aba 8: Dados Completos** — tabelas e gráficos de barras

Requisitos técnicos do HTML:
```
- Chart.js via CDN (cloudflare)
- Gráficos: histograma de range (em pontos NQ e $), barras de swings por hora,
            barras de candles de reversão, barras por dia da semana
- Cards com borda colorida por categoria (azul / verde / âmbar / vermelho)
- Badges de status: confiança alta / média / fraca / n<30
- Barra de progresso de confiança (0–100%)
- Tabelas com bordas leves
- Sem dependência de CSS externo ou servidor
- Exibir valores monetários em $ ao lado dos pontos NQ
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
✅ Distinguir análise RTH da análise Globex quando ambas forem feitas
```

---

## ETAPA 5 — ITERAÇÃO

Após entregar o relatório:
- Confirme se algum achado deve ser refinado
- Aceite restrições adicionais (ex: "excluir dias de earnings", "só analisar highs no RTH", "filtrar almoço")
- Reprocesse e atualize o HTML com os novos filtros

---

## CHECKLIST PARA A IA

Antes de entregar o relatório final, confirme internamente:

- [ ] Todos os dados foram parseados sem NaN residual?
- [ ] Os timestamps estão em ET e o DST foi considerado corretamente?
- [ ] A análise principal está filtrada para RTH (09:30–16:00 ET)?
- [ ] O ZigZag foi rodado com 0,3%, 0,5% e 1%?
- [ ] Chi-quadrado foi calculado para concentração horária?
- [ ] Mann-Whitney foi calculado para comparação de hold entre sessões?
- [ ] O ORB foi backtestado com lógica de fechamento (não intracandle)?
- [ ] Valores em pontos NQ foram convertidos para $ ($20/ponto contrato cheio)?
- [ ] Dias de rollover foram excluídos?
- [ ] Todos os subgrupos com n<30 estão sinalizados?
- [ ] O HTML pode ser aberto diretamente no browser sem servidor?

---

*Prompt desenvolvido para análise quantitativa de mercado intradiário — NQ Futures (CME). Adapte o período dos dados antes de enviar.*
