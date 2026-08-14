/**
 * Build do dashboard.
 *
 * Lê tudo em dados/, roda o motor de cálculo e escreve dashboard/db.js.
 * O dashboard abre por file:// (duplo clique), e file:// não permite fetch de
 * arquivos locais — por isso os dados vão embutidos num .js em vez de .json.
 *
 * Uso:  node scripts/build.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computar } from './lib/calc.mjs';
import { gerarExemplo } from './lib/exemplo.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dados = path.join(raiz, 'dados');

function lerJson(rel, padrao = null) {
  const p = path.join(dados, rel);
  if (!fs.existsSync(p)) {
    if (padrao !== null) return padrao;
    throw new Error(`Arquivo obrigatório não encontrado: dados/${rel}`);
  }
  const txt = fs.readFileSync(p, 'utf8');
  try {
    return JSON.parse(txt);
  } catch (e) {
    throw new Error(`JSON inválido em dados/${rel}\n  ${e.message}`);
  }
}

function lerProvas() {
  const dir = path.join(dados, 'provas');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .map((f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      } catch (e) {
        throw new Error(`JSON inválido em dados/provas/${f}\n  ${e.message}`);
      }
    })
    .sort((a, b) => String(a.data_resolucao).localeCompare(String(b.data_resolucao)));
}

// --- validação leve: pega erro de digitação antes de virar número errado ----
function validar(db) {
  const problemas = [];
  const ids = new Set(db.config.prova.disciplinas.map((d) => d.id));

  for (const [i, l] of (db.questoes.lotes || []).entries()) {
    if (!ids.has(l.disciplina)) problemas.push(`questoes.json[${i}]: disciplina desconhecida "${l.disciplina}"`);
    if (Number(l.acertos) > Number(l.total)) problemas.push(`questoes.json[${i}]: acertos (${l.acertos}) > total (${l.total})`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(l.data || ''))) problemas.push(`questoes.json[${i}]: data inválida "${l.data}"`);
  }

  for (const p of db.provas) {
    if (!p.id) problemas.push(`provas: falta "id" em ${p.nome || '(sem nome)'}`);
    for (const q of p.questoes || []) {
      if (!ids.has(q.disciplina)) problemas.push(`prova ${p.id}: questão ${q.n} com disciplina desconhecida "${q.disciplina}"`);
    }
  }

  for (const [i, s] of (db.sessoes.sessoes || []).entries()) {
    if (s.disciplina && !ids.has(s.disciplina)) problemas.push(`sessoes.json[${i}]: disciplina desconhecida "${s.disciplina}"`);
  }

  return problemas;
}

function main() {
  const db = {
    config: lerJson('config.json'),
    edital: lerJson('edital.json'),
    diagnostico: lerJson('diagnostico.json', { atual: { data: null, notas: {} }, historico: [] }),
    questoes: lerJson('questoes.json', { lotes: [] }),
    sessoes: lerJson('sessoes.json', { sessoes: [] }),
    redacoes: lerJson('redacoes.json', { redacoes: [] }),
    anki: lerJson('anki.json', { dias: [] }),
    provas: lerProvas(),
  };

  const problemas = validar(db);
  if (problemas.length) {
    console.error('\n  Problemas encontrados nos dados:\n');
    for (const p of problemas) console.error(`   - ${p}`);
    console.error('\n  Corrija e rode de novo.\n');
    process.exit(1);
  }

  const modelo = computar(db);
  // O edital cru vai junto para a aba de rastreamento de conteúdo.
  modelo.edital_bruto = db.edital;

  const saidaDir = path.join(raiz, 'dashboard');
  fs.mkdirSync(saidaDir, { recursive: true });

  const js =
    '/* GERADO AUTOMATICAMENTE por scripts/build.mjs — não editar à mão. */\n' +
    'window.BB = ' +
    JSON.stringify(modelo, null, 1) +
    ';\n';
  fs.writeFileSync(path.join(saidaDir, 'db.js'), js, 'utf8');

  // Espelho em JSON para inspeção / uso por outras ferramentas.
  fs.writeFileSync(
    path.join(dados, '_computado.json'),
    JSON.stringify(modelo, null, 2),
    'utf8'
  );

  // --- arquivo único, para abrir sem depender da pasta ou mandar por link ---
  if (process.argv.includes('--standalone')) {
    const exemploDb = { ...gerarExemplo(db) };
    const exemplo = computar(exemploDb);
    exemplo.edital_bruto = exemploDb.edital;
    exemplo.modo_exemplo = true;

    const css = fs.readFileSync(path.join(saidaDir, 'style.css'), 'utf8');
    const appjs = fs.readFileSync(path.join(saidaDir, 'app.js'), 'utf8');
    const html = fs.readFileSync(path.join(saidaDir, 'index.html'), 'utf8');

    // Extrai apenas o conteúdo do <body>, sem os links para arquivos externos.
    const corpo = html
      .replace(/^[\s\S]*<body>/i, '')
      .replace(/<\/body>[\s\S]*$/i, '')
      .replace(/<script src="[^"]*"><\/script>/gi, '')
      .trim();

    const dadosJs =
      `window.BB = ${JSON.stringify(modelo)};\n` +
      `window.BB_EXEMPLO = ${JSON.stringify(exemplo)};\n`;

    const montar = (completo) =>
      (completo
        ? `<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Sistema BB — Painel de Aprovação</title>\n<style>\n${css}\n</style>\n</head>\n<body>\n`
        : `<title>Sistema BB — Painel de Aprovação</title>\n<style>\n${css}\n</style>\n`) +
      corpo +
      `\n<script>\n${dadosJs}\n</script>\n<script>\n${appjs}\n</script>\n` +
      (completo ? `</body>\n</html>\n` : '');

    fs.writeFileSync(path.join(saidaDir, 'painel.html'), montar(true), 'utf8');

    const idx = process.argv.indexOf('--fragmento');
    if (idx >= 0 && process.argv[idx + 1]) {
      fs.writeFileSync(path.resolve(process.argv[idx + 1]), montar(false), 'utf8');
    }

    const kb = Math.round(fs.statSync(path.join(saidaDir, 'painel.html')).size / 1024);
    console.log(`\n  Arquivo único gerado: dashboard/painel.html (${kb} KB, com dados de exemplo embutidos)`);
  }

  const r = modelo.resumo;
  console.log('');
  console.log('  Dashboard atualizado.');
  console.log('  ------------------------------------------------');
  console.log(`  Nota projetada .......... ${r.nota_projetada} / ${r.total_pontos}  (alvo ${r.nota_alvo})`);
  console.log(`  Confiança da projeção ... ${Math.round(r.confianca * 100)}%`);
  console.log(`  Questões registradas .... ${r.questoes_total}${r.taxa_global != null ? `  (${Math.round(r.taxa_global * 100)}% de acerto)` : ''}`);
  console.log(`  Edital concluído ........ ${r.edital.concluidos}/${r.edital.total} tópicos (${r.edital.pct}%)`);
  console.log(`  Provas/simulados ........ ${modelo.provas.length}`);
  console.log(`  Revisões atrasadas ...... ${modelo.revisoes.atrasadas.length}`);
  if (r.dias_para_prova != null)
    console.log(`  Dias para a prova ....... ${r.dias_para_prova}${r.data_prova_confirmada ? '' : ' (data-alvo, não oficial)'}`);
  console.log('  ------------------------------------------------');
  console.log(`  Próxima ação: ${modelo.alertas.proxima_acao}`);
  const criticos = modelo.alertas.itens.filter((x) => x.nivel === 'critico');
  if (criticos.length) {
    console.log('');
    console.log(`  ${criticos.length} alerta(s) crítico(s):`);
    for (const c of criticos) console.log(`   ! ${c.titulo}`);
  }
  console.log('');
  console.log(`  Abrir: dashboard/index.html`);
  console.log('');
}

main();
