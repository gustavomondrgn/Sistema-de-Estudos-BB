# Cronograma e ciclo de estudos

O cronograma deste sistema não é uma tabela fixa que envelhece — é **recalculado a cada build** a partir do seu desempenho real. Conforme você melhora numa matéria, ela perde horas; conforme você trava em outra, ela ganha.

---

## Como as horas são distribuídas

Cada disciplina recebe uma pontuação:

```
score = representatividade_na_prova × fator_dificuldade × bônus

fator_dificuldade = 0,6 + 0,8 × (dificuldade / 10)
```

Ou seja: dificuldade 0 encolhe a fatia para 0,6× do que o peso sozinho daria; dificuldade 10 a expande para 1,4×. O peso na prova continua sendo o eixo principal — a dificuldade modula, não domina.

Depois: cada disciplina recebe o **piso** de 1h/semana, e o que sobra das horas semanais é rateado proporcionalmente aos scores.

### De onde vem a "dificuldade"

Aqui está o mecanismo que faz o sistema aprender:

| Situação | Fonte da dificuldade |
|---|---|
| Menos de 30 questões registradas na disciplina | Seu diagnóstico subjetivo (`dados/diagnostico.json`) |
| 30 questões ou mais | **Dificuldade medida**: `(1 − taxa de acerto) × 10` |
| No meio do caminho | Mistura das duas, ponderada pelo tamanho da amostra |

Isso resolve o problema clássico de autoavaliação: no começo você chuta, mas o chute vai sendo substituído por medição à medida que o dado chega. Você não precisa fazer nada — basta registrar questões.

### Bônus qualitativo

`ciclo.bonus` em `config.json` permite empurrar uma disciplina além do que o peso justifica. O padrão é **Bancários ×1,25**, pelo argumento de que é a matéria mais extensa do edital, é o dia a dia do cargo, e se reaproveita em qualquer outro concurso da área bancária.

Para ajustar, é só editar:

```json
"bonus": { "bancarios": 1.25, "informatica": 1.1 }
```

---

## Disciplinas de estudo diário

`ciclo.diarias_obrigatorias` define quais matérias aparecem **todos os dias** na grade semanal: Conhecimentos Bancários, Vendas e Negociação e Informática. Juntas concentram 60% da prova e o conteúdo mais extenso.

As demais rodam ao longo da semana, sempre com pelo menos 1h — o piso existe para que nenhuma matéria seja esquecida a ponto de virar risco de zerar.

A grade que aparece no painel é **sugestão de distribuição**, não camisa de força. O que importa é bater as horas da semana; se você trocar terça por quinta, nada quebra.

---

## Divisão do tempo: teoria, questões e revisão

Duas fases distintas.

### Antes de fechar o edital

Prioridade em avançar no conteúdo, com revisão já rodando em paralelo sobre o que ficou para trás. Sem isso, quando você chegar no fim do edital, o começo terá evaporado.

### Depois de fechar o edital

Referência do método: **15 minutos de revisão para cada 1 hora de estudo** — ou seja, 25% revisão / 75% questões. É o que `ciclo.pct_tempo_revisao` controla.

Por que separar, se resolver questão também é revisar? Porque questão antiga só cobre **o que já caiu**. Existem tópicos do edital que nunca viraram questão e que continuam podendo cair. Revisão por resumo ou flashcard cobre esses; questão, não.

---

## Redação no ciclo

`ciclo.redacoes_por_semana` = 1 por padrão, alocada no sábado na grade.

Ajuste conforme o resultado, e não conforme a sensação:

| Situação | Frequência |
|---|---|
| Nunca fez redação, ou última nota < 70 | 2 por semana |
| Nota entre 70 e 80 | 1 por semana |
| Nota consistente acima de 85 | 1 a cada 2 ou 3 semanas |

Lembre que a redação é eliminatória e **não** classificatória: passar de 70 com folga encerra o problema. Perseguir 95 é desperdiçar tempo que renderia pontos reais na objetiva.

---

## Planejado × executado

A tela de Cronograma confronta as horas planejadas com as horas efetivamente registradas em `dados/sessoes.json`, disciplina por disciplina, na semana corrente.

Um cronograma que ninguém confere é decoração. Se a execução ficar abaixo de 70% por semanas seguidas, o sistema emite alerta — e a leitura correta quase sempre não é "preciso me esforçar mais", é **`metas.horas_estudo_semana` está irreal**. Um cronograma de 28h cumprido pela metade rende menos que um de 18h cumprido inteiro, porque o de 18h você consegue planejar em cima.

---

## Parâmetros ajustáveis

Todos em `dados/config.json`:

| Parâmetro | Padrão | O que faz |
|---|---|---|
| `metas.horas_estudo_semana` | 28 | Total de horas a distribuir |
| `metas.dias_estudo_semana` | 7 | Divisor da média diária |
| `metas.questoes_meta_semana` | 350 | Meta de volume de questões |
| `metas.aproveitamento_alvo_questoes` | 85 | Taxa de acerto perseguida **em todas** as disciplinas |
| `ciclo.piso_horas_semana_por_disciplina` | 1 | Mínimo por matéria |
| `ciclo.pct_tempo_revisao` | 25 | Fatia do tempo em revisão pura |
| `ciclo.fator_dificuldade_min` / `_max` | 0,6 / 1,4 | Amplitude da modulação por dificuldade |
| `ciclo.diarias_obrigatorias` | bancarios, vendas, informatica | Matérias de todo dia |
| `ciclo.bonus` | bancarios: 1,25 | Ajuste qualitativo |

Mudou qualquer coisa aí, rode `atualizar.cmd` e o painel inteiro se refaz.
