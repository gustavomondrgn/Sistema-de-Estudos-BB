# Metodologia

Base: **"Como EU Estudaria do ZERO para o Concurso do Banco do Brasil em 2026 — PASSO a PASSO Completo"**, do prof. Renan Duarte (publicado em 14/05/2026, 35 min).
Transcrição integral em [`00-transcricao-video-renan-duarte.md`](00-transcricao-video-renan-duarte.md) — cópia pessoal para consulta.

Este documento é a síntese acionável: o que o vídeo propõe e como cada peça virou mecanismo dentro do sistema.

---

## O argumento central

Concurso do BB exige apenas nível médio. Isso significa concorrência enorme e nota de corte alta — em 2023 foi de ~52 pontos em regiões de baixa concorrência a **85 pontos** na microrregião mais disputada do Rio de Janeiro.

Com corte nessa altura, **não existe espaço para ser excelente em duas matérias e mediano no resto**. A afirmação mais importante do vídeo é aritmética:

> Vale mais estar com 85% em todas as matérias do que com 95% em Conhecimentos Bancários e 80% no resto.

E o erro que tira gente do concurso não é ir mal no geral — é ir muito bem em quase tudo e perder duas ou três questões numa matéria pequena que foi negligenciada. Somado ao critério de que **zerar qualquer disciplina elimina**, o objetivo da preparação não é maximizar a nota média: é **eliminar os pontos fracos**.

Todo o sistema é construído em cima disso. É por isso que a tela de Prioridades ordena as disciplinas por *pontos em risco* e não por nota — a pergunta certa não é "onde eu vou bem?", é "onde eu estou perdendo pontos?".

---

## As 9 etapas

### 1. Escolher o cargo

Dois cargos esperados, ambos exigindo só nível médio:

| | Agente Comercial | Agente de TI |
|---|---|---|
| Função | O bancário tradicional: atende na agência, abre conta, oferece serviços | Bastidores: aplicativo, sistemas do banco |
| Conteúdo | Mais acessível — boa parte já vista no ensino médio | Técnico, voltado a quem já é da área |
| Concorrência | **10× mais inscritos** no último concurso | Muito menor |
| Remuneração e jornada | Iguais | Iguais |

Conteúdo mais fácil não significa prova mais fácil — significa concorrência maior, que é exatamente o que empurra a nota de corte para cima.

→ **No sistema:** `dados/config.json` → `candidato.cargo`. Trocar para `agente_ti` exige refazer a lista de disciplinas e pesos em `prova.disciplinas`.

### 2. Ler o edital e mapear os pesos

Não basta saber quais matérias caem: é preciso saber **quanto cada uma vale**. Informática e Vendas e Negociação valiam 22,5% cada uma no último edital — juntas, quase metade da prova objetiva.

E é preciso descer ao nível dos itens: dentro de Português, quais tópicos; dentro de Atualidades, quais temas. É isso que se estuda, não a matéria em abstrato.

→ **No sistema:** [`02-edital-estrutura-prova.md`](02-edital-estrutura-prova.md) e `dados/edital.json`, com os 150 tópicos rastreados individualmente.

### 3. Diagnóstico pessoal

Ninguém começa do zero absoluto: quem fez ensino médio já estudou Português e Matemática; quem é da área de TI já tem Informática; quem é de economia já viu sistema financeiro.

Autoavaliar a dificuldade em cada disciplina, de 0 a 10.

Por que isso importa: Inglês vale só 5% da prova. Olhando só o peso, seria racional ignorar. Mas se você tem dificuldade real em Inglês, corre o risco de errar tudo — e aí a matéria de 5% custa o concurso, por conta do critério de não zerar.

→ **No sistema:** `dados/diagnostico.json`. Enquanto uma disciplina tem menos de 30 questões registradas, essa nota subjetiva é o que alimenta o cálculo. Passando disso, o sistema troca a percepção pela **dificuldade medida** (derivada da taxa de acerto real) — e a nota subjetiva vira só histórico.

### 4. Definir o tempo de cada disciplina

O cruzamento das duas etapas anteriores: **representatividade na prova × dificuldade pessoal**. Matéria pesada e difícil recebe muito tempo; matéria leve e dominada recebe pouco — mas nunca zero.

→ **No sistema:** o gerador de cronograma faz isso automaticamente. Fórmula, parâmetros e como ajustar em [`03-cronograma-e-ciclo.md`](03-cronograma-e-ciclo.md).

### 5. Montar o cronograma

O exemplo do vídeo, para 4h/dia: estudo **diário** de Conhecimentos Bancários, Vendas e Negociação e Informática; as demais disciplinas rodando ao longo da semana, com **pelo menos 1h de cada uma por semana**.

Conhecimentos Bancários merece tratamento especial mesmo além do seu peso na prova: é a matéria mais extensa, é o dia a dia do cargo e se reaproveita em qualquer outro concurso da área bancária.

→ **No sistema:** `ciclo.diarias_obrigatorias` e `ciclo.bonus` no config. O bônus de 1,25× em Bancários é exatamente esse ajuste qualitativo.

### 6. Escolher o material

Videoaula, PDF ou os dois — é individual. O critério de escolha não é preferência, é **retenção**: se você assistiu 30 minutos de aula e não reteve nada, os 30 minutos foram perdidos, independentemente de você ter gostado do formato.

O único item tratado como não-negociável no vídeo é uma **plataforma de questões**. O objetivo final da preparação é chegar na prova e marcar a alternativa certa — então é preciso virar especialista em resolver questões, não em consumir conteúdo.

### 7. Fechar o edital

Passar por 100% do conteúdo programático. É pré-requisito, não conquista — a etapa que de fato diferencia vem depois.

→ **No sistema:** tela Edital. O sistema calcula o ritmo semanal necessário para fechar até a data da prova.

### 8. Rotina de revisão — a etapa que separa

A afirmação mais forte do vídeo: revisão é **mais importante que resolver questões** e é o que separa quem passa de quem fica perto. E é justamente a etapa que a maioria negligencia.

O motivo é a curva de esquecimento. Sem nenhuma revisão, a partir do momento em que você fecha o material:

| Tempo depois | Conteúdo perdido |
|---|---|
| 20 minutos | ~42% |
| 24 horas | ~67% |
| 31 dias | ~79% |
| 2 meses | ~90% |

Três formas de revisar, escolhidas pelo que funciona para você:

1. **Releitura do material** com as marcações e anotações feitas no primeiro contato
2. **Resumos** — os seus (mais eficazes, porque miram o que *você* esquece) ou os do curso (quando não há tempo de fazer os seus)
3. **Flashcards** — pergunta com resposta escondida, no Anki

A vantagem específica do flashcard: resolver questão antiga limita você ao que **já caiu** em concurso, sem garantia de repetição. Flashcard cobre tópicos do edital que ainda não viraram questão.

Revisar deve começar **antes** de fechar o edital, à medida que o conteúdo avança — senão, ao chegar no fim, o começo já evaporou.

→ **No sistema:** [`04-revisoes.md`](04-revisoes.md). Marcou um tópico como concluído no edital, a fila D+1 / D+7 / D+30 / D+90 se monta sozinha, com retenção estimada por tópico.

### 9. Questões + mensuração contínua

Depois de fechar o edital, o vídeo propõe **separar explicitamente** o tempo de revisão do tempo de questões — na proporção de referência de 15 minutos de revisão para cada 1h de estudo.

Por que separar, se resolver questão também revisa? Porque questão só cobre o que já caiu. São funções diferentes.

E aqui entra o motivo de existir este dashboard: resolver questões produz **dado**. Você mede quanto acertou em cada disciplina na semana, identifica onde o percentual está mais baixo, e **ajusta a preparação** — mais revisão naquela matéria; se não bastar, volta para a teoria. É um ciclo fechado, contínuo, não uma avaliação de fim de curso.

→ **No sistema:** telas Desempenho e Prioridades. O ciclo é: registra questões → o sistema recalcula pontos em risco → a próxima ação aponta onde investir → o cronograma se reajusta sozinho na próxima build.

---

## O que o sistema acrescenta ao vídeo

O vídeo descreve o método; ele não diz como operacionalizar a mensuração. Estas peças são acréscimos:

| Acréscimo | Por quê |
|---|---|
| **Pontos em risco** = peso × (1 − taxa de acerto) | Converte "vou mal em Informática" numa quantidade de pontos. Torna a priorização comparável entre disciplinas de pesos diferentes. |
| **Nota projetada** com nível de confiança | Uma nota estimada sem indicar de onde ela vem é perigosa. O sistema mistura diagnóstico subjetivo e medição real, e informa a proporção. |
| **Checagem eliminatória permanente** | Os quatro critérios de corte ficam na tela principal. Nota alta com um corte reprovado é zero. |
| **Retenção estimada por tópico** | A curva de esquecimento vira fila ordenada de revisão, em vez de intuição. |
| **Análise questão a questão de prova** | Mapa de acertos e ranking dos tópicos que mais derrubaram — o plano de correção sai do dado, não do "preciso estudar mais". |
| **Planejado × executado** | O cronograma só vale se for cumprido. Sem esse confronto, ele vira decoração. |

---

## Fonte

Renan Duarte — [Como EU Estudaria do ZERO para o Concurso do Banco do Brasil em 2026](https://www.youtube.com/watch?v=FYl5tPxAzaQ) (14/05/2026).
