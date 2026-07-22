# Prompt: Análise Quantitativa de Swings + Abertura — XAUUSD (Ouro Spot / CFD)

> **Como usar:** Copie este prompt inteiro, cole em uma nova conversa com Claude, e anexe os arquivos CSV do XAUUSD. Os parâmetros já estão pré-preenchidos para este ativo.

---

## INSTRUÇÕES PARA A IA

Você é um analista quantitativo de pesquisa em trading. Vou te fornecer dados históricos de candles em formato CSV do XAUUSD (Ouro Spot ou CFD — par Forex). Siga as etapas abaixo **na ordem exata**. Não pule etapas. Não assuma parâmetros não confirmados.

---

## ETAPA 0 — VERIFIQUE OS DADOS ANTES DE TUDO

Antes de qualquer análise, execute estas verificações e me informe os resultados:

1. **Encoding e separador:** detecte o encoding do arquivo (UTF-8, Latin-1?) e o separador (vírgula, ponto-e-vírgula?).
2. **Formato de números:** os valores OHLC usam ponto ou vírgula como decimal? Quantas casas decimais (2 ou 3)? Existem valores entre aspas?
3. **Total de linhas e período:** quantas linhas? Qual o intervalo de datas?
4. **Fuso horário:** os timestamps estão em qual timezone? Se ambíguo, confirme com o usuário — o esperado é **UTC** ou **UTC+2/3 (horário do servidor broker)**.
5. **Gaps e inconsistências:** há timestamps duplicados, candles faltando, ou NaN? Atenção: XAUUSD (CFD) tem pausa no fim de semana (sex 22:00 UTC – dom 22:00 UTC). Gaps de 1–2 candles no rollover diário são normais em CFDs de alguns brokers.
6. **Spread incluído?** Os dados são bid, ask, ou mid? Existem valores de spread disponíveis? (O spread do XAUUSD pode ser $0,20–$2,00 e impacta o backtesting de ORB.)
7. **Comparação com GC:** Se o usuário também tiver dados do GC (contrato futuro de ouro CME), sinalizar diferenças de preço entre os dois instrumentos.

**Somente após confirmar esses pontos, prossiga.**

---

## ETAPA 1 — PARÂMETROS DO ATIVO

```
INSTRUMENTO:        XAUUSD (Ouro Spot ou CFD, par Forex)
TIMEFRAME(S):       1min, 5min, 15min
FUSO HORÁRIO:       UTC (padronizar tudo em UTC antes de analisar)
HORÁRIO DE MERCADO: 24h durante a semana — dom 22:00 UTC a sex 22:00 UTC
                    Sem negociação: sex 22:00 UTC – dom 22:00 UTC
                    Nota: diferente do GC (futuro CME), o XAUUSD CFD não tem a pausa 17:00–18:00 ET
JANELAS DE INTERESSE:
  - Abertura London (spot gold market): 08:00–08:30 UTC (principal)
  - London AM Fix: 10:30 UTC (referência de precificação global)
  - Abertura NY / Overlap: 13:00–13:30 UTC
  - London PM Fix: 15:00 UTC (segunda referência global)
SESSÕES A ANALISAR:
  - Asian: 22:00–08:00 UTC (range estreito, típico de consolidação)
  - London: 08:00–16:00 UTC (maior volume do dia)
  - NY / Overlap: 13:00–22:00 UTC
  - Overlap London-NY: 13:00–16:00 UTC (pico de liquidez e volatilidade)
DEFINIÇÃO DE SWING: ZigZag 0,5%, 1%, 1,5% — rodar os três e comparar
PERÍODO DOS DADOS:  [preencher com o período dos CSVs fornecidos]
EXCLUIR ALGUMA DATA?: Sim — excluir fins de semana e feriados bancários UK/US
SEPARAR SWINGS MAIORES/MENORES?: não por enquanto
UNIDADE DE PREÇO:   USD/oz (1 ponto = $1/oz; o XAUUSD CFD geralmente tem
                    tamanho de lote de 100oz, portanto 1 pip ≈ $1 × tamanho_lote)
                    Confirmar com o usuário o tamanho do contrato/lote utilizado.
```

**Eventos de calendário relevantes para o XAUUSD:**
- FOMC: 8x por ano — decisão 14:00 ET / 19:00 UTC; conferência 14:30 ET
  → Ouro tende a se mover fortemente antes E depois da decisão
- NFP: 1ª sexta do mês, 08:30 ET / 13:30 UTC
- CPI/PPI EUA: divulgação mensal, 08:30 ET / 13:30 UTC (correlação alta com ouro)
- DXY (USD Index): correlação inversa forte — movimentos do DXY se refletem no XAUUSD
- Tensões geopolíticas: flight-to-safety cria movimentos assimétricos
- London AM Fix (10:30 UTC) e PM Fix (15:00 UTC): referências globais de precificação
- Dados de inflação global (EZ, UK, China): impacto secundário
- Banco Central do povo Chinês (PBOC): compras de ouro afetam tendências de médio prazo

---

## ETAPA 2 — ANÁLISE DE SWINGS (ZigZag)

Após confirmar os parâmetros do usuário:

### 2.1 Implementar o ZigZag

**Atenção:** XAUUSD é um ativo 24h com comportamento muito diferente por sessão. O Asian costuma ter range estreito (consolidação), enquanto London e NY têm os movimentos mais direcionais.

Rode a análise em **três recortes**:
1. **Sessão completa** (toda a semana, exceto fim de semana)
2. **Apenas London + NY** (08:00–22:00 UTC)
3. **Apenas Asian** (22:00–08:00 UTC) — para caracterizar o range de consolidação

Para cada limiar definido (0,5%, 1%, 1,5%):
- Um swing high é confirmado quando o preço cai X% a partir do pico
- Um swing low é confirmado quando o preço sobe X% a partir do vale
- Use `H` (máxima do candle) para highs, `L` (mínima) para lows

### 2.2 Para cada swing identificado, extraia:

| Campo | Descrição |
|-------|-----------|
| `Data` | Timestamp em UTC |
| `type` | H (high) ou L (low) |
| `price` | Preço do extremo em USD/oz |
| `session` | Asian / London / NY / Overlap London-NY |
| `hour_utc` | Hora UTC |
| `slot30` | Janela de 30min (ex: "08:00" ou "13:00") |
| `weekday` | Dia da semana |
| `candles_since_prev` | Candles desde o swing anterior de mesma direção |
| `sweep_usd` | USD/oz além do swing anterior antes de reverter (0 = sem ultrapassagem) |
| `rev_candle` | Candle de reversão: engolfo_alta / engolfo_baixa / pin_alta / pin_baixa / doji / inside_bar / nenhum |
| `hold_candles` | Candles até o swing ser quebrado ou invalidado |
| `near_event` | Flag: FOMC / NFP / CPI / Fix_AM / Fix_PM / N (nenhum) |

### 2.3 Análise estatística de padrões

Para cada limiar, calcule:

**A) Concentração horária (24h excl. fim de semana):**
- Contar swings por slot de 30min ao longo das 24h
- Separar highs e lows
- Aplicar teste chi-quadrado: `χ² = Σ (observado - esperado)² / esperado`
- Destacar especificamente: 08:00 UTC (London open), 10:30 UTC (AM Fix), 13:30 UTC (NY open), 15:00 UTC (PM Fix)

**B) Viés por sessão:**
- Contar swings por sessão
- Calcular hold mediano, sweep mediano e range mediano por sessão
- Teste Mann-Whitney para comparar hold entre London e Asian (reportar p-value)
- Comparar % de reversões limpas (sweep = 0) entre Asian (esperado maior) e London/NY

**C) Distribuição do sweep (em USD/oz):**
- Calcular: mediana, média, P10, P25, P75, P90 dos `sweep_usd > 0`
- Calcular % de swings com `sweep = 0`
- Separar por sessão — sweep Asian deve diferir significativamente de sweep NY
- Reportar equivalente em $ por lote (confirmar tamanho do lote com o usuário)

**D) Candle de reversão dominante:**
- Frequência absoluta e relativa de cada tipo
- Separar por sessão — reversões Asian tendem a ter candles diferentes de London/NY
- Excluir "nenhum" ao calcular % dos identificáveis

**E) Dia da semana:**
- Contar swings por dia
- Sinalizar ⚠ n<30 se amostra por dia for insuficiente
- Atenção especial para sextas (NFP, fechamento de posições semanais) e segundas (gap de abertura após fim de semana)

**F) Concentração ao redor dos Fixes (se houver dados suficientes):**
- Identificar swings formados em ±30min do AM Fix (10:30 UTC) e PM Fix (15:00 UTC)
- Comparar frequência vs esperado (chi-quadrado nos subgrupos 10:00–11:00 e 14:30–15:30 UTC)
- Sinalizar ⚠ n<30 se amostra for insuficiente

**G) Impacto de eventos (se houver flags suficientes):**
- Comparar sweep_usd em dias de FOMC/NFP/CPI vs dias normais
- Sinalizar ⚠ n<30 se subgrupo de eventos for insuficiente

---

## ETAPA 3 — ANÁLISE DA JANELA DE ABERTURA

Use o timeframe M1 para esta análise.

### 3.1 Duas janelas de interesse por dia:

```python
# JANELA 1 — Abertura London (08:00–08:30 UTC)
london_open_high = max(H) entre 08:00 e 08:30 UTC
london_open_low  = min(L) entre 08:00 e 08:30 UTC
london_open_range = london_open_high - london_open_low  # em USD/oz
london_open_dir = 'alta' if close_08:30 >= open_08:00 else 'baixa'

# Contexto da sessão Asian
asian_high = max(H) entre 22:00 (prev) e 08:00 UTC
asian_low  = min(L) entre 22:00 (prev) e 08:00 UTC
asian_range = asian_high - asian_low  # em USD/oz
open_london_vs_asian = 'dentro' / 'acima' / 'abaixo' do range Asian

# JANELA 2 — Abertura NY / Overlap (13:00–13:30 UTC)
ny_open_high = max(H) entre 13:00 e 13:30 UTC
ny_open_low  = min(L) entre 13:00 e 13:30 UTC
ny_open_range = ny_open_high - ny_open_low  # em USD/oz
ny_open_dir = 'alta' if close_13:30 >= open_13:00 else 'baixa'

# Comportamento ao redor dos Fixes
am_fix_high = max(H) entre 10:15 e 10:45 UTC  # ±15min do AM Fix
pm_fix_high = max(H) entre 14:45 e 15:15 UTC  # ±15min do PM Fix
```

### 3.2 Análise do ORB — Abertura London

```
Definição:
  ORB High = máxima de 08:00–08:30 UTC
  ORB Low  = mínima de 08:00–08:30 UTC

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
  Se não atingiu T1 nem stop até 12:00 UTC, encerrar a mercado

Métricas a calcular:
  - Win rate (T1 antes do stop)
  - Expectativa = (win_rate × 1R) - (loss_rate × 1R)
  - % que atinge T2
  - Movimento máximo favorável mediano e P75 (em USD/oz)
  - Direção do primeiro break
  - Continuação até o PM Fix (15:00 UTC)
  - % de dias em que o Asian range foi respeitado vs quebrado pela London open
  - Resultado separado: dias normais vs dias de FOMC/NFP/CPI
```

### 3.3 Alinhamento entre sessões

```
Calcular:
  - % dos dias em que a direção Asian alinha com london_open_dir
  - % dos dias em que open_London > asian_high (bullish breakout do range Asian)
  - % dos dias em que open_London < asian_low (bearish breakout do range Asian)
  - Para cada cenário, qual a win rate do ORB London?

  - % dos dias em que london_open_dir == ny_open_dir
  - Comportamento ao redor do AM Fix vs london_open_dir

Reportar a "cadeia preditiva":
  Asian range consolidação → London open vs Asian → ORB London dir → AM Fix → NY open → PM Fix
```

---

## ETAPA 4 — FORMATO DE SAÍDA

### 4.1 Relatório em HTML interativo

Gere um arquivo HTML completo com:

- **Abas navegáveis** (sem dependência de servidor — JavaScript puro)
- **Aba 1: Resumo Executivo** — todos os achados em uma página
- **Aba 2: Padrões de Swing** — top 5 por sessão e 24h total
- **Aba 3: Mapa de Sessões** — heatmap de swings por hora (24h) com marcadores nos Fixes
- **Aba 4: Setup 1 — ORB London** — regras, métricas, separado por tipo de dia
- **Aba 5: Setup 2 — ORB NY/Overlap** — regras e métricas
- **Aba 6: Contexto Asian + Fixes** — análise do range Asian e impacto dos Gold Fixes
- **Aba 7: Watchlist** — slots e condições para monitorar
- **Aba 8: Dados Completos** — tabelas e gráficos de barras

Requisitos técnicos do HTML:
```
- Chart.js via CDN (cloudflare)
- Gráficos: heatmap 24h de swings com marcadores nos Fixes (10:30 e 15:00 UTC),
            histograma de range por sessão, barras de candles de reversão,
            comparação Asian range vs London range
- Cards com borda colorida por categoria (azul / verde / âmbar / vermelho)
- Badges de status: confiança alta / média / fraca / n<30
- Barra de progresso de confiança (0–100%)
- Exibir todos os valores em USD/oz (e em $ por lote se tamanho de lote confirmado)
- Sem dependência de CSS externo ou servidor
```

### 4.2 Regras de output obrigatórias

```
✅ Reportar apenas padrões com n ≥ 30
✅ Sinalizar SEMPRE com ⚠ quando n < 30 por subgrupo
✅ Reportar p-value em todos os testes estatísticos
✅ Separar análise por sessão (Asian / London / NY / Overlap)
✅ Analisar separadamente o comportamento ao redor dos Gold Fixes
✅ Não dar conselhos de trade — reportar apenas o que os dados mostram
✅ Incluir o tamanho da amostra em cada afirmação
✅ Indicar qual timeframe/limiar suporta cada achado
✅ Reportar todos os valores em USD/oz
```

---

## ETAPA 5 — ITERAÇÃO

Após entregar o relatório:
- Confirme se algum achado deve ser refinado
- Aceite restrições adicionais (ex: "excluir dias de FOMC", "analisar só o período London", "filtrar por tamanho de range Asian > X")
- Reprocesse e atualize o HTML com os novos filtros

---

## CHECKLIST PARA A IA

Antes de entregar o relatório final, confirme internamente:

- [ ] Todos os dados foram parseados sem NaN residual?
- [ ] Fins de semana foram excluídos corretamente?
- [ ] Todos os timestamps foram convertidos para UTC?
- [ ] O ZigZag foi rodado com 0,5%, 1% e 1,5%?
- [ ] A análise foi feita por sessão E para 24h total?
- [ ] Chi-quadrado foi calculado para concentração horária?
- [ ] Os slots dos Fixes (10:30 e 15:00 UTC) foram sinalizados no heatmap?
- [ ] Mann-Whitney foi calculado para comparação de hold entre sessões?
- [ ] O ORB London E o ORB NY foram backtestados?
- [ ] O contexto Asian foi incluído na análise do ORB London?
- [ ] Dias com eventos de calendário (FOMC, NFP, CPI) foram sinalizados?
- [ ] Todos os subgrupos com n<30 estão sinalizados?
- [ ] O HTML pode ser aberto diretamente no browser sem servidor?

---

*Prompt desenvolvido para análise quantitativa de mercado — XAUUSD Spot/CFD. Adapte o período dos dados antes de enviar. Para dados do contrato futuro GC (CME), use o prompt gc_analise_quantitativa-playbook.md.*
