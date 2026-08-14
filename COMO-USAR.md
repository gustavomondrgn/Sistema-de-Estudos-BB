# Como usar

Protocolo de operação do sistema. A regra que rege tudo: **cada tipo de dado tem um lugar só**, e o painel é sempre derivado — nunca fonte.

---

## O ciclo básico

```
1. Você estuda / resolve questões / faz prova
2. Os dados entram em dados/*.json  (você ou eu registramos)
3. atualizar.cmd
4. O painel abre com tudo recalculado
```

Duplo clique em **`atualizar.cmd`** faz o caminho inteiro: importa provas de `entrada/`, recalcula e abre o painel.

| Comando | O que faz |
|---|---|
| `atualizar.cmd` | Importa provas pendentes, recalcula e abre o painel |
| `atualizar.cmd anki` | O mesmo, sincronizando o Anki antes (precisa do Anki aberto) |
| `atualizar.cmd build` | Só recalcula, sem abrir o navegador |
| `node scripts/build.mjs --standalone` | Gera `dashboard/painel.html`: o painel inteiro num arquivo só |

**Arquivo único.** `dashboard/painel.html` embute CSS, código e dados numa página só — dá para mandar por e-mail, abrir no celular ou guardar como snapshot de um momento da preparação. Ele traz também um conjunto de **dados de exemplo**, alternável pelo botão na barra lateral, para ver como as telas ficam com histórico cheio. O exemplo é sintético e vem sempre rotulado como tal.

---

## Como me mandar dados

Você manda no chat, no formato que for mais natural para você — foto, colado, digitado, printado. Eu converto e gravo no arquivo certo. **Não precisa formatar nada.** As seções abaixo descrevem só o que preciso saber para não ter que perguntar.

### Prova ou simulado inteiro

O caso mais valioso.

**Onde guardar os arquivos brutos:** `provas-originais/<ano>-<concurso>-<cargo>/`, já com pastas criadas para BB 2023, 2021 e 2018. PDF, foto, print — o que for. Detalhes em [`provas-originais/README.md`](provas-originais/README.md).

Preciso de três coisas:

1. **Qual prova** (banca, ano, cargo)
2. **O gabarito oficial**
3. **As suas respostas**

Se souber, mande também: quanto tempo levou, e quais questões você chutou ou ficou em dúvida.

Aceito em qualquer forma — inclusive as duas sequências corridas:

```
gabarito:  CEBADCBEAADBCEAEABCD...
respostas: CEBAACBEADDBCEAEABC-...
```

**O que eu devolvo:** nota simulada nos pesos oficiais, checagem dos quatro cortes eliminatórios, desempenho por disciplina, mapa questão a questão, ranking dos tópicos que mais derrubaram, e a leitura do que isso muda no cronograma. Tudo fica gravado em `dados/provas/` e passa a compor as séries históricas.

*(A mecânica interna está em `entrada/_MODELO.txt`, caso você queira importar sozinho.)*

### Lotes de questões do banco de questões

O básico é: **data, disciplina, quantas, quantas certas.**

> "Hoje: 40 de Bancários, acertei 33. 25 de Informática, acertei 14."

Se quiser análise mais fina, diga também o tópico e o tempo gasto. Quanto mais você amarrar ao tópico do edital, mais o sistema consegue apontar *onde* corrigir em vez de só *qual matéria*.

→ `dados/questoes.json`

### Horas de estudo

> "Segunda: 1h de Bancários teoria, 1h de Vendas questões, 30min de revisão."

Alimenta o heatmap de constância e o comparativo planejado × executado.

→ `dados/sessoes.json`

### Progresso no edital

> "Fechei política monetária e mercado de câmbio hoje."
> "Revisei os três primeiros tópicos de Vendas."

A fila de revisão D+1/D+7/D+30/D+90 se monta sozinha a partir das datas de conclusão.

→ `dados/edital.json`

### Redação

Data, tema, nota e — o mais útil — **o que a correção apontou como fraco**. Os pontos fracos recorrentes viram lista de trabalho.

→ `dados/redacoes.json`

### Anki

Se instalar o AnkiConnect, isso entra sozinho: `atualizar.cmd anki`. Passo a passo em [`docs/05-anki.md`](docs/05-anki.md).

---

## O que preencher você mesmo, uma vez

Duas coisas destravam boa parte da inteligência do sistema:

### 1. Diagnóstico pessoal

Em `dados/diagnostico.json`, sua dificuldade de **0 a 10** em cada disciplina (0 = domino, 10 = sofro):

```json
"atual": {
  "data": "2026-08-14",
  "notas": {
    "portugues": 3, "ingles": 2, "matematica": 5, "atualidades": 6,
    "matfin": 7, "bancarios": 4, "informatica": 8, "vendas": 5, "compliance": 6
  }
}
```

Enquanto isso estiver vazio, o cronograma distribui as horas só pelo peso das matérias — que é uma aproximação pior. E não precisa ser preciso: assim que houver 30 questões registradas numa disciplina, o sistema substitui o seu chute pela dificuldade **medida**.

Refaça a cada 30 dias — cada rodada vai para `historico`.

### 2. Microrregião e meta de nota

Em `dados/config.json`:

```json
"candidato": { "microrregiao": null, "uf": null },
"metas": { "nota_alvo": 82 }
```

A escolha da microrregião pesa quase tanto quanto o estudo: em 2023 o corte foi 85 no Rio e 52 no Pará. A mesma nota que fica fora numa entra com folga na outra. Quando você decidir a região, ajuste `nota_alvo` para o corte histórico dela.

---

## Onde cada coisa mora

```
BB-Aprovacao/
├── atualizar.cmd              ← duplo clique aqui
├── COMO-USAR.md               ← este arquivo
├── README.md
│
├── dashboard/                 ← o painel (gerado; não editar)
│   ├── index.html                abra este
│   ├── app.js  style.css
│   └── db.js                     gerado pelo build
│
├── dados/                     ← FONTE DA VERDADE. tudo que você registra vive aqui
│   ├── config.json               pesos, metas, cortes, parâmetros do ciclo
│   ├── edital.json               150 tópicos + status + datas de revisão
│   ├── diagnostico.json          autoavaliação de dificuldade
│   ├── questoes.json             lotes de questões resolvidas
│   ├── sessoes.json              horas de estudo
│   ├── redacoes.json             treinos de redação
│   ├── anki.json                 estatísticas diárias do Anki
│   ├── provas/                   provas e simulados completos
│   └── _computado.json           espelho do cálculo (gerado)
│
├── entrada/                   ← rascunho de provas a importar (.txt)
│
├── scripts/
│   ├── build.mjs                 recalcula tudo
│   ├── importar-prova.mjs        entrada/*.txt → dados/provas/*.json
│   ├── anki-sync.mjs             AnkiConnect → dados/anki.json
│   └── lib/calc.mjs              o motor: toda regra de negócio vive aqui
│
└── docs/
    ├── 00-transcricao-video-renan-duarte.md
    ├── 01-metodologia.md         o método e como virou mecanismo
    ├── 02-edital-estrutura-prova.md
    ├── 03-cronograma-e-ciclo.md
    ├── 04-revisoes.md
    └── 05-anki.md
```

**Regra de ouro:** nada em `dashboard/` é fonte. Apagar `db.js` não perde nada — o build refaz. Perder `dados/` perde tudo.

---

## As 9 telas

| Tela | Responde |
|---|---|
| **Visão geral** | Onde estou hoje? Vou passar? O que fazer agora? |
| **Desempenho** | Como estou em cada matéria, e estou melhorando? |
| **Prioridades** | Se eu tenho uma hora, onde ela vale mais pontos? |
| **Cronograma** | Quanto tempo em cada matéria, e estou cumprindo? |
| **Edital** | Quanto do conteúdo já fechei, e em que ritmo preciso ir? |
| **Revisões** | O que preciso revisar hoje, antes de abrir conteúdo novo? |
| **Provas** | Como fui na prova, e quais tópicos me derrubaram? |
| **Redação** | Estou acima do corte eliminatório com folga? |
| **Anki** | Estou mantendo a rotina de flashcards? |

---

## Se algo quebrar

O build valida os dados antes de calcular e aponta o problema com o arquivo e a linha:

```
Problemas encontrados nos dados:
 - questoes.json[7]: acertos (45) > total (40)
 - prova bb-2023: questão 12 com disciplina desconhecida "portugues2"
```

Corrija e rode de novo. Se `dashboard/index.html` abrir reclamando que falta `db.js`, é só rodar `atualizar.cmd`.
