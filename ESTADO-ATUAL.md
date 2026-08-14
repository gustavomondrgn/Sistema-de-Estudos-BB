# Estado atual do projeto

**Última atualização:** 14/08/2026

Documento de retomada. Se você (ou eu) voltar depois de um tempo, comece por aqui.

---

## Onde as coisas estão

| | |
|---|---|
| **Projeto local** | `C:\Users\PICHAU\Desktop\Projetos\_PROJETOS PESSOAIS\BB-Aprovacao` |
| **Painel** | `dashboard/index.html` — duplo clique, ou `atualizar.cmd` |
| **Repositório** | https://github.com/gustavomondrgn/Sistema-de-Estudos-BB (**público**) |
| **Painel publicado** | https://claude.ai/code/artifact/f8b94af1-d77b-4c29-baaf-027bb42d0c55 (privado, com dados reais) |

Para retomar: duplo clique em `atualizar.cmd`. Ele recalcula tudo e abre o painel.

---

## O que está pronto e funcionando

Sistema completo, testado ponta a ponta.

- **Motor de cálculo** (`scripts/lib/calc.mjs`) — toda regra de negócio isolada aqui; o painel só renderiza
- **9 telas** — visão geral, desempenho, prioridades, cronograma, edital, revisões, provas, redação, Anki
- **Edital verticalizado** — 150 tópicos rastreáveis, com incidência estimada
- **Importador de provas** — gabarito + respostas viram análise questão a questão
- **Revisão espaçada** — D+1/D+7/D+30/D+90 gerada das datas de conclusão
- **Sync do Anki** — via AnkiConnect, add-on `2055492159` (requer Anki aberto)
- **Arquivo único** — `node scripts/build.mjs --standalone` gera `dashboard/painel.html`, que abre em qualquer lugar

Documentação em `docs/`, protocolo de uso em `COMO-USAR.md`.

---

## Linha de base registrada

**Prova BB 2023 (Prova A / Gabarito 1), resolvida em 13/08/2026 sem preparação.**

| | |
|---|---|
| Acertos | 41/70 |
| Nota | **57/100** |
| Precisão descontados os chutes | **83%** |

### O achado principal

**Seria eliminado por dois critérios:**

1. **Conhecimentos Específicos: 31,5 / 67,5 = 46,7%** — o edital exige 50%. Faltaram **2,25 pontos**, ou seja, duas questões.
2. **Matemática Financeira zerada (0/5)** — zerar qualquer disciplina elimina, independentemente da nota total.

Os 57 pontos passariam no corte geral com folga. Não importaria.

A leitura: o problema é **cobertura de conteúdo, não capacidade**. Precisão de 83% no que você de fato sabe, numa prova da CESGRANRIO sem ter estudado. 16 questões em branco e 22 das 29 perdas com causa identificada como "não sabia".

### Prioridades calculadas (pontos em risco)

| Disciplina | Medido | Em risco | |
|---|---|---:|---|
| Conhecimentos Bancários | 20% (2/10) | 11,4 | maior lacuna real |
| Informática | 60% (9/15) | 9,2 | vai bem, mas pesa 22,5 |
| Vendas e Negociação | 67% (10/15) | 7,7 | |
| Matemática Financeira | **0% (0/5)** | 5,8 | **zerada — elimina** |
| Matemática | 40% (2/5) | 4,0 | |
| Português | 90% (9/10) | 2,3 | manutenção |
| Atualidades | 80% (4/5) | 1,3 | manutenção |
| Inglês | 100% (5/5) | 0,4 | manutenção |

**Primeira ação recomendada:** puxar Matemática Financeira para ~6h/semana por duas semanas. Conteúdo compacto (juros simples e compostos, equivalência de taxas, valor presente, amortização) e é o que tira você da eliminação automática. Depois volta para 2,5h de manutenção e as horas migram para Bancários.

---

## Decisão em aberto — precisa de você

**O repositório está público. Seu desempenho está fora dele por causa disso.**

Três exclusões no `.gitignore`, e só uma é sua decisão:

| O que | Por quê | Negociável? |
|---|---|---|
| PDFs da CESGRANRIO | material de terceiro, não redistribuir | não |
| Transcrição do vídeo do Renan Duarte | conteúdo dele; o que subiu é a síntese própria com crédito | não |
| **Seus dados de desempenho** | repositório público = indexável e forkável | **sim, é sua escolha** |

Caminhos possíveis:

**A) Tornar privado** — o mais simples. `gh repo edit gustavomondrgn/Sistema-de-Estudos-BB --visibility private` (exige `gh auth login` antes). Depois comenta o bloco 2 do `.gitignore` e os dados sobem. O painel hospedado já nasce completo.

**B) Manter público, dados fora** — o código vira portfólio (motor de cálculo, design validado, arquitetura sem backend) e os dados vão para outro lugar. Hospedar via Cloudflare Pages com deploy direto, sem os dados passarem pelo Git.

---

## Pendências

### Suas

- **Provas de 2021 e 2018** — pastas criadas em `provas-originais/`. Estrutura diferente (cargo era "Escriturário" sem divisão Comercial/TI); o importador lida via `faixas:` e `pesos:`. Ressalvas de leitura no README de lá.
- **Microrregião** — pesa quase tanto quanto estudar: corte de 2023 foi 85 no Rio e 52 no Pará. Definir e ajustar `metas.nota_alvo` em `dados/config.json`.
- **Conferir o diagnóstico** — preenchi `dados/diagnostico.json` a partir da prova, com justificativa por disciplina. Ajuste se discordar.

### Minhas, quando você pedir

- **Hospedar o painel** — depende da decisão acima. ~meia sessão. Detalhes em `docs/06-roadmap.md`.
- **Migrar para banco de dados** — não é necessário agora (JSON aguenta anos de uso). O gatilho real não é volume, é querer **escrever** pelo celular. Neon (Postgres) está disponível. O motor de cálculo já está isolado, então trocar a fonte de dados não toca nas 9 telas.
- **Quando o edital 2026 sair** — preencher `concurso.data_prova_estimada`, conferir pesos, ativar Compliance e Ética (já existe com peso 0 e 8 tópicos). Checklist no `README.md`.

---

## Correções feitas nesta sessão

Duas, ambas descobertas pelos dados reais. Ficam registradas para não se repetirem.

**1. `'B'` estava na lista de marcadores de "em branco".** Toda resposta B virava não respondida. Deu 30 acertos e 31 brancos onde eram 41 e 16. Corrigido na raiz: só A–E contam como resposta.

**2. A checagem de "disciplina zerada" nunca disparava.** Ela olhava a taxa *projetada*, e a mistura com o diagnóstico sempre devolve algo acima de zero — então o critério ficava cego justamente no caso que existe para pegar. Agora zero **medido** é categoria própria, não depende de amostra grande e dispara alerta crítico.

No mesmo ajuste: o peso do diagnóstico caiu de 30 para 10 questões equivalentes (um palpite não vale 30 questões resolvidas) e o piso da estimativa foi ancorado em 20% (chute puro em 5 alternativas). Efeito: a nota projetada caiu de 64,6 para **58** — contra os 57 reais. O modelo antigo era sistematicamente otimista, o pior viés possível num sistema cuja função é achar risco de eliminação.

**Lição operacional:** quando mandar dados, manda o total esperado junto. Funciona como conferência — foi assim que os dois bugs apareceram.
