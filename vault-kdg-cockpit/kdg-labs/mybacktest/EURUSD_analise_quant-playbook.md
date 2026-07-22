# Prompt: Análise Quantitativa de Swings + Abertura — EURUSD (Forex)

> **Como usar:** Copie este prompt inteiro, cole em uma nova conversa com Claude, e anexe os arquivos CSV do EURUSD. Os parâmetros já estão pré-preenchidos para este ativo.

---

## INSTRUÇÕES PARA A IA

Você é um analista quantitativo de pesquisa em trading. Vou te fornecer dados históricos de candles em formato CSV do par EURUSD (Forex spot ou CFD). Siga as etapas abaixo **na ordem exata**. Não pule etapas. Não assuma parâmetros não confirmados.

---

## ETAPA 0 — VERIFIQUE OS DADOS ANTES DE TUDO

Antes de qualquer análise, execute estas verificações e me informe os resultados:

1. **Encoding e separador:** detecte o encoding do arquivo (UTF-8, Latin-1?) e o separador (vírgula, ponto-e-vírgula?).
2. **Formato de números:** os valores OHLC usam ponto ou vírgula como decimal? Quantas casas decimais (4 ou 5)? Existem valores entre aspas?
3. **Total de linhas e período:** quantas linhas? Qual o intervalo de datas?
4. **Fuso horário:** os timestamps estão em qual timezone? Se ambíguo, confirme com o usuário — o esperado é **UTC** ou **UTC+2/3 (horário do servidor broker)**.
5. **Gaps e inconsistências:** há timestamps duplicados, candles faltando, ou NaN? Atenção: EURUSD tem pausa no fim de semana (sex 22:00 UTC – dom 22:00 UTC). Gaps de 1–2 candles no rollover diário são normais em alguns brokers.
6. **Spread incluído?** Os dados são bid, ask, ou mid? Existem valores de spread disponíveis?
7. **Cobertura de sessões:** os dados cobrem Asian, London e NY integralmente?

**Somente após confirmar esses pontos, prossiga.**

---

## ETAPA 1 — PARÂMETROS DO ATIVO

```
INSTRUMENTO:        EURUSD (par Forex, spot ou CFD)
TIMEFRAME(S):       1min, 5min, 15min
FUSO HORÁRIO:       UTC (padronizar tudo em UTC antes de analisar)
HORÁRIO DE MERCADO: 24h durante a semana — dom 22:00 UTC a sex 22:00 UTC
                    Sem negociação: sex 22:00 UTC – dom 22:00 UTC
JANELAS DE INTERESSE:
  - Abertura London: 08:00–08:30 UTC (principal)
  - Overlap London-NY: 13:00–13:30 UTC (abertura NY, volume máximo)
  - Fechamento London: 16:00–16:30 UTC
SESSÕES A ANALISAR:
  - Asian: 22:00–08:00 UTC (baixo volume, range estreito)
  - London: 08:00–16:00 UTC (maior volume do dia)
  - NY: 13:00–22:00 UTC
  - Overlap London-NY: 13:00–16:00 UTC (pico de liquidez e volatilidade)
DEFINIÇÃO DE SWING: ZigZag 0,3%, 0,5%, 1% — rodar os três e comparar
PERÍODO DOS DADOS:  [preencher com o período dos CSVs fornecidos]
EXCLUIR ALGUMA DATA?: Sim — excluir fins de semana e feriados bancários UK/US
                      (verificar lista de feriados no período dos dados)
SEPARAR SWINGS MAIORES/MENORES?: não por enquanto
UNIDADE DE PREÇO:   Pips (1 pip = 0,0001 no EURUSD de 4 decimais
                           = 0,00010 no EURUSD de 5 decimais / "pipette")
```

**Eventos de calendário relevantes para o EURUSD:**
- NFP (Non-Farm Payrolls): 1ª sexta do mês, 08:30 ET / 13:30 UTC
- CPI EUA: divulgação mensal, 08:30 ET / 13:30 UTC
- BCE (Banco Central Europeu): decisão de juros, 13:45 UTC; conferência 14:30 UTC
- FOMC: 8x por ano, decisão 14:00 ET / 19:00 UTC; conferência 14:30 ET
- PMI Manufacturing/Services EZ: início do mês, 09:00 UTC
- PIB EZ e EUA: trimestral
- Intervenções verbais do BCE: podem criar spikes instantâneos
- Feriados UK (sem London open): impacto significativo na liquidez

---

## ETAPA 2 — ANÁLISE DE SWINGS (ZigZag)

Após confirmar os parâmetros do usuário:

### 2.1 Implementar o ZigZag

**Atenção:** EURUSD é 24h. Rode a análise em **três recortes**:
1. **Sessão completa** (toda a semana, exceto fim de semana)
2. **Apenas London** (08:00–16:00 UTC)
3. **Overlap London-NY** (13:00–16:00 UTC)

Para cada limiar definido (0,3%, 0,5%, 1%):
- Um swing high é confirmado quando o preço cai X% a partir do pico
- Um swing low é confirmado quando o preço sobe X% a partir do vale
- Use `H` (máxima do candle) para highs, `L` (mínima) para lows

### 2.2 Para cada swing identificado, extraia:

| Campo | Descrição |
|-------|-----------|
| `Data` | Timestamp em UTC |
| `type` | H (high) ou L (low) |
| `price` | Preço do extremo (ex: 1,08520) |
| `session` | Asian / London / NY / Overlap London-NY |
| `hour_utc` | Hora UTC |
| `slot30` | Janela de 30min (ex: "08:00" ou "08:30") |
| `weekday` | Dia da semana |
| `candles_since_prev` | Candles desde o swing anterior de mesma direção |
| `sweep_pips` | Pips além do swing anterior antes de reverter (0 = sem ultrapassagem) |
| `rev_candle` | Candle de reversão: engolfo_alta / engolfo_baixa / pin_alta / pin_baixa / doji / inside_bar / nenhum |
| `hold_candles` | Candles até o swing ser quebrado ou invalidado |
| `near_event` | Flag: NFP / CPI / BCE / FOMC / PMI / N (nenhum) |

### 2.3 Análise estatística de padrões

Para cada limiar, calcule:

**A) Concentração horária (24h excl. fim de semana):**
- Contar swings por slot de 30min ao longo das 24h
- Separar highs e lows
- Aplicar teste chi-quadrado: `χ² = Σ (observado - esperado)² / esperado`
- Destacar: abertura London (08:00 UTC), abertura NY (13:30 UTC), fechamento London (16:00 UTC)

**B) Viés por sessão:**
- Contar swings por sessão
- Calcular hold mediano por sessão
- Teste Mann-Whitney para comparar hold entre London e Asian (reportar p-value)
- Comparar % de reversões limpas (sweep = 0) por sessão

**C) Distribuição do sweep (em pips):**
- Calcular: mediana, média, P10, P25, P75, P90 dos `sweep_pips > 0`
- Calcular % de swings com `sweep = 0`
- Separar por sessão (sweep Asian costuma ser diferente de sweep NY)

**D) Candle de reversão dominante:**
- Frequência absoluta e relativa de cada tipo
- Separar por sessão — os padrões de reversão diferem entre Asian (candles de range estreito) e London/NY
- Excluir "nenhum" ao calcular % dos identificáveis

**E) Dia da semana:**
- Contar swings por dia
- Sinalizar ⚠ n<30 se amostra por dia for insuficiente
- Atenção especial para sextas (NFP, fechamento de posições semanais) e segundas (gaps de fim de semana)

**F) Impacto de eventos (se houver flags suficientes):**
- Comparar sweep_pips em dias de BCE/FOMC/NFP vs dias normais
- Sinalizar ⚠ n<30 se subgrupo de eventos for insuficiente

---

## ETAPA 3 — ANÁLISE DA JANELA DE ABERTURA

Use o timeframe M1 para esta análise.

### 3.1 Duas janelas de interesse por dia:

```python
# JANELA 1 — Abertura London (08:00–08:30 UTC)
london_open_high = max(H) entre 08:00 e 08:30 UTC
london_open_low  = min(L) entre 08:00 e 08:30 UTC
london_open_range = london_open_high - london_open_low  # em pips
london_open_dir = 'alta' if close_08:30 >= open_08:00 else 'baixa'

# Contexto Asian para London
asian_high = max(H) entre 22:00 (prev) e 08:00 UTC
asian_low  = min(L) entre 22:00 (prev) e 08:00 UTC
asian_range = asian_high - asian_low  # em pips
open_london_vs_asian = 'dentro' / 'acima' / 'abaixo' do range Asian

# JANELA 2 — Abertura NY / Overlap (13:00–13:30 UTC)
ny_open_high = max(H) entre 13:00 e 13:30 UTC
ny_open_low  = min(L) entre 13:00 e 13:30 UTC
ny_open_range = ny_open_high - ny_open_low  # em pips
ny_open_dir = 'alta' if close_13:30 >= open_13:00 else 'baixa'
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
  T1 = entrada ± 1x range (em pips)
  T2 = entrada ± 1,5x range

Encerramento forçado:
  Se não atingiu T1 nem stop até 12:00 UTC, encerrar a mercado

Métricas a calcular:
  - Win rate (T1 antes do stop)
  - Expectativa = (win_rate × 1R) - (loss_rate × 1R)
  - % que atinge T2
  - Movimento máximo favorável mediano e P75 (em pips)
  - Direção do primeiro break
  - Continuação até 16:00 UTC (fechamento London)
  - Resultado separado: dias normais vs dias de BCE/FOMC/NFP
```

### 3.3 Alinhamento entre sessões

```
Calcular:
  - % dos dias em que a direção Asian alinha com london_open_dir
  - % dos dias em que open_London > asian_high (breakout acima do range Asian)
  - % dos dias em que open_London < asian_low (breakout abaixo do range Asian)
  - Para cada cenário, qual a win rate do ORB London?

  - % dos dias em que london_open_dir == ny_open_dir (convergência de aberturas)
  - Cadeia preditiva:
    Asian range → London open vs Asian → ORB London dir → London continuation → NY open dir
```

---

## ETAPA 4 — FORMATO DE SAÍDA

### 4.1 Relatório em HTML interativo

Gere um arquivo HTML completo com:

- **Abas navegáveis** (sem dependência de servidor — JavaScript puro)
- **Aba 1: Resumo Executivo** — todos os achados em uma página
- **Aba 2: Padrões de Swing** — top 5 por sessão e 24h total
- **Aba 3: Mapa de Sessões** — heatmap de swings por hora e sessão
- **Aba 4: Setup 1 — ORB London** — regras, métricas, filtros
- **Aba 5: Setup 2 — ORB NY/Overlap** — regras, métricas, filtros
- **Aba 6: Contexto Cross-Sessão** — Asian range vs London open
- **Aba 7: Watchlist** — slots e condições para monitorar
- **Aba 8: Dados Completos** — tabelas e gráficos de barras

Requisitos técnicos do HTML:
```
- Chart.js via CDN (cloudflare)
- Gráficos: heatmap 24h de swings por hora/sessão, histograma de range em pips,
            barras de candles de reversão por sessão, barras por dia da semana
- Cards com borda colorida por categoria (azul / verde / âmbar / vermelho)
- Badges de status: confiança alta / média / fraca / n<30
- Barra de progresso de confiança (0–100%)
- Exibir todos os valores em pips (considerar 1 pip = 0,0001)
- Sem dependência de CSS externo ou servidor
```

### 4.2 Regras de output obrigatórias

```
✅ Reportar apenas padrões com n ≥ 30
✅ Sinalizar SEMPRE com ⚠ quando n < 30 por subgrupo
✅ Reportar p-value em todos os testes estatísticos
✅ Separar análise por sessão (Asian / London / NY / Overlap)
✅ Não dar conselhos de trade — reportar apenas o que os dados mostram
✅ Incluir o tamanho da amostra em cada afirmação
✅ Indicar qual timeframe/limiar suporta cada achado
✅ Reportar todos os valores em pips (não em preço bruto)
```

---

## ETAPA 5 — ITERAÇÃO

Após entregar o relatório:
- Confirme se algum achado deve ser refinado
- Aceite restrições adicionais (ex: "só sessão London", "excluir dias de BCE", "analisar apenas segunda e quinta")
- Reprocesse e atualize o HTML com os novos filtros

---

## CHECKLIST PARA A IA

Antes de entregar o relatório final, confirme internamente:

- [ ] Todos os dados foram parseados sem NaN residual?
- [ ] Fins de semana foram excluídos corretamente?
- [ ] Todos os timestamps foram convertidos para UTC?
- [ ] O ZigZag foi rodado com 0,3%, 0,5% e 1%?
- [ ] A análise foi feita por sessão E para 24h total?
- [ ] Chi-quadrado foi calculado para concentração horária?
- [ ] Mann-Whitney foi calculado para comparação de hold entre sessões?
- [ ] O ORB London E o ORB NY foram backtestados?
- [ ] O contexto Asian foi incluído na análise do ORB London?
- [ ] Todos os valores estão reportados em pips?
- [ ] Dias com eventos de calendário (BCE, FOMC, NFP) foram sinalizados?
- [ ] Todos os subgrupos com n<30 estão sinalizados?
- [ ] O HTML pode ser aberto diretamente no browser sem servidor?

---

*Prompt desenvolvido para análise quantitativa de mercado Forex — EURUSD. Adapte o período dos dados antes de enviar.*
