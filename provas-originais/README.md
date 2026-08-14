# Provas originais — arquivo

Aqui ficam os **arquivos brutos** das provas: PDFs, fotos, prints, o gabarito oficial e o registro das suas respostas. É o arquivo morto — nada aqui é lido pelo sistema.

O que o sistema lê é o JSON gerado em `dados/provas/`. Esta pasta existe para que a fonte original nunca se perca: se um cálculo parecer estranho daqui a três meses, dá para voltar ao papel.

---

## Estrutura

```
provas-originais/
└── <ano>-<concurso>-<cargo>/
    ├── prova/              o caderno de questões (PDF, fotos, scans)
    ├── gabarito/           o gabarito oficial da banca
    └── minhas-respostas/   o que VOCÊ marcou
```

Já criei três pastas:

| Pasta | Concurso |
|---|---|
| `2023-bb-agente-comercial/` | BB 2023 — CESGRANRIO — Escriturário / Agente Comercial |
| `2021-bb-escriturario/` | BB 2021 — CESGRANRIO — Escriturário |
| `2018-bb-escriturario/` | BB 2018 — CESGRANRIO — Escriturário |

Para outras provas (simulados, provas de outros bancos), crie uma pasta nova no mesmo padrão.

---

## Como usar

**1. Jogue os arquivos aqui.** Nome e formato não importam — PDF, JPG, print, o que for. Se tiver várias provas (A, B, C), separe por nome de arquivo.

**2. Registre suas respostas** em `minhas-respostas/`. A forma mais rápida é um `.txt` com a sequência corrida:

```
1-10   C E B A D C B E A A
11-20  D B C E A E A B C D
```

Ou só a sequência inteira, sem espaços. Qualquer formato legível serve — inclusive foto do cartão-resposta preenchido.

**3. Me avisa.** Eu leio, monto o arquivo de importação em `entrada/`, rodo o importador e o build, e te devolvo a análise.

Se quiser fazer sozinho: o formato de importação está em [`entrada/_MODELO.txt`](../entrada/_MODELO.txt), e o comando é `atualizar.cmd`.

---

## Sobre provas de anos anteriores

**Elas não têm a mesma estrutura da de 2023.** Antes de 2023 o cargo era "Escriturário" sem a divisão entre Agente Comercial e Agente de TI, e a distribuição de questões e pesos era outra.

Isso não é problema — o importador aceita a estrutura de cada prova:

- **`faixas:`** define quais questões são de qual disciplina naquela prova específica
- **`pesos:`** (opcional, no JSON) sobrescreve o valor por questão quando a pontuação da prova antiga era diferente

O sistema calcula a nota bruta com os pesos daquela prova **e** normaliza para a escala de 100 pontos, para que as notas fiquem comparáveis entre anos no gráfico de evolução.

Vale a ressalva de leitura: uma prova de 2018 mede sua base, não sua prontidão para 2026. Disciplinas que mudaram muito de recorte — sobretudo Atualidades do Mercado Financeiro, onde Pix, Open Finance e Drex nem existiam — vão dar sinal fraco. Bancários, Português, Matemática e Matemática Financeira envelhecem bem e continuam calibrando com precisão.

---

## Por que isso vale a pena

Prova antiga inteira, cronometrada, é o dado mais denso da preparação. Lote de questão avulsa mede conhecimento; prova inteira mede também resistência, gestão de tempo e a decisão de chutar ou pular — que é onde muita gente perde pontos que já tinha.

Resolver 2018, 2021 e 2023 em sequência dá três pontos de calibração da mesma banca. Quando o edital 2026 sair, você já vai saber onde está seu piso real, não sua impressão sobre ele.
