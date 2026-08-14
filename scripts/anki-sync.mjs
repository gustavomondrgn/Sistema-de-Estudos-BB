/**
 * Sincroniza estatísticas do Anki para dados/anki.json.
 *
 * Requisitos:
 *   1. Add-on AnkiConnect instalado (Ferramentas → Complementos → código 2055492159)
 *   2. Anki ABERTO na máquina
 *
 * Uso:
 *   node scripts/anki-sync.mjs            (últimos 180 dias)
 *   node scripts/anki-sync.mjs --dias 365
 *
 * Nada sai da máquina: a comunicação é com http://127.0.0.1:8765.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arqAnki = path.join(raiz, 'dados', 'anki.json');

const args = process.argv.slice(2);
const idxDias = args.indexOf('--dias');
const DIAS = idxDias >= 0 ? Number(args[idxDias + 1]) || 180 : 180;

const base = JSON.parse(fs.readFileSync(arqAnki, 'utf8'));
const URL = base.config_sync?.url || 'http://127.0.0.1:8765';

async function anki(action, params = {}, versao = 6) {
  let res;
  try {
    res = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, version: versao, params }),
    });
  } catch (e) {
    throw new Error(
      `Não consegui falar com o AnkiConnect em ${URL}.\n` +
        `  Verifique se o Anki está aberto e se o add-on 2055492159 está instalado.\n` +
        `  (${e.message})`
    );
  }
  const j = await res.json();
  if (j.error) throw new Error(`AnkiConnect [${action}]: ${j.error}`);
  return j.result;
}

/** ms epoch -> AAAA-MM-DD no fuso local, respeitando a virada de dia do Anki. */
function diaDe(ms, horaVirada) {
  const d = new Date(ms - horaVirada * 3600000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function main() {
  console.log(`\n  Conectando ao Anki em ${URL}...`);

  const versao = await anki('version');
  console.log(`  AnkiConnect v${versao} respondendo.`);

  // Hora de virada do dia (padrão do Anki: 4h da manhã)
  let horaVirada = 4;
  try {
    const conf = await anki('getPreferences');
    horaVirada = conf?.scheduling?.rollover ?? 4;
  } catch (e) {
    /* versões antigas não expõem; o padrão serve */
  }

  const decks = await anki('deckNames');
  console.log(`  ${decks.length} decks encontrados.`);

  const corte = Date.now() - DIAS * 86400000;
  const porDia = {};

  for (const deck of decks) {
    let revs = [];
    try {
      revs = await anki('cardReviews', { deck, startID: corte });
    } catch (e) {
      // Deck vazio ou ação indisponível — segue o baile.
      continue;
    }
    for (const r of revs) {
      // [reviewTime, cardID, usn, buttonPressed, newInterval, previousInterval, newFactor, reviewDuration, reviewType]
      const [ms, , , botao, , , , duracao] = r;
      const dia = diaDe(ms, horaVirada);
      const d = (porDia[dia] = porDia[dia] || {
        data: dia,
        revisoes: 0,
        acertos: 0,
        tempo_ms: 0,
        por_deck: {},
      });
      d.revisoes++;
      if (botao > 1) d.acertos++; // 1 = "Errei"/Again
      d.tempo_ms += Number(duracao) || 0;
      const pd = (d.por_deck[deck] = d.por_deck[deck] || { revisoes: 0, acertos: 0 });
      pd.revisoes++;
      if (botao > 1) pd.acertos++;
    }
  }

  // Fila pendente atual (vencidos + novos)
  let pendentes = 0;
  try {
    const dueIds = await anki('findCards', { query: 'is:due' });
    pendentes = dueIds.length;
  } catch (e) {
    /* segue */
  }

  const dias = Object.values(porDia)
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((d) => ({
      data: d.data,
      revisoes: d.revisoes,
      acertos: d.acertos,
      tempo_min: Math.round(d.tempo_ms / 60000),
      por_deck: d.por_deck,
    }));

  if (dias.length) dias[dias.length - 1].pendentes = pendentes;

  if (!dias.length) {
    console.log('\n  Nenhuma revisão encontrada na janela consultada.');
    console.log('  Se você já revisa há tempo, tente: node scripts/anki-sync.mjs --dias 730\n');
  }

  const saida = { ...base, dias };
  fs.writeFileSync(arqAnki, JSON.stringify(saida, null, 2), 'utf8');

  const total = dias.reduce((s, d) => s + d.revisoes, 0);
  const acertos = dias.reduce((s, d) => s + d.acertos, 0);
  console.log('');
  console.log(`  ${dias.length} dias sincronizados (janela de ${DIAS} dias).`);
  console.log(`  ${total} revisões · ${total ? Math.round((acertos / total) * 100) : 0}% de acerto`);
  console.log(`  ${pendentes} cards vencidos agora.`);
  console.log(`\n  Gravado em dados/anki.json. Rode "node scripts/build.mjs" para atualizar o painel.\n`);
}

main().catch((e) => {
  console.error(`\n  ${e.message}\n`);
  process.exit(1);
});
