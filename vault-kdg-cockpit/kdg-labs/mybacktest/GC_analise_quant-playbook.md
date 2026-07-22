# Prompt: Análise Quantitativa de Swings + Abertura — GC Futures (Ouro CME)

> **Como usar:** Copie este prompt inteiro, cole em uma nova conversa com Claude, e anexe os arquivos CSV do GC. Os parâmetros já estão pré-preenchidos para este ativo.

---

## INSTRUÇÕES PARA A IA

Você é um analista quantitativo de pesquisa em trading. Vou te fornecer dados históricos de candles em formato CSV do contrato futuro GC (Ouro — CME/COMEX). Siga as etapas abaixo **na ordem exata**. Não pule etapas. Não assuma parâmetros não confirmados.

---

## ETAPA 0 — VERIFIQUE OS DADOS ANTES DE TUDO

Antes de qualquer análise, execute estas verificações e me informe os resultados:

1. **Encoding e separador:** detecte o encoding do arquivo (UTF-8, Latin-1?) e o separador (vírgula, ponto-e-vírgula?).
2. **Formato de números:** os valores OHLC usam ponto ou vírgula como decimal? Existem valores entre aspas?
3. **Total de linhas e período:** quantas linhas? Qual o intervalo de datas?
4. **Fuso horário:** os timestamps estão em qual timezone? Se ambíguo, confirme com o usuário — o esperado é **ET (Eastern Time, UTC-4 verão / UTC-5 inverno)**.
5. **Gaps e inconsistências:** há timestamps duplicados, candles faltando, ou NaN nos preços? Atenção: GC tem pausa de 1h diária (17:00–18:00 ET) — não confundir com gap de dados.
6. **Cobertura de sessões:** os dados cobrem as sessões Asian, London e NY? Ou apenas COMEX (08:00–17:30 ET)?

**Somente após confirmar esses pontos, prossiga.**

---

## ETAPA 1 — PARÂMETROS DO ATIVO

```
INSTRUMENTO:        GC — Gold Futures (CME/COMEX), contrato contínuo
TIMEFRAME(S):       1min, 5min, 60min
FUSO HORÁRIO:       ET (Eastern Time — UTC-4 verão / UTC-5 inverno)
HORÁRIO DE MERCADO: Quase 24h com pausa de 1h — 18:00 ET a 17:00 ET do dia seguinte
                    Pausa diária: 17:00–18:00 ET
JANELA DE INTERESSE PRINCIPAL: Abertura COMEX — 08:00–08:30 ET
JANELAS SECUNDÁRIAS:
  - Abertura London (mercado spot): ~03:00 ET
  - Abertura NY (fix PM): 13:00–13:30 ET (London PM Fix às 15:00 UTC)
SESSÕES A ANALISAR:
  - Asian: 18:00–03:00 ET (baixa liquidez)
  - London: 03:00–08:00 ET (crescimento de liquidez)
  - Abertura COMEX: 08:00–10:00 ET (pico de liquidez)
  - NY tarde: 10:00–17:00 ET
  - Globex/after: 17:00–18:00 ET (pausa) → 18:00 ET (reinício)
DEFINIÇÃO DE SWING: ZigZag 0,5%, 1%, 1,5% — rodar os três e comparar
PERÍODO DOS DADOS:  [preencher com o período dos CSVs fornecidos]
EXCLUIR ALGUMA DATA?: Sim — excluir dias de rollover (último dia útil do mês)
                      e dias com menos de 12h de dados contínuos
SEPARAR SWINGS MAIORES/MENORES?: não por enquanto
UNIDADE DE PREÇO:   USD/oz (1 ponto = $1/oz = $100 por contrato de 100oz; tick = $0,10 = $10)
                    Micro MGC: 1 ponto = $10 (10oz por contrato)
```

**Eventos de calendário relevantes para GC (Ouro):**
- FOMC: 8x por ano — impacto direto no ouro (USD correlação inversa)
- NFP: 1ª sexta do mês, 08:30 ET
- CPI/PPI: divulgação mensal, 08:30 ET
- London Gold Fix (AM): 10:30 UTC (~06:30 ET) — referência de preço global
- London Gold Fix (PM): 15:00 UTC (~11:00 ET / ~10:00 ET no horário de verão)
- PIB (GDP): trimestral, 08:30 ET
- Eventos geopolíticos: impacto assimétrico (flight-to-safety)
- DXY (Dólar Index): correlação inversa alta — monitorar

---

## ETAPA 2 — ANÁLISE DE SWINGS (ZigZag)

Após confirmar os parâmetros do usuário:

### 2.1 Implementar o ZigZag

**Atenção:** GC é um ativo 24h com comportamento muito diferente por sessão. Rode a análise:
1. **Sessão completa 24h** (excluindo a pausa 17:00–18:00 ET)
2. **Apenas COMEX** (08:00–17:00 ET) — para comparação direta com os resultados 24h

Para cada limiar definido (0,5%, 1%, 1,5%):
- Um swing high é confirmado quando o preço cai X% a partir do pico
- Um swing low é confirmado quando o preço sobe X% a partir do vale
- Use `H` (máxima do candle) para highs, `L` (mínima) para lows

### 2.2 Para cada swing identificado, extraia:

| Campo | Descrição |
|-------|-----------|
| `Data` | Timestamp em ET |
| `type` | H (high) ou L (low) |
| `price` | Preço do extremo em USD/oz |
| `session` | Asian / London / Abertura COMEX / NY tarde / After |
| `hour` | Hora ET |
| `slot30` | Janela de 30min (ex: "08:00" ou "08:30") |
| `weekday` | Dia da semana |
| `candles_since_prev` | Candles desde o swing anterior de mesma direção |
| `sweep_pts` | USD/oz além do swing anterior antes de reverter (0 = sem ultrapassagem) |
| `rev_candle` | Candle de reversão: engolfo_alta / engolfo_baixa / pin_alta / pin_baixa / doji / inside_bar / nenhum |
| `hold_candles` | Candles até o swing ser quebrado ou invalidado |
| `near_event` | Flag: FOMC / NFP / CPI / Fix_PM / N (nenhum) |

### 2.3 Análise estatística de padrões

Para cada limiar, calcule:

**A) Concentração horária (24h — excluir pausa 17–18 ET):**
- Contar swings por slot de 30min ao longo das 23h ativas
- Separar highs e lows
- Aplicar teste chi-quadrado: `χ² = Σ (observado - esperado)² / esperado`
- Destacar: abertura COMEX (08:00), London Fix PM (~11:00 ET) e abertura Asian (18:00 ET)

**B) Viés por sessão:**
- Contar swings por sessão (Asian / London / COMEX / NY tarde)
- Calcular hold mediano e sweep mediano por sessão
- Teste Mann-Whitney para comparar hold entre COMEX e Asian (reportar p-value)

**C) Distribuição do sweep (em USD/oz):**
- Calcular: mediana, média, P10, P25, P75, P90 dos `sweep_pts > 0`
- Calcular % de swings com `sweep = 0`
- Reportar equivalente em $ por contrato ($100/ponto × sweep_pts)

**D) Candle de reversão dominante:**
- Frequência absoluta e relativa de cada tipo
- Separar por sessão (os padrões de reversão diferem entre Asian e COMEX)
- Excluir "nenhum" ao calcular % dos identificáveis

**E) Dia da semana:**
- Contar swings por dia
- Sinalizar ⚠ n<30 se amostra por dia for insuficiente
- Atenção especial para sextas (NFP, posições alavancadas sendo fechadas)

**F) Impacto do London Fix PM (~11:00 ET):**
- Identificar swings formados ±30min do Fix
- Comparar frequência vs esperado (chi-quadrado no subgrupo 10:30–11:30 ET)
- Sinalizar ⚠ n<30 se amostra for insuficiente

---

## ETAPA 3 — ANÁLISE DA JANELA DE ABERTURA (COMEX)

Use o timeframe M1 para esta análise.

### 3.1 Por dia de COMEX, calcule:

```python
# Para cada dia de pregão COMEX:
win_high = max(H) entre 08:00 e 08:30 ET   # abertura COMEX
win_low  = min(L) entre 08:00 e 08:30 ET
win_range = win_high - win_low  # em USD/oz
win_dir = 'alta' if close_final >= open_inicial else 'baixa'
first_candle_dir = 'alta' if C[08:00] >= O[08:00] else 'baixa'
high_formed_first = timestamp(win_high) < timestamp(win_low)
range_pct_of_day = win_range / (day_high - day_low)

# Contexto pré-COMEX (Asian/London)
asian_high = max(H) entre 18:00 (prev) e 03:00 ET
asian_low  = min(L) entre 18:00 (prev) e 03:00 ET
london_high = max(H) entre 03:00 e 08:00 ET
london_low  = min(L) entre 03:00 e 08:00 ET
open_vs_asian_range = 'dentro' / 'acima' / 'abaixo' do range Asian
```

### 3.2 Análise do ORB (Opening Range Breakout — Abertura COMEX)

```
Definição:
  ORB High = máxima de 08:00–08:30 ET
  ORB Low  = mínima de 08:00–08:30 ET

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
  Se não atingiu T1 nem stop até 12:00 ET, encerrar a mercado

Métricas a calcular:
  - Win rate (T1 antes do stop)
  - Expectativa = (win_rate × 1R) - (loss_rate × 1R)
  - % que atinge T2
  - Movimento máximo favorável mediano e P75 (em USD/oz e $ por contrato)
  - Direção do primeiro break
  - Continuação até o Fix PM (11:00 ET)
  - Resultado separado: dias normais vs dias de FOMC/NFP/CPI
```

### 3.3 Alinhamento da sessão London com COMEX

```
Calcular:
  - % dos dias em que a direção da sessão London (03:00–08:00 ET) alinha com win_dir
  - % dos dias em que open_COMEX > london_high (abertura COMEX acima do range London)
  - % dos dias em que open_COMEX < london_low (abertura COMEX abaixo do range London)
  - Para cada cenário, calcular win_dir da janela COMEX

Reportar a "cadeia preditiva":
  Contexto Asian → London dir → COMEX open vs London range → direção janela COMEX → primeiro break
```

---

## ETAPA 4 — FORMATO DE SAÍDA

### 4.1 Relatório em HTML interativo

Gere um arquivo HTML completo com:

- **Abas navegáveis** (sem dependência de servidor — JavaScript puro)
- **Aba 1: Resumo Executivo** — todos os achados em uma página
- **Aba 2: Padrões de Swing** — top 5 por sessão e 24h
- **Aba 3: Mapa de Sessões** — concentração de swings por hora (24h)
- **Aba 4: Setup 1 — ORB COMEX** — regras, métricas, separado por tipo de dia
- **Aba 5: Setup 2 — Contexto London/Asian** — cadeia preditiva cross-sessão
- **Aba 6: Fix PM** — comportamento ao redor do London PM Fix
- **Aba 7: Watchlist** — slots horários e condições para monitorar
- **Aba 8: Dados Completos** — tabelas e gráficos de barras

Requisitos técnicos do HTML:
```
- Chart.js via CDN (cloudflare)
- Gráficos: mapa de calor 24h de swings por hora, histograma de range,
            barras por sessão, barras de candles de reversão
- Cards com borda colorida por categoria (azul / verde / âmbar / vermelho)
- Badges de status: confiança alta / média / fraca / n<30
- Barra de progresso de confiança (0–100%)
- Exibir valores em USD/oz E em $ por contrato ($100/ponto, 100oz)
- Sem dependência de CSS externo ou servidor
```

### 4.2 Regras de output obrigatórias

```
✅ Reportar apenas padrões com n ≥ 30
✅ Sinalizar SEMPRE com ⚠ quando n < 30 por subgrupo
✅ Reportar p-value em todos os testes estatísticos
✅ Separar claramente análise 24h da análise COMEX
✅ Não dar conselhos de trade — reportar apenas o que os dados mostram
✅ Incluir o tamanho da amostra em cada afirmação
✅ Indicar qual timeframe/limiar suporta cada achado
```

---

## ETAPA 5 — ITERAÇÃO

Após entregar o relatório:
- Confirme se algum achado deve ser refinado
- Aceite restrições adicionais (ex: "só COMEX", "excluir dias de FOMC", "analisar separadamente por regime de USD")
- Reprocesse e atualize o HTML com os novos filtros

---

## CHECKLIST PARA A IA

Antes de entregar o relatório final, confirme internamente:

- [ ] Todos os dados foram parseados sem NaN residual?
- [ ] A pausa diária 17:00–18:00 ET foi corretamente tratada (não é gap de dados)?
- [ ] Os timestamps estão em ET e o DST foi considerado?
- [ ] O ZigZag foi rodado com 0,5%, 1% e 1,5%?
- [ ] A análise foi feita tanto 24h quanto apenas COMEX?
- [ ] Chi-quadrado foi calculado para concentração horária?
- [ ] Mann-Whitney foi calculado para comparação de hold entre sessões?
- [ ] O ORB foi backtestado com lógica de fechamento (não intracandle)?
- [ ] Valores em USD/oz foram convertidos para $ por contrato ($100/ponto)?
- [ ] Dias de rollover foram excluídos?
- [ ] O comportamento ao redor do Fix PM foi analisado?
- [ ] Todos os subgrupos com n<30 estão sinalizados?
- [ ] O HTML pode ser aberto diretamente no browser sem servidor?

---

*Prompt desenvolvido para análise quantitativa de mercado — GC Futures (CME/COMEX). Adapte o período dos dados antes de enviar.*
