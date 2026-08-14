# Integração com o Anki

Sim, dá para conectar. O painel lê suas estatísticas diárias direto da coleção do Anki — sem digitar nada à mão, e sem que nenhum dado saia da sua máquina.

---

## Como funciona

O Anki tem um add-on chamado **AnkiConnect** que abre um servidor HTTP local em `http://127.0.0.1:8765`. O script `scripts/anki-sync.mjs` conversa com esse servidor, lê o histórico de revisões e grava em `dados/anki.json`.

A comunicação é toda local — o script fala com o Anki rodando na sua máquina, ponto.

---

## Instalação (uma vez só)

1. No Anki: **Ferramentas → Complementos → Obter complementos**
2. Cole o código: **`2055492159`**
3. **Reinicie o Anki**

Pronto. A partir daí, com o Anki aberto:

```
atualizar.cmd anki
```

Isso sincroniza o Anki, importa provas pendentes, recalcula e abre o painel.

Ou, separadamente:

```
node scripts/anki-sync.mjs              # últimos 180 dias
node scripts/anki-sync.mjs --dias 730   # dois anos de histórico
```

Na primeira vez, vale puxar o histórico longo (`--dias 730`) para o painel já nascer com a série completa.

---

## O que é capturado

Por dia, a partir do log de revisões da sua coleção:

| Métrica | Origem |
|---|---|
| Cards revisados | contagem de revisões no dia |
| Acertos | revisões em que o botão **não** foi "Errei"/Again |
| Tempo | soma da duração real de cada revisão |
| Por deck | as mesmas métricas quebradas por deck |
| Fila pendente | cards vencidos no momento da sincronização |

O script respeita a **hora de virada do dia** configurada no seu Anki (padrão 4h da manhã), então uma revisão feita às 2h conta no dia anterior — igual ao que o próprio Anki mostra.

---

## Ligando decks a disciplinas

Para que o desempenho no Anki apareça quebrado por matéria, mapeie seus decks em `dados/anki.json`:

```json
"mapa_decks_disciplinas": {
  "BB::Conhecimentos Bancários": "bancarios",
  "BB::Informática": "informatica",
  "BB::Vendas e Negociação": "vendas"
}
```

Os ids válidos de disciplina são os de `config.json`: `portugues`, `ingles`, `matematica`, `atualidades`, `matfin`, `bancarios`, `informatica`, `vendas`, `compliance`.

---

## O que a tela mostra

- **Cards em 30 dias** e média diária contra a meta (`metas.anki_meta_dia`, padrão 120)
- **Taxa de acerto** dos últimos 30 dias
- **Sequência** de dias consecutivos revisando
- **Fila pendente** — o número que mais importa vigiar

Sobre a fila pendente: cards vencidos acumulam em juros compostos. Dois dias sem revisar viram uma fila de 300 cards que consome uma semana para limpar. O sistema alerta quando a média diária cai abaixo de 60% da meta, justamente para pegar isso cedo.

O heatmap de constância na tela de Visão Geral também mostra os cards do Anki no tooltip de cada dia, junto com horas de estudo e questões resolvidas.

---

## Se preferir preencher à mão

Não é obrigatório instalar o add-on. Basta acrescentar entradas em `dados/anki.json`:

```json
"dias": [
  { "data": "2026-08-14", "revisoes": 145, "acertos": 126, "tempo_min": 27, "pendentes": 0 }
]
```

O painel funciona igual — a integração só poupa a digitação.

---

## Problemas comuns

| Sintoma | Causa |
|---|---|
| "Não consegui falar com o AnkiConnect" | Anki fechado, ou add-on não instalado / Anki não reiniciado após instalar |
| Nenhuma revisão encontrada | Janela curta demais — tente `--dias 730` |
| Números diferentes dos do Anki | Confira a hora de virada do dia nas preferências do Anki |
