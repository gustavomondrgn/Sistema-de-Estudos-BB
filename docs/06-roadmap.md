# Roadmap

O que ainda não existe, por que não existe ainda, e o que seria preciso para fazer.

---

## 1. Hospedar o painel para acessar de qualquer lugar

**Status:** planejado, a pedido do Gustavo.

Hoje o painel roda só na máquina dele: `dashboard/index.html` por `file://`. O `dashboard/painel.html` (arquivo único) já resolve o caso de "ver no celular" quando mandado por WhatsApp ou e-mail, mas é sempre um retrato do último build — não atualiza sozinho.

O que ele quer: abrir de qualquer lugar, sempre com o estado mais recente.

### Como fazer

O ponto que facilita tudo: **o painel não precisa de backend.** Ele é HTML, CSS e JS estáticos com os dados embutidos. Isso significa hospedagem estática, que é gratuita e trivial.

**Caminho recomendado — GitHub Pages ou Cloudflare Pages:**

1. Repositório privado no GitHub com a pasta do projeto
2. GitHub Action que roda `node scripts/build.mjs --standalone` a cada push
3. Publica `dashboard/` no Pages
4. Fluxo: registrou dados → `git push` → em 40 segundos está no ar

Cloudflare Pages é a alternativa; a diferença prática é que ele oferece proteção por login (Cloudflare Access) no plano gratuito, e o GitHub Pages não tem controle de acesso em repositório privado do plano free.

**Alternativa mais simples — Netlify Drop ou Vercel:** arrastar a pasta `dashboard/` para o navegador e receber uma URL. Sem automação: cada atualização é um novo arrastar.

### A decisão que precisa ser tomada antes

**Privacidade.** Hospedagem estática pública deixa o painel acessível para quem tiver a URL. O conteúdo é o desempenho de estudo dele — não é dado sensível como senha ou documento, mas também não é algo que se queira indexado no Google.

Três níveis, do mais simples ao mais seguro:

| Opção | Proteção | Esforço |
|---|---|---|
| URL secreta (slug aleatório) | segurança por obscuridade + `noindex` | nenhum |
| Cloudflare Access | login por e-mail, gratuito | ~15 min de configuração |
| Basic auth via Cloudflare Worker | usuário e senha | ~30 min |

Para esse caso, URL secreta com `noindex` provavelmente basta. Vale confirmar com ele antes de subir.

### Trabalho estimado

Meia sessão, incluindo o repositório privado, a Action de build automático, o domínio e o teste no celular. Nada aqui é complicado — o sistema já foi construído sem backend justamente para manter essa porta aberta.

**Pré-requisito:** decidir se o repositório vai para o GitHub. Se for, revisar antes o que sobe: `dados/` contém o desempenho dele, e `provas-originais/` contém PDFs de provas da CESGRANRIO. Repositório privado resolve, mas é bom ser deliberado sobre isso.

---

## 2. Provas de 2021 e 2018

**Status:** pastas criadas em `provas-originais/`, aguardando os arquivos.

Estrutura diferente da de 2023 — o cargo era "Escriturário" sem a divisão Comercial/TI. O importador já lida com isso via `faixas:` e `pesos:`.

Ver as ressalvas de leitura em [`../provas-originais/README.md`](../provas-originais/README.md): Atualidades do Mercado Financeiro de 2018 mede pouco (Pix, Open Finance e Drex não existiam), enquanto Bancários, Português e Matemática Financeira calibram bem.

---

## 3. Quando o edital 2026 sair

Já mapeado no [`README.md`](../README.md). Resumo: preencher a data da prova, conferir os pesos, ativar Compliance e Ética se ela virar disciplina própria, e definir a microrregião.

---

## 4. Ideias que ainda não são necessárias

Anotadas para não se perderem. Nenhuma vale a pena antes de haver dados reais acumulados.

**Previsão de nota na data da prova.** Com histórico suficiente, projetar a curva de cada disciplina até a data da prova e responder "no ritmo atual, chego em quanto?". Precisa de uns 3 meses de dados para não ser adivinhação.

**Detecção de chute.** Marcar as questões chutadas na importação e calcular a taxa de acerto *sem* elas. Acertar no chute infla a estatística e esconde um buraco real. Só precisa de um campo a mais no importador — vale fazer quando houver várias provas.

**Análise de tempo por questão.** Se as provas forem cronometradas por bloco, dá para achar onde o tempo escoa. Exige registrar tempo por disciplina, não só o total.

**Simulador de microrregião.** Cruzar a nota projetada com o corte histórico de cada uma das 158 microrregiões e mostrar em quais ele entraria hoje. Depende de conseguir a tabela completa de cortes de 2023 — dado que ainda não localizei de forma confiável.
