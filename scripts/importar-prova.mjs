/**
 * Importador de provas e simulados.
 *
 * Lê um arquivo de texto simples de entrada/ e gera o JSON estruturado em
 * dados/provas/. A ideia é que registrar uma prova custe o mínimo de digitação:
 * basta o gabarito oficial e as suas respostas.
 *
 * Uso:
 *   node scripts/importar-prova.mjs entrada/bb-2023.txt
 *   node scripts/importar-prova.mjs            (importa todo entrada/*.txt)
 *
 * ---------------------------------------------------------------------------
 * FORMATO DO ARQUIVO DE ENTRADA
 * ---------------------------------------------------------------------------
 *
 *   id: bb-2023-agente-comercial
 *   nome: BB 2023 — Agente Comercial (Prova A)
 *   tipo: prova_oficial          # ou: simulado
 *   banca: CESGRANRIO
 *   ano: 2023
 *   cargo: agente_comercial
 *   data: 2026-08-14             # data em que VOCÊ resolveu
 *   tempo: 300                   # minutos gastos (opcional)
 *   faixas: portugues 1-10; ingles 11-15; matematica 16-20; atualidades 21-25;
 *           matfin 26-30; bancarios 31-40; informatica 41-55; vendas 56-70
 *   obs: primeira tentativa, sem consulta
 *   ---
 *
 * Depois do separador "---", duas formas (pode misturar):
 *
 *   A) Uma linha por questão:  <nº> <gabarito> <resposta> [tópico]
 *        1 C C
 *        2 E A cb-07
 *        3 B -            <- "-" (ou vazio) = deixou em branco
 *        4 X D            <- "X" no gabarito = questão anulada
 *
 *   B) Duas strings contínuas (muito mais rápido de digitar):
 *        gabarito:  CEBAD CBEAA DBCEA ...
 *        respostas: CEBAA CBEAD DBCEA ...
 *      Espaços são ignorados; a posição na string é o número da questão.
 *
 * Tópicos podem ser informados em bloco:
 *   topicos: 2=cb-07; 5=cb-12; 41-45=in-05
 * ---------------------------------------------------------------------------
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(raiz, 'dados', 'config.json'), 'utf8'));
const IDS = new Set(cfg.prova.disciplinas.map((d) => d.id));

function slug(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** "1-10" -> [1..10] ; "7" -> [7] */
function expandirFaixa(txt) {
  const m = String(txt).trim().match(/^(\d+)\s*-\s*(\d+)$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }
  const n = Number(String(txt).trim());
  return Number.isFinite(n) ? [n] : [];
}

function parse(texto, arquivo) {
  const partes = texto.split(/^\s*---\s*$/m);
  const cabecalho = partes[0] || '';
  const corpo = partes.slice(1).join('\n');

  const meta = {};
  for (const linha of cabecalho.split('\n')) {
    const m = linha.match(/^\s*([a-zA-Zçãéó_]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const chave = slug(m[1]).replace(/-/g, '_');
    meta[chave] = (meta[chave] ? meta[chave] + '; ' : '') + m[2].trim();
  }

  // --- mapa questão -> disciplina
  const mapaDisc = {};
  if (meta.faixas) {
    for (const bloco of meta.faixas.split(';')) {
      const m = bloco.trim().match(/^([a-z]+)\s+(.+)$/i);
      if (!m) continue;
      const disc = m[1].trim();
      if (!IDS.has(disc)) throw new Error(`${arquivo}: disciplina desconhecida em "faixas": "${disc}"`);
      for (const parte of m[2].split(',')) for (const n of expandirFaixa(parte)) mapaDisc[n] = disc;
    }
  }

  // --- mapa questão -> tópico
  const mapaTop = {};
  if (meta.topicos) {
    for (const bloco of meta.topicos.split(';')) {
      const m = bloco.trim().match(/^(.+?)\s*=\s*(\S+)$/);
      if (!m) continue;
      for (const n of expandirFaixa(m[1])) mapaTop[n] = m[2].trim();
    }
  }

  // --- questões respondidas no chute / sem domínio do conteúdo
  // Acerto no chute infla a taxa e esconde uma lacuna real: o cálculo separa.
  const chutes = new Set();
  if (meta.chutes) {
    for (const bloco of meta.chutes.split(/[;,]/)) {
      for (const n of expandirFaixa(bloco)) chutes.add(n);
    }
  }

  // --- respostas
  const questoes = new Map();
  const limpa = (s) => String(s || '').replace(/[\s,]/g, '').toUpperCase();

  const gabStr = limpa(meta.gabarito);
  const respStr = limpa(meta.respostas);
  const nMax = Math.max(gabStr.length, respStr.length);
  for (let i = 0; i < nMax; i++) {
    const n = i + 1;
    questoes.set(n, {
      n,
      gabarito: gabStr[i] || null,
      resposta: respStr[i] && respStr[i] !== '-' ? respStr[i] : null,
    });
  }

  for (const linha of corpo.split('\n')) {
    const t = linha.trim();
    if (!t || t.startsWith('#')) continue;
    const cols = t.split(/\s+/);
    const n = Number(cols[0]);
    if (!Number.isFinite(n)) continue;
    const atual = questoes.get(n) || { n };
    if (cols[1]) atual.gabarito = cols[1].toUpperCase();
    if (cols[2] !== undefined) atual.resposta = cols[2] === '-' ? null : cols[2].toUpperCase();
    if (cols[3]) atual.topico = cols[3];
    questoes.set(n, atual);
  }

  if (!questoes.size) throw new Error(`${arquivo}: nenhuma questão encontrada.`);

  const lista = [...questoes.values()]
    .sort((a, b) => a.n - b.n)
    .map((q) => {
      const disc = q.disciplina || mapaDisc[q.n];
      if (!disc)
        throw new Error(
          `${arquivo}: questão ${q.n} sem disciplina. Declare em "faixas:" no cabeçalho.`
        );
      return {
        n: q.n,
        disciplina: disc,
        topico: q.topico || mapaTop[q.n] || null,
        gabarito: q.gabarito || null,
        resposta: q.resposta ?? null,
        chute: chutes.has(q.n) || undefined,
      };
    });

  const hoje = new Date().toISOString().slice(0, 10);

  return {
    id: meta.id || slug(meta.nome || path.basename(arquivo, '.txt')),
    nome: meta.nome || path.basename(arquivo, '.txt'),
    tipo: meta.tipo || 'simulado',
    banca: meta.banca || null,
    ano: meta.ano ? Number(meta.ano) : null,
    cargo: meta.cargo || cfg.candidato.cargo,
    data_resolucao: meta.data || hoje,
    tempo_minutos: meta.tempo ? Number(meta.tempo) : null,
    anulada_conta_como_acerto: meta.anuladas !== 'nao',
    obs: meta.obs || '',
    questoes: lista,
  };
}

function main() {
  const args = process.argv.slice(2);
  const entradaDir = path.join(raiz, 'entrada');
  let arquivos;

  if (args.length) {
    arquivos = args.map((a) => path.resolve(raiz, a));
  } else {
    if (!fs.existsSync(entradaDir)) {
      console.error('  Pasta entrada/ não existe.');
      process.exit(1);
    }
    arquivos = fs
      .readdirSync(entradaDir)
      .filter((f) => f.endsWith('.txt') && !f.startsWith('_'))
      .map((f) => path.join(entradaDir, f));
  }

  if (!arquivos.length) {
    console.log('  Nenhum arquivo .txt em entrada/. Veja entrada/_MODELO.txt.');
    return;
  }

  const saidaDir = path.join(raiz, 'dados', 'provas');
  fs.mkdirSync(saidaDir, { recursive: true });

  for (const arq of arquivos) {
    const prova = parse(fs.readFileSync(arq, 'utf8'), path.basename(arq));
    const saida = path.join(saidaDir, prova.id + '.json');
    fs.writeFileSync(saida, JSON.stringify(prova, null, 2), 'utf8');

    const acertos = prova.questoes.filter(
      (q) => q.gabarito && q.resposta && q.gabarito === q.resposta
    ).length;
    console.log(
      `  ${path.basename(arq)} → dados/provas/${prova.id}.json  ` +
        `(${prova.questoes.length} questões, ${acertos} acertos brutos)`
    );
  }

  console.log('\n  Agora rode: node scripts/build.mjs\n');
}

main();
