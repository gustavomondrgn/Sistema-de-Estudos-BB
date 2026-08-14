# Estrutura da prova e edital

**Referência:** último edital do Banco do Brasil (2023), banca **CESGRANRIO**, cargo **Escriturário — Agente Comercial**.

Enquanto o edital 2026 não sai, é essa a base de estudo — é o que existe de mais atualizado, e é sobre ela que a concorrência está estudando agora.

---

## Prova objetiva — 70 questões, 100 pontos

### Conhecimentos Básicos — 25 questões, 32,5 pontos

| Disciplina | Questões | Valor | Pontos | % da prova |
|---|---:|---:|---:|---:|
| Língua Portuguesa | 10 | 1,5 | 15,0 | 15,0% |
| Língua Inglesa | 5 | 1,0 | 5,0 | 5,0% |
| Matemática | 5 | 1,5 | 7,5 | 7,5% |
| Atualidades do Mercado Financeiro | 5 | 1,0 | 5,0 | 5,0% |

### Conhecimentos Específicos — 45 questões, 67,5 pontos

| Disciplina | Questões | Valor | Pontos | % da prova |
|---|---:|---:|---:|---:|
| Matemática Financeira | 5 | 1,5 | 7,5 | 7,5% |
| Conhecimentos Bancários | 10 | 1,5 | 15,0 | 15,0% |
| Conhecimentos de Informática | 15 | 1,5 | **22,5** | **22,5%** |
| Vendas e Negociação | 15 | 1,5 | **22,5** | **22,5%** |

**Informática + Vendas e Negociação = 45% da prova.** Somando Conhecimentos Bancários, os três blocos chegam a 60%.

---

## Critérios eliminatórios

Falhar em **qualquer um** destes elimina, independentemente da nota final:

| Critério | Exigência |
|---|---|
| Pontuação total | ≥ 50% dos 100 pontos |
| Conhecimentos Básicos | ≥ 50% dos 32,5 pontos |
| Conhecimentos Específicos | ≥ 50% dos 67,5 pontos |
| Nenhuma disciplina zerada | Nota zero em qualquer matéria elimina |
| Redação | ≥ 70 dos 100 pontos |

O último é o mais traiçoeiro: uma disciplina pequena e negligenciada custa o concurso inteiro. É a razão de o cronograma deste sistema ter piso de 1h semanal por disciplina.

Os quatro primeiros critérios ficam em checagem permanente na tela de Visão Geral, recalculados a cada build.

---

## Redação

- Texto **dissertativo-argumentativo** em prosa
- Vale 100 pontos
- **Eliminatória, não classificatória**

O detalhe estratégico: tirar 100 e tirar 71 dão exatamente a mesma classificação — só a nota da objetiva classifica. Tirar 69 acaba com o concurso, por melhor que tenha sido a objetiva.

Consequência prática: **garantir 70 com folga e parar por aí**. Tempo gasto tentando tirar 90 na redação é tempo que renderia pontos de verdade na objetiva.

Quem já escreve bem pode espaçar os treinos (uma a cada duas ou três semanas). Quem não tem prática precisa treinar semanalmente até a nota estabilizar acima do corte com margem.

---

## Notas de corte de 2023 — referência

O concurso ofertou 6.535 vagas distribuídas em 158 microrregiões, e o corte variou brutalmente conforme a região:

| Região | Corte aproximado |
|---|---:|
| Microrregião 59 — Rio de Janeiro | **85** (recorde) |
| São Paulo capital | 80+ |
| Maioria das microrregiões do interior | 52 a 70 |
| Amapá (MR 10) | 58 |
| Pará (MR 075) | 52 |

**A escolha da microrregião é uma decisão estratégica de peso comparável ao estudo.** A mesma nota que fica fora no Rio entra com folga em várias regiões do interior.

→ Preencha `candidato.microrregiao` e `candidato.uf` em `dados/config.json` assim que decidir, e ajuste `metas.nota_alvo` para o corte histórico daquela região. A meta padrão do sistema é 82 pontos — agressiva o bastante para cobrir a maioria das capitais.

---

## O que deve mudar no edital 2026

A tendência apontada é a criação de uma disciplina própria de **Compliance e Ética**, hoje diluída dentro de Conhecimentos Bancários (lavagem de dinheiro, lei anticorrupção, LGPD, sigilo bancário, ética).

Se isso acontecer, a representatividade das demais disciplinas muda — a aposta é que **Informática perca peso**.

**Como o sistema lida com isso:** Compliance e Ética já existe em `config.json` como disciplina com peso **zero** e 8 tópicos rastreáveis em `edital.json`. Ela aparece marcada como "prevista" no painel, não entra em nenhum cálculo, e no dia em que o edital sair basta preencher `questoes` e `pontos` — o cronograma, a nota projetada e o ranking de prioridades se reajustam sozinhos no próximo build.

Até lá, o conteúdo continua coberto pelos tópicos `cb-28` a `cb-33` de Conhecimentos Bancários, que estão marcados com essa observação.

---

## Cargos

Ambos exigem apenas **ensino médio completo**, com remuneração e jornada idênticas.

| | Agente Comercial | Agente de TI |
|---|---|---|
| Atuação | Agência: atendimento, abertura de conta, oferta de produtos | Sistemas, aplicativo, bastidores |
| Conteúdo | Português, Matemática, Bancários, Vendas, Informática | Técnico, aprofundado em TI |
| Concorrência 2023 | **10× mais inscritos** | Muito menor |

Não há requisito de formação em TI para o segundo cargo — só que, na prática, quem escolhe já é da área.

Este sistema está configurado para **Agente Comercial**.

---

## Fontes

- [Estratégia Concursos — edital BB 2023](https://www.estrategiaconcursos.com.br/blog/concurso-banco-do-brasil-edital-publicado-2023/)
- [Você Concursado — edital verticalizado BB/CESGRANRIO](https://voceconcursado.com.br/blog/edital-verticalizado-bb-cesgranrio/)
- [Aprova Concursos — pontos importantes do edital](https://www.aprovaconcursos.com.br/noticias/concurso-banco-do-brasil-2023-pontos-importantes-do-edital/)
- [Nova Concursos — notas de corte BB 2023](https://www.novaconcursos.com.br/portal/artigos/concurso-banco-do-brasil-2023-nota-de-corte-do-ultimo-certame/)
- [Provas oficiais CESGRANRIO 2023 (PCI Concursos)](https://www.pciconcursos.com.br/provas/download/escriturario-agente-comercial-banco-do-brasil-cesgranrio-2023)
