# Sistema BB — Painel de Aprovação

Sistema pessoal de planejamento e mensuração de desempenho para o concurso do **Banco do Brasil — Escriturário / Agente Comercial**.

Construído sobre a metodologia do vídeo [Como EU Estudaria do ZERO para o Concurso do Banco do Brasil em 2026](https://www.youtube.com/watch?v=FYl5tPxAzaQ) (prof. Renan Duarte), com os pesos, cortes e conteúdo programático reais do último edital (BB 2023, CESGRANRIO).

---

## Começar

Duplo clique em **`atualizar.cmd`**. Ele recalcula tudo e abre o painel.

Voltando depois de um tempo? Leia [`ESTADO-ATUAL.md`](ESTADO-ATUAL.md) — onde o projeto parou, o que está pendente e qual decisão está em aberto.

Depois, [`COMO-USAR.md`](COMO-USAR.md) — o protocolo de operação.

Não precisa instalar nada: o painel é HTML puro, abre por duplo clique, funciona offline e não depende de internet. O único requisito é Node.js (que você já tem, via fnm — o `atualizar.cmd` acha sozinho).

---

## A ideia

O sistema existe para responder **uma pergunta**, todo dia:

> Se eu tenho uma hora agora, onde ela vale mais pontos na prova?

A resposta não é "onde eu vou mal" nem "o que vale mais na prova" — é o cruzamento dos dois. Uma matéria que vale 22,5% e onde você acerta 48% está deixando **11,7 pontos** na mesa. Uma que vale 5% e onde você acerta 90% está deixando 0,5. O sistema chama isso de **pontos em risco** e ordena tudo por essa métrica.

Três premissas do edital moldam o resto:

1. **A prova tem 100 pontos com pesos muito desiguais.** Informática e Vendas valem 22,5% cada; Inglês, 5%. Estudar por "matéria" em vez de por "ponto" distorce a prioridade.
2. **Zerar qualquer disciplina elimina.** Por isso nenhuma matéria pode cair abaixo do piso de 1h semanal, por menor que seja o peso dela.
3. **A redação é eliminatória e não classificatória.** Tirar 100 ou 71 dá a mesma classificação; tirar 69 acaba com o concurso. Garantir 70 com folga e parar.

---

## O que o painel mostra

**Visão geral** — Nota projetada na escala de 100 pontos, com o nível de confiança do cálculo. Checagem permanente dos quatro cortes eliminatórios. Alertas ordenados por gravidade e uma próxima ação recomendada. Heatmap de constância dos últimos 120 dias.

**Desempenho** — Taxa de acerto por disciplina contra a meta, evolução semanal, e a trajetória de cada matéria em small multiples.

**Prioridades** — O ranking de pontos em risco e um mapa peso × desempenho: o canto inferior direito é onde a preparação está sangrando.

**Cronograma** — Horas por disciplina, calculadas a partir do peso na prova modulado pela sua dificuldade real. Grade semanal e confronto planejado × executado.

**Edital** — Os 150 tópicos do conteúdo programático, com status, incidência estimada e o ritmo semanal necessário para fechar até a prova.

**Revisões** — Fila D+1 / D+7 / D+30 / D+90 gerada automaticamente das datas de conclusão, com retenção estimada por tópico e separação entre atrasadas, hoje e próximos 7 dias.

**Provas e simulados** — Nota simulada nos pesos oficiais, mapa de respostas questão a questão e ranking dos tópicos que mais derrubaram.

**Redação** — Evolução das notas contra o corte de 70 e histórico dos pontos fracos apontados.

**Anki** — Cards por dia, taxa de acerto, sequência e fila pendente, sincronizados direto da sua coleção.

---

## Como o sistema aprende

O ponto de partida é seu diagnóstico subjetivo de dificuldade. Mas conforme você registra questões, ele é substituído por **dificuldade medida**:

| Amostra na disciplina | Fonte da dificuldade |
|---|---|
| < 30 questões | seu diagnóstico |
| ≥ 30 questões | taxa de acerto real |
| entre os dois | mistura ponderada pelo tamanho da amostra |

Como o cronograma é derivado da dificuldade, ele se reajusta sozinho: matéria em que você melhora perde horas, matéria em que você trava ganha. Você não precisa replanejar nada — só registrar.

O painel sempre informa a **confiança** da projeção, para você saber quando está olhando uma medição e quando está olhando um chute informado.

---

## Estrutura

| Pasta | Papel |
|---|---|
| `dados/` | **Fonte da verdade.** Tudo que você registra. |
| `dashboard/` | O painel. Inteiramente derivado — nada aqui é fonte. |
| `scripts/` | Motor de cálculo, build, importador de provas, sync do Anki. |
| `entrada/` | Rascunhos de provas a importar. |
| `provas-originais/` | Arquivo bruto das provas: PDFs, gabaritos, cartões-resposta. |
| `docs/` | Metodologia, edital, cronograma, revisões, Anki. |

Toda regra de negócio vive num arquivo só: `scripts/lib/calc.mjs`. O dashboard apenas renderiza.

---

## Quando o edital 2026 sair

O sistema foi construído para absorver a mudança sem reescrita:

1. Preencher `concurso.data_prova_estimada` em `dados/config.json` — o planejamento inteiro passa a contar a partir da data real.
2. Conferir os pesos em `prova.disciplinas`. Se mudarem, é só editar os números: nota projetada, prioridades e cronograma se reajustam.
3. Se **Compliance e Ética** virar disciplina própria (a tendência apontada), ela já existe com peso zero e 8 tópicos rastreáveis — basta preencher `questoes` e `pontos`.
4. Definir a microrregião e ajustar `metas.nota_alvo` para o corte histórico dela.

---

## Documentação

- [`COMO-USAR.md`](COMO-USAR.md) — protocolo de operação e onde cada dado mora
- [`docs/01-metodologia.md`](docs/01-metodologia.md) — o método, etapa por etapa, e como virou mecanismo
- [`docs/02-edital-estrutura-prova.md`](docs/02-edital-estrutura-prova.md) — pesos, cortes, cargos, notas de corte históricas
- [`docs/03-cronograma-e-ciclo.md`](docs/03-cronograma-e-ciclo.md) — a fórmula de alocação de horas
- [`docs/04-revisoes.md`](docs/04-revisoes.md) — curva de esquecimento e repetição espaçada
- [`docs/05-anki.md`](docs/05-anki.md) — integração via AnkiConnect
- [`docs/00-transcricao-video-renan-duarte.md`](docs/00-transcricao-video-renan-duarte.md) — transcrição do vídeo-base, para consulta pessoal
