# Sistema de revisões

A tese do método: revisão é a etapa que separa quem passa de quem chega perto — e é a que a maioria negligencia. Este documento explica como ela virou mecanismo automático.

---

## O problema

Sem revisão, conteúdo estudado se dissolve rápido:

| Tempo desde o estudo | Conteúdo perdido |
|---|---|
| 20 minutos | ~42% |
| 24 horas | ~67% |
| 31 dias | ~79% |
| 2 meses | ~90% |

O motivo é banal: você segue estudando outras matérias e nunca mais volta àquele conteúdo.

Numa preparação de meses para um edital de 150 tópicos, isso significa que **fechar o edital sem revisar produz quase nada**. Você chega na prova lembrando bem do último mês e vagamente do resto.

Com revisão espaçada — uma vez logo após estudar, depois uma vez por semana, depois uma vez por mês — o conteúdo migra para a memória de longo prazo e as revisões vão ficando mais raras e mais baratas.

---

## Como o sistema automatiza

Você faz **uma coisa só**: ao terminar um tópico, marca em `dados/edital.json`.

```json
{
  "id": "cb-07",
  "nome": "Política monetária: instrumentos, COPOM e taxa Selic",
  "status": "concluido",
  "concluido_em": "2026-08-14",
  "revisoes": []
}
```

A partir daí o sistema agenda sozinho as revisões em **D+1, D+7, D+30 e D+90** a partir da data de conclusão. Cada vez que você revisar, acrescente a data ao array:

```json
"revisoes": ["2026-08-15", "2026-08-21"]
```

E o sistema avança para o próximo intervalo. Depois do D+90, o ciclo passa a se repetir a cada 90 dias.

Os intervalos são configuráveis em `config.json` → `revisao.intervalos_dias`.

---

## Retenção estimada

Cada tópico ganha um percentual de retenção estimada:

```
retenção = 100 · e^(−dias desde a última revisão / S)

S = 8 · 2,4^(número de revisões já feitas)
```

A estabilidade `S` cresce a cada revisão — que é exatamente o efeito da repetição espaçada: quanto mais vezes você revisou, mais devagar esquece.

Na prática, com os intervalos padrão, cada revisão agendada cai com a memória entre ~55% e ~75%. Essa é a faixa em que revisar rende mais: cedo demais é desperdício, tarde demais vira reestudo.

**Isto é uma heurística de ordenação de fila, não uma medição.** Ela serve para responder "o que revisar primeiro" quando há 40 tópicos atrasados — não para afirmar que você lembra exatamente 63% de política monetária. Tópicos abaixo de 50% são marcados como críticos.

---

## Como usar a tela

A tela de Revisões separa a fila em três grupos:

1. **Atrasadas** — passou da data prevista. Prioridade absoluta.
2. **Hoje** — vencem hoje.
3. **Próximos 7 dias** — para reservar espaço na agenda.

A regra prática: **limpar a fila de atrasadas antes de abrir conteúdo novo.** Avançar no edital com 50 revisões atrasadas é construir sobre areia — você ganha tópicos novos no mesmo ritmo em que perde os antigos.

Se a fila de atrasadas cresce sem parar, o diagnóstico não é preguiça: é que `ciclo.pct_tempo_revisao` está baixo demais para o seu volume de conteúdo concluído. Aumente a fatia de revisão.

---

## Os três métodos de revisão

Escolha pelo que funciona para você — o balizador é retenção, não preferência.

### 1. Releitura do material

Passar pelas marcações e anotações que você fez no primeiro contato. Rápido, e só funciona se você de fato marcou bem na primeira leitura.

### 2. Resumos

**Seus próprios resumos** são mais eficazes, porque miram exatamente o que *você* tem dificuldade de lembrar. Mas nem todo mundo tem tempo hábil de resumir todas as matérias — nesse caso, resumo pronto do curso serve, com anotações suas por cima.

### 3. Flashcards (Anki)

Pergunta com a resposta escondida: você tenta lembrar antes de revelar.

A vantagem específica: **cobre o que questão de prova não cobre.** Ao estudar só por questões, você se limita ao que já caiu em concurso, sem garantia de repetição. Flashcard alcança tópicos do edital que ainda não viraram questão.

→ Veja [`05-anki.md`](05-anki.md) para conectar o Anki ao painel e ver o desempenho diário junto com o resto.

---

## Revisão não é a mesma coisa que resolver questões

As duas revisam, mas têm funções diferentes, e é por isso que o método manda separar o tempo:

| | Questões | Revisão |
|---|---|---|
| Cobertura | Só o que já caiu em concurso | Todo o edital |
| O que treina | Interpretar enunciado, gerir tempo, eliminar alternativa | Recuperar o conteúdo da memória |
| O que produz | **Dado de desempenho** para o dashboard | Retenção de longo prazo |

Você precisa das duas. A proporção de referência é 25% revisão / 75% questões, depois de fechado o edital.
