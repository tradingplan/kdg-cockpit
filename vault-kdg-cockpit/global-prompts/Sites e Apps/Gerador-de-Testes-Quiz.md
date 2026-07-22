# Prompt reutilizável — Gerador de testes/quiz interativos

Copie o bloco abaixo, preencha os colchetes [...] e envie para o Claude sempre que quiser criar um novo teste interativo (dosha, perfil, personalidade, diagnóstico etc.) a partir de qualquer material de referência.

---

## PROMPT

Quero criar um aplicativo de teste/quiz interativo, autocontido em um único arquivo HTML (CSS e JS embutidos, sem dependências externas além de fontes web opcionais).

**1. Fonte de conteúdo**

Estou anexando o material de referência em [formato: PDF / CSV / TXT / imagem(ns) - pode ser mais de um]. Extraia dele:
- As perguntas ou características a avaliar
- As opções de resposta e a categoria/perfil que cada uma representa
- Os textos descritivos de cada perfil/resultado (características, pontos fortes, alertas, recomendações etc.)
- Qualquer lógica de combinação entre perfis (ex: resultados mistos, duplos, empates), se existir no material

Se o material não trouxer alguma dessas partes prontas (ex: só uma tabela de perguntas, sem os textos de resultado), sinalize o que falta e proponha um conteúdo coerente com o resto do material antes de construir o app - não invente dados factuais, mas pode redigir textos de apoio no mesmo tom.

**2. Identidade visual / design system**

[Escolha uma opção:]
- Aplique a identidade visual de [nome da marca]: cores [hex ou descrição], tipografia [nomes das fontes ou estilo desejado], tom visual [ex: minimalista, orgânico, editorial, lúdico].
- Ou: não tenho um design system definido - crie uma identidade visual original e coerente com o tema do teste (evite os defaults genéricos de IA: fundo bege com sotaque terracota, fundo preto com verde-neon, ou grade jornalística de regras finas).

**3. Estrutura do teste**

- Tela inicial com título, breve explicação do teste, campo de nome opcional e botão de início
- Perguntas exibidas uma por vez, com barra de progresso e opções em ordem embaralhada
- Avanço automático ao selecionar uma resposta, com opção de voltar
- Tela de resultado com: perfil dominante, gráfico visual da proporção entre os perfis (barras, donut etc.), textos descritivos organizados em blocos ou acordeões, e tratamento explícito para resultados mistos/empatados quando a lógica do material permitir
- Botão de compartilhar resultado (Web Share API com fallback de copiar para a área de transferência) e botão de refazer o teste

**4. Requisitos técnicos**

- Arquivo único, self-contained, responsivo (mobile-first)
- Acessível: foco visível no teclado, contraste adequado, respeita prefers-reduced-motion
- Sem localStorage/sessionStorage (não suportado em artifacts) - manter estado em variáveis JS da sessão

---

### Dicas de uso

- Anexe múltiplos arquivos de uma vez (ex: um PDF com o teste + uma planilha CSV com dados de pontuação + imagens do logo) - o Claude consegue combinar as fontes.
- Se quiser reaproveitar a estrutura de código de um teste anterior só trocando o conteúdo e as cores, diga isso explicitamente: "use a mesma estrutura do teste de Doshas que fizemos, mas com o conteúdo e cores deste novo material."
- Para testes com pontuação numérica (não categórica), descreva a regra de cálculo no material ou no próprio prompt (ex: "some os pontos de cada resposta e classifique por faixas").
