/**
 * Gerador de dados de EXEMPLO.
 *
 * Produz um conjunto sintético e determinístico (mesma semente sempre) para
 * demonstrar como o painel se comporta com histórico cheio. Serve para
 * apresentar o sistema e para testar as telas — nunca toca nos dados reais.
 *
 * Usado apenas por `build.mjs --standalone`, que embute os dois modelos no
 * arquivo único e deixa alternar entre eles.
 */

/** PRNG determinístico — mesma saída em toda execução. */
function rng(semente) {
  let a = semente >>> 0;
  return function () {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIA = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

export function gerarExemplo(base, referencia = new Date()) {
  const r = rng(20260814);
  const hoje = new Date(Date.UTC(referencia.getUTCFullYear(), referencia.getUTCMonth(), referencia.getUTCDate()));

  // Perfil sintético: forte em línguas, fraco em Informática e Mat. Financeira.
  const perfil = {
    portugues: 0.84,
    ingles: 0.91,
    matematica: 0.72,
    atualidades: 0.63,
    matfin: 0.56,
    bancarios: 0.79,
    informatica: 0.47,
    vendas: 0.7,
  };
  const discs = Object.keys(perfil);

  // ---- lotes de questões e sessões de estudo, 100 dias ---------------------
  const lotes = [];
  const sessoes = [];
  for (let d = 100; d >= 0; d--) {
    const dia = iso(hoje.getTime() - d * DIA);
    if (r() < 0.12) continue; // dias de folga
    for (const disc of discs) {
      if (r() > 0.34) continue;
      const total = 10 + Math.floor(r() * 28);
      // leve progressão ao longo do tempo + ruído
      const progresso = 1 + ((100 - d) / 100) * 0.14;
      const taxa = Math.min(0.97, perfil[disc] * progresso * (0.92 + r() * 0.16));
      lotes.push({
        data: dia,
        disciplina: disc,
        topico: null,
        total,
        acertos: Math.min(total, Math.round(total * taxa)),
        tempo_min: Math.round(total * 1.4),
        fonte: 'QConcursos',
      });
      sessoes.push({ data: dia, disciplina: disc, tipo: 'questoes', minutos: 25 + Math.floor(r() * 40) });
      if (r() > 0.62) sessoes.push({ data: dia, disciplina: disc, tipo: 'teoria', minutos: 40 + Math.floor(r() * 25) });
      if (r() > 0.74) sessoes.push({ data: dia, disciplina: disc, tipo: 'revisao', minutos: 20 + Math.floor(r() * 15) });
    }
  }

  // ---- progresso no edital -------------------------------------------------
  const edital = JSON.parse(JSON.stringify(base.edital));
  for (const [id, bloco] of Object.entries(edital.disciplinas)) {
    if (id === 'compliance') continue;
    const n = bloco.topicos.length;
    bloco.topicos.forEach((t, i) => {
      if (i < n * 0.5) {
        const atras = 4 + Math.floor(r() * 85);
        t.status = 'concluido';
        t.concluido_em = iso(hoje.getTime() - atras * DIA);
        t.revisoes = [];
        if (atras > 2) t.revisoes.push(iso(hoje.getTime() - (atras - 1) * DIA));
        if (atras > 12 && r() > 0.35) t.revisoes.push(iso(hoje.getTime() - (atras - 7) * DIA));
        if (atras > 40 && r() > 0.6) t.revisoes.push(iso(hoje.getTime() - (atras - 30) * DIA));
      } else if (i < n * 0.6) {
        t.status = 'estudando';
      }
    });
  }

  // ---- provas resolvidas ---------------------------------------------------
  const alt = ['A', 'B', 'C', 'D', 'E'];
  const faixas = [
    ['portugues', 1, 10], ['ingles', 11, 15], ['matematica', 16, 20], ['atualidades', 21, 25],
    ['matfin', 26, 30], ['bancarios', 31, 40], ['informatica', 41, 55], ['vendas', 56, 70],
  ];
  const topicoDe = { portugues: 'pt-01', bancarios: 'cb-01', informatica: 'in-05', vendas: 'vn-03' };

  function fabricarProva(id, nome, ano, diasAtras, ajuste) {
    const questoes = [];
    for (const [disc, ini, fim] of faixas) {
      for (let n = ini; n <= fim; n++) {
        const gab = alt[Math.floor(r() * 5)];
        const acerta = r() < Math.min(0.96, perfil[disc] * ajuste);
        const branco = !acerta && r() < 0.12;
        questoes.push({
          n,
          disciplina: disc,
          topico: n <= ini + 2 && topicoDe[disc] ? topicoDe[disc] : null,
          gabarito: gab,
          resposta: branco ? null : acerta ? gab : alt[(alt.indexOf(gab) + 1 + Math.floor(r() * 4)) % 5],
        });
      }
    }
    return {
      id, nome, tipo: 'prova_oficial', banca: 'CESGRANRIO', ano,
      cargo: 'agente_comercial',
      data_resolucao: iso(hoje.getTime() - diasAtras * DIA),
      tempo_minutos: 285 + Math.floor(r() * 25),
      anulada_conta_como_acerto: true,
      obs: 'Dados de exemplo — não é um resultado real.',
      questoes,
    };
  }

  const provas = [
    fabricarProva('exemplo-2021', 'BB 2021 — Escriturário (exemplo)', 2021, 62, 0.93),
    fabricarProva('exemplo-2023', 'BB 2023 — Agente Comercial (exemplo)', 2023, 9, 1.04),
  ];

  // ---- Anki -----------------------------------------------------------------
  const ankiDias = [];
  for (let d = 70; d >= 0; d--) {
    const rev = r() > 0.13 ? 75 + Math.floor(r() * 120) : 0;
    ankiDias.push({
      data: iso(hoje.getTime() - d * DIA),
      revisoes: rev,
      acertos: Math.round(rev * (0.83 + r() * 0.08)),
      tempo_min: Math.round(rev * 0.18),
      por_deck: {},
    });
  }
  ankiDias[ankiDias.length - 1].pendentes = 127;

  return {
    config: base.config,
    edital,
    diagnostico: {
      atual: {
        data: iso(hoje.getTime() - 60 * DIA),
        notas: { portugues: 3, ingles: 2, matematica: 5, atualidades: 6, matfin: 7, bancarios: 4, informatica: 8, vendas: 5, compliance: 6 },
      },
      historico: [],
    },
    questoes: { lotes },
    sessoes: { sessoes },
    redacoes: {
      redacoes: [
        { data: iso(hoje.getTime() - 61 * DIA), tema: 'Open Finance e inclusão bancária no Brasil', nota: 62, tempo_min: 72, linhas: 27, pontos_fracos: ['proposta de intervenção', 'uso de conectivos'] },
        { data: iso(hoje.getTime() - 40 * DIA), tema: 'ESG no setor financeiro', nota: 71, tempo_min: 63, linhas: 29, pontos_fracos: ['repertório sociocultural'] },
        { data: iso(hoje.getTime() - 19 * DIA), tema: 'Inteligência artificial no atendimento bancário', nota: 78, tempo_min: 56, linhas: 30, pontos_fracos: [] },
      ],
    },
    anki: { ...base.anki, dias: ankiDias },
    provas,
  };
}
