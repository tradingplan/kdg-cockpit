# Prompt: Análise Quantitativa de Swings + Abertura — Relatório Interativo

> **Como usar:** Copie este prompt inteiro, cole em qualquer IA com suporte a análise de dados (Claude, ChatGPT-4o, Gemini 1.5 Pro, etc.), e anexe seu arquivo CSV. Preencha os campos entre `[colchetes]` antes de enviar.

---

## INSTRUÇÕES PARA A IA

Você é um analista quantitativo de pesquisa em trading. Vou te fornecer dados históricos de candles em formato CSV. Siga as etapas abaixo **na ordem exata**. Não pule etapas. Não assuma parâmetros não confirmados.

---

## ETAPA 0 — VERIFIQUE OS DADOS ANTES DE TUDO

Antes de qualquer análise, execute estas verificações e me informe os resultados:

1. **Encoding e separador:** detecte o encoding do arquivo (UTF-8, Latin-1?) e o separador (vírgula, ponto-e-vírgula?).
2. **Formato de números:** os valores OHLC usam ponto ou vírgula como decimal? Existem valores entre aspas?
3. **Total de linhas e período:** quantas linhas? Qual o intervalo de datas?
4. **Fuso horário:** os timestamps estão em qual timezone? Confirme com o usuário se não tiver certeza.
5. **Gaps e inconsistências:** há timestamps duplicados, candles faltando, ou NaN nos preços?
6. **Distribuição de horários:** o mercado opera em quais horários? Há dados fora do horário regular?

**Somente após confirmar esses pontos, prossiga.**

---

## ETAPA 1 — PARÂMETROS DO USUÁRIO

**Instrução ao usuário:** preencha as informações abaixo antes de enviar este prompt.

```
INSTRUMENTO: WDOFUT contrato contínuo
TIMEFRAME(S): 1min, 5min, 15min, 60min
FUSO HORÁRIO: BRT (UTC-3) / EST
HORÁRIO DE MERCADO: [ex: 09:00–18:20 / 10:00–17:00]
JANELA DE INTERESSE: primeiros 30min / 09:00–09:30 / abertura
SESSÕES A ANALISAR: Sessão NY (10h–17h BRT) / horário integral
DEFINIÇÃO DE SWING: ZigZag 0,5%, 1%, 1,5% — rodar os três e comparar
PERÍODO DOS DADOS: maio 2025 a junho 2026
EXCLUIR ALGUMA DATA?: não
SEPARAR SWINGS MAIORES/MENORES?: não por enquanto
```

---

## ETAPA 2 — ANÁLISE DE SWINGS (ZigZag)

Após confirmar os parâmetros do usuário:

### 2.1 Implementar o ZigZag

Para cada limiar definido (rode os três em paralelo):
- Um swing high é confirmado quando o preço cai X% a partir do pico
- Um swing low é confirmado quando o preço sobe X% a partir do vale
- Use `H` (máxima do candle) para highs, `L` (mínima) para lows

### 2.2 Para cada swing identificado, extraia:

| Campo | Descrição |
|-------|-----------|
| `Data` | Timestamp em BRT |
| `type` | H (high) ou L (low) |
| `price` | Preço do extremo |
| `session` | Sessão ativa (Pré-NY / NY / Pós-NY ou equivalente) |
| `hour` | Hora BRT |
| `slot30` | Janela de 30min (ex: "10:00" ou "10:30") |
| `weekday` | Dia da semana |
| `candles_since_prev` | Candles desde o swing anterior de mesma direção |
| `sweep_pts` | Pontos além do swing anterior antes de reverter (0 = sem ultrapassagem) |
| `rev_candle` | Candle de reversão: engolfo_alta / engolfo_baixa / pin_alta / pin_baixa / doji / inside_bar / nenhum |
| `hold_candles` | Candles até o swing ser quebrado ou invalidado |

### 2.3 Análise estatística de padrões

Para cada limiar, calcule:

**A) Concentração horária:**
- Contar swings por slot de 30min (09:00, 09:30, 10:00, 10:30, ...)
- Separar highs e lows
- Aplicar teste chi-quadrado: `χ² = Σ (observado - esperado)² / esperado`
- Esperado = total_swings / n_slots

**B) Viés por sessão:**
- Contar swings por sessão definida pelo usuário
- Calcular hold mediano por sessão
- Teste Mann-Whitney para comparar hold entre sessões (reportar p-value)

**C) Distribuição do sweep:**
- Calcular: mediana, média, P10, P25, P75, P90 dos `sweep_pts > 0`
- Calcular % de swings com `sweep = 0` (reversão sem ultrapassagem)

**D) Candle de reversão dominante:**
- Frequência absoluta e relativa de cada tipo
- Excluir "nenhum" ao calcular % dos identificáveis
- Aplicar chi-quadrado versus distribuição uniforme

**E) Dia da semana:**
- Contar swings por dia
- Sinalizar como ⚠ n<30 se amostra por dia for insuficiente

---

## ETAPA 3 — ANÁLISE DA JANELA DE ABERTURA

Use o timeframe de maior granularidade disponível (M1 ou M5) para esta análise.

### 3.1 Por dia, calcule:

```python
# Para cada dia de pregão:
win_high = max(H) durante a janela de interesse
win_low  = min(L) durante a janela de interesse
win_range = win_high - win_low
win_dir = 'alta' if close_final >= open_inicial else 'baixa'
first_candle_dir = 'alta' if C[0] >= O[0] else 'baixa'
high_formed_first = timestamp(win_high) < timestamp(win_low)
range_pct_of_day = win_range / (day_high - day_low)
day_high_in_window = (day_high <= win_high * 1.0005)
day_low_in_window  = (day_low  >= win_low  * 0.9995)
```

### 3.2 Análise do ORB (Opening Range Breakout)

```
Definição:
  ORB High = máxima da janela de interesse
  ORB Low  = mínima da janela de interesse
  
Entrada:
  Long  = primeiro candle que FECHAR acima do ORB High
  Short = primeiro candle que FECHAR abaixo do ORB Low

Stop:
  Long  → stop = ORB Low
  Short → stop = ORB High

Alvos:
  T1 = entrada ± 1x range
  T2 = entrada ± 1,5x range

Encerramento forçado:
  Se não atingiu T1 nem stop até [horário definido pelo usuário, ex: 11:30], encerrar a mercado

Métricas a calcular:
  - Win rate (T1 antes do stop)
  - Expectativa = (win_rate × 1R) - (loss_rate × 1R)
  - % que atinge T2
  - Movimento máximo favorável mediano e P75
  - Direção do primeiro break (high ou low)
  - Continuação 60min após break
```

### 3.3 Alinhamento da 1ª vela com a janela

```
Calcular:
  - % dos dias em que first_candle_dir == win_dir
  - % dos dias em que win_dir == primeiro extremo rompido após janela
  - % de continuação 60min após o break
  
Reportar a "cadeia preditiva":
  1ª vela → X% → direção da janela → Y% → primeiro break → Z% → continuação
```

---

## ETAPA 4 — FORMATO DE SAÍDA

### 4.1 Relatório em HTML interativo

Gere um arquivo HTML completo com:

- **Abas navegáveis** (sem dependência de servidor — JavaScript puro)
- **Aba 1: Resumo Executivo** — todos os achados em uma página
- **Aba 2: 5 Padrões de Swing** — ranqueados por frequência e χ²
- **Aba 3: Contexto da Janela** — range, % do dia, extremos
- **Aba 4: Setup 1 — ORB** — regras completas, métricas, alertas
- **Aba 5: Setup 2 — Filtro direcional** — cadeia preditiva
- **Aba 6: Setup 3 — Extremo do dia** — S/R, hold, regras
- **Aba 7: Watchlist** — janelas e condições para monitorar
- **Aba 8: Dados Completos** — tabelas e gráficos de barras

Requisitos técnicos do HTML:
```
- Chart.js via CDN (cloudflare)
- Gráficos: histograma de range, barras de swings por hora,
            barras de candles de reversão, barras por dia da semana
- Cards com borda colorida por categoria (azul / verde / âmbar / vermelho)
- Badges de status: confiança alta / média / fraca / n<30
- Barra de progresso de confiança (0–100%)
- Tabelas com bordas leves
- Sem dependência de CSS externo ou servidor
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
```

---

## ETAPA 5 — ITERAÇÃO

Após entregar o relatório:
- Confirme se algum achado deve ser refinado
- Aceite restrições adicionais do usuário (ex: "só analisar highs", "excluir segundas-feiras")
- Reprocesse e atualize o HTML com os novos filtros

---

## CHECKLIST PARA A IA

Antes de entregar o relatório final, confirme internamente:

- [ ] Todos os dados foram parseados sem NaN residual?
- [ ] Os timestamps estão no fuso correto?
- [ ] O ZigZag foi rodado com todos os limiares solicitados?
- [ ] Chi-quadrado foi calculado para concentração horária?
- [ ] Mann-Whitney foi calculado para comparação de hold entre sessões?
- [ ] O ORB foi backtestado com lógica de fechamento (não intracandle)?
- [ ] Todos os subgrupos com n<30 estão sinalizados?
- [ ] O HTML pode ser aberto diretamente no browser sem servidor?

---

*Prompt desenvolvido para análise quantitativa de mercado intradiário. Adapte os parâmetros em [colchetes] para seu instrumento e contexto.*
