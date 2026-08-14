/**
 * Motor de cálculo do sistema BB.
 *
 * Recebe os dados crus (config, edital, questões, provas, sessões, revisões, redações, Anki)
 * e devolve o modelo já computado que o dashboard apenas renderiza.
 *
 * Toda regra de negócio vive aqui. O dashboard não calcula nada.
 */

// ---------------------------------------------------------------------------
// utilidades de data
// ---------------------------------------------------------------------------

const DIA_MS = 86400000;

export function hoje() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

export function parseData(s) {
  if (!s) return null;
  const [a, m, d] = String(s).slice(0, 10).split('-').map(Number);
  if (!a || !m || !d) return null;
  return new Date(Date.UTC(a, m - 1, d));
}

export function isoData(d) {
  return d ? d.toISOString().slice(0, 10) : null;
}

export function somaDias(d, n) {
  return new Date(d.getTime() + n * DIA_MS);
}

export function diffDias(a, b) {
  return Math.round((a.getTime() - b.getTime()) / DIA_MS);
}

/** Segunda-feira da semana da data. Serve de chave para as séries semanais. */
export function inicioSemana(d) {
  const dow = (d.getUTCDay() + 6) % 7; // 0 = segunda
  return somaDias(d, -dow);
}

// ---------------------------------------------------------------------------
// helpers numéricos
// ---------------------------------------------------------------------------

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

/**
 * Taxa de acerto estimada a partir da dificuldade declarada (0-10).
 *
 * Interpola entre 95% (dificuldade 0) e o piso do chute puro — 1 em 5
 * alternativas — na dificuldade 10. Ancorar o fundo no acaso importa: uma
 * escala que estimava 40% para dificuldade máxima dizia que o pior cenário
 * possível ainda era o dobro de marcar tudo no escuro.
 */
function taxaEstimadaPorDificuldade(dif, piso = 0.2) {
  const d = dif == null ? 5 : clamp(Number(dif), 0, 10);
  return clamp(0.95 - ((0.95 - piso) / 10) * d, piso, 0.99);
}

// ---------------------------------------------------------------------------
// núcleo
// ---------------------------------------------------------------------------

export function computar(db, referencia = hoje()) {
  const cfg = db.config;
  const hj = referencia;

  const disciplinas = cfg.prova.disciplinas.map((d) => ({ ...d }));
  const porId = Object.fromEntries(disciplinas.map((d) => [d.id, d]));
  const totalPontos = cfg.prova.total_pontos;

  // ---- 1. consolidação de todas as questões resolvidas -------------------
  // Fontes: lotes avulsos (questoes.json) + questões de provas/simulados.
  const eventos = [];

  for (const l of db.questoes.lotes || []) {
    if (!porId[l.disciplina]) continue;
    eventos.push({
      data: parseData(l.data),
      disciplina: l.disciplina,
      topico: l.topico || null,
      total: Number(l.total) || 0,
      acertos: Number(l.acertos) || 0,
      tempo_min: l.tempo_min == null ? null : Number(l.tempo_min),
      origem: 'lote',
      fonte: l.fonte || null,
    });
  }

  const provas = (db.provas || []).map((p) => analisarProva(p, cfg, porId));

  for (const p of provas) {
    for (const d of p.por_disciplina) {
      if (!porId[d.id] || d.total === 0) continue;
      eventos.push({
        data: parseData(p.data_resolucao),
        disciplina: d.id,
        topico: null,
        total: d.total,
        acertos: d.acertos,
        tempo_min: null,
        origem: p.tipo === 'prova_oficial' ? 'prova' : 'simulado',
        fonte: p.nome,
      });
    }
  }

  eventos.sort((a, b) => (a.data?.getTime() || 0) - (b.data?.getTime() || 0));

  // ---- 2. progresso do edital por disciplina -----------------------------
  const progressoEdital = {};
  for (const [id, bloco] of Object.entries(db.edital.disciplinas || {})) {
    const tops = bloco.topicos || [];
    progressoEdital[id] = {
      total: tops.length,
      concluidos: tops.filter((t) => t.status === 'concluido').length,
      estudando: tops.filter((t) => t.status === 'estudando').length,
      nao_iniciados: tops.filter((t) => t.status === 'nao_iniciado' || !t.status).length,
    };
  }

  // ---- 3. estatísticas por disciplina ------------------------------------
  const janela = cfg.questoes.janela_recente_dias;
  const minAmostra = cfg.questoes.minimo_amostra_confiavel;
  const metaTaxa = cfg.metas.aproveitamento_alvo_questoes / 100;
  const diagNotas = db.diagnostico?.atual?.notas || {};
  const diagPreenchido = !!db.diagnostico?.atual?.data;

  const stats = disciplinas.map((d) => {
    const evs = eventos.filter((e) => e.disciplina === d.id);
    const qTotal = evs.reduce((s, e) => s + e.total, 0);
    const qAcertos = evs.reduce((s, e) => s + e.acertos, 0);
    const taxaObs = qTotal > 0 ? qAcertos / qTotal : null;

    const recentes = evs.filter((e) => e.data && diffDias(hj, e.data) <= janela);
    const qRec = recentes.reduce((s, e) => s + e.total, 0);
    const aRec = recentes.reduce((s, e) => s + e.acertos, 0);
    const taxaRec = qRec > 0 ? aRec / qRec : null;

    const difDeclarada = diagPreenchido ? diagNotas[d.id] : null;
    const taxaEst = taxaEstimadaPorDificuldade(difDeclarada, cfg.questoes.piso_estimativa ?? 0.2);

    // O diagnóstico entra como um punhado de "questões equivalentes": o dado
    // real vai tomando conta à medida que chega. Peso 10 significa que o
    // palpite vale o mesmo que 10 questões resolvidas — e nada além disso.
    const prior = cfg.questoes.peso_prior_diagnostico ?? 10;
    const confianca = qTotal > 0 ? qTotal / (qTotal + prior) : 0;
    const taxaEfetiva =
      qTotal > 0 ? confianca * taxaObs + (1 - confianca) * taxaEst : taxaEst;

    // Zero medido é categoria própria, não um número baixo. No edital, zerar
    // qualquer disciplina elimina — então isto nunca pode ser suavizado pela
    // mistura nem depender de a amostra ser grande.
    const zeradaMedida = qTotal > 0 && qAcertos === 0;

    const prog = progressoEdital[d.id] || { total: 0, concluidos: 0, estudando: 0, nao_iniciados: 0 };

    const repr = totalPontos > 0 ? (d.pontos / totalPontos) * 100 : 0;
    const pontosProjetados = taxaEfetiva * d.pontos;
    const pontosEmRisco = (1 - taxaEfetiva) * d.pontos;
    // Quanto dá para recuperar levando a disciplina até a meta de acerto.
    const pontosRecuperaveis = Math.max(0, (metaTaxa - taxaEfetiva)) * d.pontos;

    return {
      ...d,
      repr: r1(repr),
      q_total: qTotal,
      q_acertos: qAcertos,
      q_erros: qTotal - qAcertos,
      taxa_observada: taxaObs == null ? null : r2(taxaObs),
      taxa_recente: taxaRec == null ? null : r2(taxaRec),
      q_recentes: qRec,
      taxa_efetiva: r2(taxaEfetiva),
      confianca: r2(confianca),
      amostra_fraca: qTotal < minAmostra,
      dificuldade_declarada: difDeclarada ?? null,
      dificuldade_observada: taxaObs == null ? null : r1((1 - taxaObs) * 10),
      dificuldade_efetiva: r1((1 - taxaEfetiva) * 10),
      pontos_projetados: r2(pontosProjetados),
      pontos_em_risco: r2(pontosEmRisco),
      pontos_recuperaveis: r2(pontosRecuperaveis),
      gap_meta: r2(metaTaxa - taxaEfetiva),
      edital: {
        ...prog,
        pct: prog.total ? Math.round((prog.concluidos / prog.total) * 100) : 0,
        pct_tocado: prog.total
          ? Math.round(((prog.concluidos + prog.estudando) / prog.total) * 100)
          : 0,
      },
      risco_eliminatorio: (taxaEfetiva < 0.5 || zeradaMedida) && d.pontos > 0,
      zerada_medida: zeradaMedida,
    };
  });

  const statsPontuadas = stats.filter((s) => s.pontos > 0);

  // ---- 4. nota projetada e checagem eliminatória --------------------------
  const somaPontos = (arr) => arr.reduce((s, x) => s + x.pontos, 0);
  const somaProj = (arr) => arr.reduce((s, x) => s + x.pontos_projetados, 0);

  const basicos = statsPontuadas.filter((s) => s.bloco === 'basicos');
  const especificos = statsPontuadas.filter((s) => s.bloco === 'especificos');

  const notaProjetada = somaProj(statsPontuadas);
  const pontosBasicos = somaPontos(basicos);
  const pontosEspecificos = somaPontos(especificos);
  const projBasicos = somaProj(basicos);
  const projEspecificos = somaProj(especificos);

  // Confiança global: média das confianças ponderada pelos pontos da disciplina.
  const confianciaGlobal =
    somaPontos(statsPontuadas) > 0
      ? statsPontuadas.reduce((s, x) => s + x.confianca * x.pontos, 0) / somaPontos(statsPontuadas)
      : 0;

  const ce = cfg.cortes_eliminatorios;
  // Vale o zero MEDIDO, não o projetado: a mistura com o diagnóstico sempre
  // devolve um número acima de zero, e isso fazia a checagem nunca disparar
  // justamente no caso que ela existe para pegar.
  const zeradas = statsPontuadas.filter((s) => s.zerada_medida);

  const checagem = {
    total: {
      rotulo: `Mínimo ${ce.minimo_total_pct}% do total`,
      exigido: r2((ce.minimo_total_pct / 100) * totalPontos),
      atual: r2(notaProjetada),
      ok: notaProjetada >= (ce.minimo_total_pct / 100) * totalPontos,
    },
    basicos: {
      rotulo: `Mínimo ${ce.minimo_basicos_pct}% em Conhecimentos Básicos`,
      exigido: r2((ce.minimo_basicos_pct / 100) * pontosBasicos),
      atual: r2(projBasicos),
      ok: projBasicos >= (ce.minimo_basicos_pct / 100) * pontosBasicos,
    },
    especificos: {
      rotulo: `Mínimo ${ce.minimo_especificos_pct}% em Conhecimentos Específicos`,
      exigido: r2((ce.minimo_especificos_pct / 100) * pontosEspecificos),
      atual: r2(projEspecificos),
      ok: projEspecificos >= (ce.minimo_especificos_pct / 100) * pontosEspecificos,
    },
    zero_disciplina: {
      rotulo: 'Nenhuma disciplina zerada',
      exigido: null,
      atual: zeradas.length,
      ok: zeradas.length === 0,
      quais: zeradas.map((s) => s.curto),
    },
  };

  const redacoes = (db.redacoes?.redacoes || [])
    .slice()
    .sort((a, b) => String(b.data).localeCompare(String(a.data)));
  const ultimaRedacao = redacoes[0] || null;
  const mediaRedacao = redacoes.length
    ? redacoes.reduce((s, r) => s + (Number(r.nota) || 0), 0) / redacoes.length
    : null;

  checagem.redacao = {
    rotulo: `Redação ≥ ${ce.redacao_nota_minima} pontos (eliminatória)`,
    exigido: ce.redacao_nota_minima,
    atual: ultimaRedacao ? Number(ultimaRedacao.nota) : null,
    ok: ultimaRedacao ? Number(ultimaRedacao.nota) >= ce.redacao_nota_minima : null,
  };

  // ---- 5. ranking de prioridade ------------------------------------------
  // A pergunta que isso responde: onde 1 hora de estudo vale mais pontos?
  const prioridades = statsPontuadas
    .map((s) => ({
      id: s.id,
      nome: s.nome,
      curto: s.curto,
      cor: s.cor,
      repr: s.repr,
      taxa: s.taxa_efetiva,
      pontos: s.pontos,
      pontos_em_risco: s.pontos_em_risco,
      pontos_recuperaveis: s.pontos_recuperaveis,
      confianca: s.confianca,
      amostra_fraca: s.amostra_fraca,
      risco_eliminatorio: s.risco_eliminatorio,
      zerada_medida: s.zerada_medida,
      taxa_observada: s.taxa_observada,
      q_total: s.q_total,
      q_acertos: s.q_acertos,
    }))
    .sort((a, b) => b.pontos_em_risco - a.pontos_em_risco);

  // ---- 6. alocação de horas do ciclo --------------------------------------
  const cronograma = gerarCronograma(cfg, stats);

  // ---- 7. fila de revisões -------------------------------------------------
  const revisoes = gerarFilaRevisoes(cfg, db.edital, porId, hj);

  // ---- 8. séries temporais -------------------------------------------------
  const series = gerarSeries(db, eventos, hj);

  // ---- 9. horas executadas vs planejadas ----------------------------------
  const execucao = calcularExecucao(db, cronograma, porId, hj);

  // ---- 10. edital global ---------------------------------------------------
  const editalTotais = Object.entries(progressoEdital)
    .filter(([id]) => porId[id] && porId[id].pontos > 0)
    .reduce(
      (acc, [, p]) => ({
        total: acc.total + p.total,
        concluidos: acc.concluidos + p.concluidos,
        estudando: acc.estudando + p.estudando,
      }),
      { total: 0, concluidos: 0, estudando: 0 }
    );
  editalTotais.pct = editalTotais.total
    ? Math.round((editalTotais.concluidos / editalTotais.total) * 100)
    : 0;

  // ---- 11. contagem regressiva ---------------------------------------------
  const dataProva =
    parseData(cfg.concurso.data_prova_estimada) || parseData(cfg.concurso.data_prova_alvo);
  const diasParaProva = dataProva ? diffDias(dataProva, hj) : null;

  // ---- 12. Anki -------------------------------------------------------------
  const anki = resumirAnki(db.anki, hj);

  // ---- 13. alertas e próxima ação ------------------------------------------
  const alertas = gerarAlertas({
    cfg, stats: statsPontuadas, checagem, revisoes, series, execucao,
    diagPreenchido, redacoes, editalTotais, diasParaProva, prioridades, hj, anki,
  });

  return {
    gerado_em: new Date().toISOString(),
    referencia: isoData(hj),
    config: cfg,
    resumo: {
      nota_projetada: r1(notaProjetada),
      nota_alvo: cfg.metas.nota_alvo,
      nota_minima_seguranca: cfg.metas.nota_minima_seguranca,
      gap_alvo: r1(cfg.metas.nota_alvo - notaProjetada),
      confianca: r2(confianciaGlobal),
      total_pontos: totalPontos,
      pontos_basicos: r1(pontosBasicos),
      pontos_especificos: r1(pontosEspecificos),
      proj_basicos: r1(projBasicos),
      proj_especificos: r1(projEspecificos),
      questoes_total: eventos.reduce((s, e) => s + e.total, 0),
      questoes_acertos: eventos.reduce((s, e) => s + e.acertos, 0),
      taxa_global: (() => {
        const t = eventos.reduce((s, e) => s + e.total, 0);
        const a = eventos.reduce((s, e) => s + e.acertos, 0);
        return t ? r2(a / t) : null;
      })(),
      edital: editalTotais,
      dias_para_prova: diasParaProva,
      data_prova: isoData(dataProva),
      data_prova_confirmada: !!cfg.concurso.data_prova_estimada,
      horas_semana_meta: cfg.metas.horas_estudo_semana,
      media_redacao: mediaRedacao == null ? null : r1(mediaRedacao),
      total_redacoes: redacoes.length,
    },
    disciplinas: stats,
    checagem,
    prioridades,
    cronograma,
    revisoes,
    series,
    execucao,
    provas,
    redacoes,
    anki,
    alertas,
    diagnostico_preenchido: diagPreenchido,
  };
}

// ---------------------------------------------------------------------------
// prova / simulado
// ---------------------------------------------------------------------------

// CUIDADO: os marcadores NUNCA podem colidir com as alternativas A–E.
// (Já custou um bug: 'B' de "branco" fazia toda resposta B virar não respondida.)
const ALTERNATIVAS = new Set(['A', 'B', 'C', 'D', 'E']);
const GABARITO_ANULADO = new Set(['X', 'ANULADA', 'ANULADO', '*']);
const BRANCO = new Set(['', '-', '.', '?', 'BRANCO', 'NULL']);

export function analisarProva(prova, cfg, porId) {
  const pesos = prova.pesos || {};
  const anuladaConta = prova.anulada_conta_como_acerto !== false;

  const questoes = (prova.questoes || []).map((q) => {
    const gab = String(q.gabarito ?? '').trim().toUpperCase();
    const resp = String(q.resposta ?? '').trim().toUpperCase();
    const anulada = gab === '' || (!ALTERNATIVAS.has(gab) && GABARITO_ANULADO.has(gab));
    const branco = !ALTERNATIVAS.has(resp);
    const acertou = anulada ? anuladaConta : !branco && resp === gab;
    return {
      ...q,
      gabarito: gab || null,
      resposta: branco ? null : resp,
      anulada,
      branco,
      acertou,
    };
  });

  const idsDisc = [...new Set(questoes.map((q) => q.disciplina))].filter((id) => porId[id]);

  const porDisciplina = idsDisc.map((id) => {
    const qs = questoes.filter((q) => q.disciplina === id);
    const acertos = qs.filter((q) => q.acertou).length;
    const brancos = qs.filter((q) => q.branco).length;
    const valor = pesos[id] ?? porId[id].valor_questao;

    // Taxa "limpa": desconta as questões respondidas no chute. Acerto no chute
    // infla o número e esconde uma lacuna que continua lá.
    const chutes = qs.filter((q) => q.chute);
    const chutesCertos = chutes.filter((q) => q.acertou).length;
    const semChuteTotal = qs.length - chutes.length;
    const semChuteAcertos = acertos - chutesCertos;

    return {
      id,
      nome: porId[id].nome,
      curto: porId[id].curto,
      cor: porId[id].cor,
      bloco: porId[id].bloco,
      total: qs.length,
      acertos,
      erros: qs.length - acertos,
      brancos,
      chutes: chutes.length,
      chutes_certos: chutesCertos,
      taxa: qs.length ? r2(acertos / qs.length) : null,
      taxa_sem_chutes: semChuteTotal > 0 ? r2(semChuteAcertos / semChuteTotal) : null,
      valor_questao: valor,
      pontos_possiveis: r2(qs.length * valor),
      pontos_obtidos: r2(acertos * valor),
      erradas: qs.filter((q) => !q.acertou).map((q) => q.n),
    };
  });

  const pontosObtidos = porDisciplina.reduce((s, d) => s + d.pontos_obtidos, 0);
  const pontosPossiveis = porDisciplina.reduce((s, d) => s + d.pontos_possiveis, 0);

  const somaBloco = (bloco, campo) =>
    porDisciplina.filter((d) => d.bloco === bloco).reduce((s, d) => s + d[campo], 0);

  const ce = cfg.cortes_eliminatorios;
  const possBas = somaBloco('basicos', 'pontos_possiveis');
  const possEsp = somaBloco('especificos', 'pontos_possiveis');
  const obtBas = somaBloco('basicos', 'pontos_obtidos');
  const obtEsp = somaBloco('especificos', 'pontos_obtidos');

  // Mapa de erros por tópico do edital — é o que vira plano de correção.
  const mapaTopicos = {};
  for (const q of questoes) {
    if (!q.topico) continue;
    const k = q.topico;
    mapaTopicos[k] = mapaTopicos[k] || {
      topico: k,
      disciplina: q.disciplina,
      total: 0,
      acertos: 0,
      questoes: [],
    };
    mapaTopicos[k].total++;
    if (q.acertou) mapaTopicos[k].acertos++;
    else mapaTopicos[k].questoes.push(q.n);
  }
  const topicos = Object.values(mapaTopicos)
    .map((t) => ({ ...t, erros: t.total - t.acertos, taxa: r2(t.acertos / t.total) }))
    .sort((a, b) => b.erros - a.erros || a.taxa - b.taxa);

  return {
    id: prova.id,
    nome: prova.nome,
    tipo: prova.tipo || 'simulado',
    banca: prova.banca || null,
    ano: prova.ano || null,
    cargo: prova.cargo || null,
    data_resolucao: prova.data_resolucao,
    tempo_minutos: prova.tempo_minutos ?? null,
    obs: prova.obs || '',
    total_questoes: questoes.length,
    acertos: questoes.filter((q) => q.acertou).length,
    erros: questoes.filter((q) => !q.acertou).length,
    brancos: questoes.filter((q) => q.branco).length,
    anuladas: questoes.filter((q) => q.anulada).length,
    chutes: questoes.filter((q) => q.chute).length,
    chutes_certos: questoes.filter((q) => q.chute && q.acertou).length,
    taxa: questoes.length ? r2(questoes.filter((q) => q.acertou).length / questoes.length) : null,
    // Precisão entre o que foi efetivamente respondido — mede julgamento,
    // separado de cobertura de conteúdo (que os brancos medem).
    taxa_respondidas: (() => {
      const resp = questoes.filter((q) => !q.branco);
      return resp.length ? r2(resp.filter((q) => q.acertou).length / resp.length) : null;
    })(),
    taxa_sem_chutes: (() => {
      const val = questoes.filter((q) => !q.branco && !q.chute);
      return val.length ? r2(val.filter((q) => q.acertou).length / val.length) : null;
    })(),
    pontos_obtidos: r1(pontosObtidos),
    pontos_possiveis: r1(pontosPossiveis),
    nota_normalizada: pontosPossiveis
      ? r1((pontosObtidos / pontosPossiveis) * cfg.prova.total_pontos)
      : null,
    checagem: {
      total: { ok: pontosObtidos >= (ce.minimo_total_pct / 100) * pontosPossiveis, atual: r1(pontosObtidos), exigido: r1((ce.minimo_total_pct / 100) * pontosPossiveis) },
      basicos: { ok: possBas === 0 || obtBas >= (ce.minimo_basicos_pct / 100) * possBas, atual: r1(obtBas), exigido: r1((ce.minimo_basicos_pct / 100) * possBas) },
      especificos: { ok: possEsp === 0 || obtEsp >= (ce.minimo_especificos_pct / 100) * possEsp, atual: r1(obtEsp), exigido: r1((ce.minimo_especificos_pct / 100) * possEsp) },
      zero_disciplina: { ok: !porDisciplina.some((d) => d.acertos === 0), atual: porDisciplina.filter((d) => d.acertos === 0).length },
    },
    por_disciplina: porDisciplina,
    topicos,
    questoes,
  };
}

// ---------------------------------------------------------------------------
// cronograma
// ---------------------------------------------------------------------------

const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export function gerarCronograma(cfg, stats) {
  const c = cfg.ciclo;
  const horasSemana = cfg.metas.horas_estudo_semana;
  const bonus = c.bonus || {};

  const elegiveis = stats.filter((s) => s.pontos > 0);

  const scored = elegiveis.map((s) => {
    const fator =
      c.fator_dificuldade_min +
      ((c.fator_dificuldade_max - c.fator_dificuldade_min) * s.dificuldade_efetiva) / 10;
    const score = s.repr * fator * (bonus[s.id] ?? 1);
    return { ...s, fator: r2(fator), score };
  });

  // Piso por disciplina, depois distribuição proporcional do que sobra.
  const piso = c.piso_horas_semana_por_disciplina;
  const pisoTotal = piso * scored.length;
  const sobra = Math.max(0, horasSemana - pisoTotal);
  const somaScore = scored.reduce((s, x) => s + x.score, 0) || 1;

  const alocacao = scored
    .map((s) => {
      const bruto = pisoTotal >= horasSemana
        ? (horasSemana * s.score) / somaScore
        : piso + (sobra * s.score) / somaScore;
      return { ...s, horas_semana: Math.round(bruto * 2) / 2 };
    })
    .sort((a, b) => b.horas_semana - a.horas_semana);

  // Reajuste do arredondamento para bater exatamente com a meta de horas.
  let diff = Math.round((horasSemana - alocacao.reduce((s, x) => s + x.horas_semana, 0)) * 2) / 2;
  let i = 0;
  while (Math.abs(diff) >= 0.5 && i < alocacao.length * 8) {
    const alvo = alocacao[i % alocacao.length];
    const passo = diff > 0 ? 0.5 : -0.5;
    if (alvo.horas_semana + passo >= piso) {
      alvo.horas_semana = Math.round((alvo.horas_semana + passo) * 2) / 2;
      diff = Math.round((diff - passo) * 2) / 2;
    }
    i++;
  }

  const grade = montarGrade(alocacao, cfg);

  const totalHoras = alocacao.reduce((s, x) => s + x.horas_semana, 0);
  const horasRevisao = r1((totalHoras * c.pct_tempo_revisao) / 100);

  return {
    horas_semana: r1(totalHoras),
    horas_dia_media: r1(totalHoras / (cfg.metas.dias_estudo_semana || 7)),
    horas_revisao_semana: horasRevisao,
    horas_questoes_semana: r1(totalHoras - horasRevisao),
    redacoes_semana: c.redacoes_por_semana,
    diarias: c.diarias_obrigatorias,
    alocacao: alocacao.map((a) => ({
      id: a.id,
      nome: a.nome,
      curto: a.curto,
      cor: a.cor,
      repr: a.repr,
      dificuldade: a.dificuldade_efetiva,
      fator: a.fator,
      bonus: bonus[a.id] ?? 1,
      horas_semana: a.horas_semana,
      pct_tempo: totalHoras ? r1((a.horas_semana / totalHoras) * 100) : 0,
      diaria: c.diarias_obrigatorias.includes(a.id),
    })),
    grade,
  };
}

/** Distribui as horas semanais nos 7 dias, priorizando as disciplinas diárias. */
function montarGrade(alocacao, cfg) {
  const dias = DIAS_SEMANA.map((nome) => ({ dia: nome, blocos: [], horas: 0 }));
  const diarias = new Set(cfg.ciclo.diarias_obrigatorias);

  // 1) disciplinas diárias: espalham um bloco em cada dia primeiro
  for (const a of alocacao.filter((x) => diarias.has(x.id))) {
    let restante = a.horas_semana;
    const base = Math.floor((restante / 7) * 2) / 2;
    for (const d of dias) {
      if (base <= 0) break;
      d.blocos.push({ id: a.id, curto: a.curto, cor: a.cor, horas: base });
      d.horas = r1(d.horas + base);
      restante = r1(restante - base);
    }
    // sobra vai para os dias mais leves
    while (restante >= 0.5) {
      const alvo = dias.slice().sort((x, y) => x.horas - y.horas)[0];
      const b = alvo.blocos.find((z) => z.id === a.id);
      if (b) b.horas = r1(b.horas + 0.5);
      else alvo.blocos.push({ id: a.id, curto: a.curto, cor: a.cor, horas: 0.5 });
      alvo.horas = r1(alvo.horas + 0.5);
      restante = r1(restante - 0.5);
    }
  }

  // 2) demais disciplinas: blocos de 1h (ou 0,5h) nos dias com menos carga
  for (const a of alocacao.filter((x) => !diarias.has(x.id))) {
    let restante = a.horas_semana;
    while (restante >= 0.5) {
      const passo = restante >= 1 ? 1 : 0.5;
      const alvo = dias.slice().sort((x, y) => x.horas - y.horas)[0];
      alvo.blocos.push({ id: a.id, curto: a.curto, cor: a.cor, horas: passo });
      alvo.horas = r1(alvo.horas + passo);
      restante = r1(restante - passo);
    }
  }

  for (const d of dias) d.blocos.sort((a, b) => b.horas - a.horas);
  return dias;
}

// ---------------------------------------------------------------------------
// revisões
// ---------------------------------------------------------------------------

export function gerarFilaRevisoes(cfg, edital, porId, hj) {
  const { intervalos_dias, estabilidade_base_dias, fator_estabilidade, limiar_retencao_critica } =
    cfg.revisao;

  const itens = [];

  for (const [discId, bloco] of Object.entries(edital.disciplinas || {})) {
    for (const t of bloco.topicos || []) {
      if (t.status !== 'concluido' || !t.concluido_em) continue;
      const base = parseData(t.concluido_em);
      if (!base) continue;

      const feitas = (t.revisoes || [])
        .map(parseData)
        .filter(Boolean)
        .sort((a, b) => a - b);
      const n = feitas.length;
      const ultimo = feitas.length ? feitas[feitas.length - 1] : base;

      // próxima data prevista
      let proxima;
      if (n < intervalos_dias.length) proxima = somaDias(base, intervalos_dias[n]);
      else proxima = somaDias(ultimo, intervalos_dias[intervalos_dias.length - 1]);

      const atraso = diffDias(hj, proxima); // >0 = atrasada
      const diasDesde = diffDias(hj, ultimo);
      const S = estabilidade_base_dias * Math.pow(fator_estabilidade, n);
      const retencao = Math.round(100 * Math.exp(-Math.max(0, diasDesde) / S));

      itens.push({
        topico: t.id,
        nome: t.nome,
        disciplina: discId,
        disciplina_nome: porId[discId]?.curto || discId,
        cor: porId[discId]?.cor || '#888',
        incidencia: t.incidencia || 'media',
        concluido_em: t.concluido_em,
        revisoes_feitas: n,
        ultima_revisao: isoData(ultimo),
        proxima: isoData(proxima),
        atraso_dias: atraso,
        dias_desde: diasDesde,
        retencao,
        critica: retencao < limiar_retencao_critica,
        estado: atraso > 0 ? 'atrasada' : atraso === 0 ? 'hoje' : 'futura',
      });
    }
  }

  itens.sort((a, b) => b.atraso_dias - a.atraso_dias || a.retencao - b.retencao);

  return {
    itens,
    atrasadas: itens.filter((i) => i.estado === 'atrasada'),
    hoje: itens.filter((i) => i.estado === 'hoje'),
    proximos7: itens.filter((i) => i.atraso_dias < 0 && i.atraso_dias >= -7),
    criticas: itens.filter((i) => i.critica),
    total_rastreados: itens.length,
    retencao_media: itens.length
      ? Math.round(itens.reduce((s, i) => s + i.retencao, 0) / itens.length)
      : null,
  };
}

// ---------------------------------------------------------------------------
// séries temporais
// ---------------------------------------------------------------------------

function gerarSeries(db, eventos, hj) {
  // --- semanal: questões e taxa de acerto
  const semanas = {};
  for (const e of eventos) {
    if (!e.data) continue;
    const k = isoData(inicioSemana(e.data));
    semanas[k] = semanas[k] || { semana: k, total: 0, acertos: 0, por_disciplina: {} };
    semanas[k].total += e.total;
    semanas[k].acertos += e.acertos;
    const pd = (semanas[k].por_disciplina[e.disciplina] = semanas[k].por_disciplina[e.disciplina] || {
      total: 0,
      acertos: 0,
    });
    pd.total += e.total;
    pd.acertos += e.acertos;
  }

  // --- semanal: horas de estudo
  const horas = {};
  for (const s of db.sessoes?.sessoes || []) {
    const d = parseData(s.data);
    if (!d) continue;
    const k = isoData(inicioSemana(d));
    horas[k] = horas[k] || { semana: k, minutos: 0, por_tipo: {}, por_disciplina: {} };
    const m = Number(s.minutos) || 0;
    horas[k].minutos += m;
    horas[k].por_tipo[s.tipo || 'outro'] = (horas[k].por_tipo[s.tipo || 'outro'] || 0) + m;
    if (s.disciplina)
      horas[k].por_disciplina[s.disciplina] = (horas[k].por_disciplina[s.disciplina] || 0) + m;
  }

  const chaves = [...new Set([...Object.keys(semanas), ...Object.keys(horas)])].sort();

  const semanal = chaves.map((k) => {
    const q = semanas[k] || { total: 0, acertos: 0, por_disciplina: {} };
    const h = horas[k] || { minutos: 0, por_tipo: {}, por_disciplina: {} };
    return {
      semana: k,
      questoes: q.total,
      acertos: q.acertos,
      taxa: q.total ? r2(q.acertos / q.total) : null,
      horas: r1(h.minutos / 60),
      por_tipo: h.por_tipo,
      questoes_por_disciplina: q.por_disciplina,
      horas_por_disciplina: h.por_disciplina,
    };
  });

  // --- diário dos últimos 120 dias (heatmap de constância)
  const diario = {};
  for (const s of db.sessoes?.sessoes || []) {
    const d = parseData(s.data);
    if (!d) continue;
    const k = isoData(d);
    diario[k] = diario[k] || { data: k, minutos: 0, questoes: 0 };
    diario[k].minutos += Number(s.minutos) || 0;
  }
  for (const e of eventos) {
    if (!e.data) continue;
    const k = isoData(e.data);
    diario[k] = diario[k] || { data: k, minutos: 0, questoes: 0 };
    diario[k].questoes += e.total;
  }
  for (const dd of db.anki?.dias || []) {
    const k = String(dd.data).slice(0, 10);
    diario[k] = diario[k] || { data: k, minutos: 0, questoes: 0 };
    diario[k].anki = Number(dd.revisoes) || 0;
  }

  const heat = [];
  for (let i = 119; i >= 0; i--) {
    const d = somaDias(hj, -i);
    const k = isoData(d);
    heat.push(diario[k] || { data: k, minutos: 0, questoes: 0 });
  }

  // --- evolução da taxa por disciplina (acumulada por semana)
  const evolucao = {};
  const acc = {};
  for (const k of chaves) {
    const q = semanas[k];
    if (!q) continue;
    for (const [disc, v] of Object.entries(q.por_disciplina)) {
      acc[disc] = acc[disc] || { total: 0, acertos: 0 };
      acc[disc].total += v.total;
      acc[disc].acertos += v.acertos;
      evolucao[disc] = evolucao[disc] || [];
      evolucao[disc].push({
        semana: k,
        taxa_semana: v.total ? r2(v.acertos / v.total) : null,
        taxa_acumulada: r2(acc[disc].acertos / acc[disc].total),
        questoes: v.total,
      });
    }
  }

  return { semanal, heat, evolucao };
}

// ---------------------------------------------------------------------------
// execução vs plano
// ---------------------------------------------------------------------------

function calcularExecucao(db, cronograma, porId, hj) {
  const inicio = inicioSemana(hj);
  const fim = somaDias(inicio, 7);

  const daSemana = (db.sessoes?.sessoes || []).filter((s) => {
    const d = parseData(s.data);
    return d && d >= inicio && d < fim;
  });

  const porDisc = {};
  for (const s of daSemana) {
    if (!s.disciplina) continue;
    porDisc[s.disciplina] = (porDisc[s.disciplina] || 0) + (Number(s.minutos) || 0);
  }

  const linhas = cronograma.alocacao.map((a) => {
    const feitas = (porDisc[a.id] || 0) / 60;
    return {
      id: a.id,
      curto: a.curto,
      cor: a.cor,
      planejado: a.horas_semana,
      executado: r1(feitas),
      pct: a.horas_semana ? Math.round((feitas / a.horas_semana) * 100) : 0,
      saldo: r1(feitas - a.horas_semana),
    };
  });

  const totalPlan = cronograma.horas_semana;
  const totalExec = r1(daSemana.reduce((s, x) => s + (Number(x.minutos) || 0), 0) / 60);

  const porTipo = {};
  for (const s of daSemana) porTipo[s.tipo || 'outro'] = r1((porTipo[s.tipo || 'outro'] || 0) + (Number(s.minutos) || 0) / 60);

  return {
    semana_inicio: isoData(inicio),
    planejado: totalPlan,
    executado: totalExec,
    pct: totalPlan ? Math.round((totalExec / totalPlan) * 100) : 0,
    linhas,
    por_tipo: porTipo,
  };
}

// ---------------------------------------------------------------------------
// Anki
// ---------------------------------------------------------------------------

function resumirAnki(anki, hj) {
  const dias = (anki?.dias || [])
    .slice()
    .sort((a, b) => String(a.data).localeCompare(String(b.data)));
  if (!dias.length) return { ativo: false, dias: [], resumo: null };

  const ultimos30 = dias.filter((d) => {
    const p = parseData(d.data);
    return p && diffDias(hj, p) <= 30;
  });

  const soma = (arr, k) => arr.reduce((s, x) => s + (Number(x[k]) || 0), 0);
  const rev30 = soma(ultimos30, 'revisoes');
  const ac30 = soma(ultimos30, 'acertos');

  // Sequência de dias consecutivos com revisão, contando de hoje para trás.
  const set = new Set(dias.filter((d) => (Number(d.revisoes) || 0) > 0).map((d) => String(d.data).slice(0, 10)));
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const k = isoData(somaDias(hj, -i));
    if (set.has(k)) streak++;
    else if (i > 0) break;
  }

  return {
    ativo: true,
    dias,
    resumo: {
      dias_registrados: dias.length,
      revisoes_30d: rev30,
      acertos_30d: ac30,
      taxa_30d: rev30 ? r2(ac30 / rev30) : null,
      media_dia_30d: ultimos30.length ? Math.round(rev30 / ultimos30.length) : 0,
      tempo_30d_min: soma(ultimos30, 'tempo_min'),
      pendentes: Number(dias[dias.length - 1]?.pendentes) || 0,
      streak,
      ultima_sync: dias[dias.length - 1]?.data || null,
    },
  };
}

// ---------------------------------------------------------------------------
// alertas
// ---------------------------------------------------------------------------

function gerarAlertas(ctx) {
  const { cfg, stats, checagem, revisoes, series, execucao, diagPreenchido, redacoes, editalTotais, diasParaProva, prioridades, hj, anki } = ctx;
  const a = [];

  const add = (nivel, titulo, detalhe, acao) => a.push({ nivel, titulo, detalhe, acao });

  if (!diagPreenchido)
    add('info', 'Diagnóstico pessoal não preenchido',
      'Sem a autoavaliação de dificuldade, o cronograma distribui as horas só pelo peso de cada matéria na prova.',
      'Preencher dados/diagnostico.json (nota 0-10 por disciplina) e rodar o build.');

  if (!cfg.concurso.data_prova_estimada)
    add('info', 'Data da prova ainda não confirmada',
      `O planejamento está rodando sobre a data-alvo ${cfg.concurso.data_prova_alvo}.`,
      'Assim que o edital 2026 sair, preencher concurso.data_prova_estimada em config.json.');

  for (const k of ['total', 'basicos', 'especificos']) {
    const c = checagem[k];
    if (c.ok === false)
      add('critico', `Risco eliminatório: ${c.rotulo}`,
        `Projeção atual: ${c.atual} pontos, exigido ${c.exigido}.`,
        'Priorizar as disciplinas do topo do ranking de pontos em risco.');
  }

  for (const s of stats) {
    if (s.zerada_medida)
      add('critico', `${s.curto} está ZERADA — elimina sozinha`,
        `${s.q_total} questões registradas, nenhum acerto. Zerar qualquer disciplina elimina do concurso, por melhor que seja a nota total.`,
        `Um único acerto resolve o critério. Fechar o conteúdo mínimo de ${s.nome} tem prioridade sobre qualquer otimização de nota.`);
    if (s.taxa_efetiva < 0.5 && s.q_total >= cfg.questoes.minimo_amostra_confiavel)
      add('critico', `${s.curto} abaixo de 50%`,
        `Taxa de acerto de ${Math.round(s.taxa_efetiva * 100)}% em ${s.q_total} questões. São ${s.pontos_em_risco} pontos em risco.`,
        `Voltar à teoria dos tópicos mais errados de ${s.nome} antes de resolver mais questões.`);
    else if (s.gap_meta > 0.15 && !s.amostra_fraca)
      add('atencao', `${s.curto} longe da meta`,
        `${Math.round(s.taxa_efetiva * 100)}% contra meta de ${cfg.metas.aproveitamento_alvo_questoes}%. ${s.pontos_recuperaveis} pontos recuperáveis.`,
        `Aumentar a carga de questões e revisão em ${s.nome}.`);
    if (s.q_total === 0 && s.pontos > 0)
      add('info', `Sem questões registradas em ${s.curto}`,
        'A projeção dessa disciplina está sendo estimada, não medida.',
        `Resolver ao menos ${cfg.questoes.minimo_amostra_confiavel} questões de ${s.nome} para calibrar.`);
  }

  if (revisoes.atrasadas.length)
    add(revisoes.atrasadas.length > 10 ? 'critico' : 'atencao',
      `${revisoes.atrasadas.length} revisões atrasadas`,
      `A mais antiga está ${revisoes.atrasadas[0].atraso_dias} dias em atraso. Retenção média da fila: ${revisoes.retencao_media}%.`,
      'Limpar a fila de atrasadas antes de abrir conteúdo novo.');

  if (revisoes.criticas.length)
    add('atencao', `${revisoes.criticas.length} tópicos com retenção crítica`,
      `Abaixo de ${cfg.revisao.limiar_retencao_critica}% de retenção estimada.`,
      'Revisar por flashcard ou resumo — é mais rápido que reestudar do zero.');

  const ultimaSemana = series.semanal[series.semanal.length - 1];
  if (ultimaSemana && ultimaSemana.questoes < cfg.metas.questoes_meta_semana * 0.6)
    add('atencao', 'Volume de questões abaixo da meta semanal',
      `${ultimaSemana.questoes} questões na semana contra meta de ${cfg.metas.questoes_meta_semana}.`,
      'Resolver questões é o que gera dado de desempenho — sem volume, o dashboard fica cego.');

  if (execucao.pct < 70 && execucao.planejado > 0)
    add('atencao', 'Execução do cronograma abaixo do planejado',
      `${execucao.executado}h de ${execucao.planejado}h planejadas nesta semana (${execucao.pct}%).`,
      'Ou recuperar as horas, ou ajustar metas.horas_estudo_semana para um número realista.');

  if (!redacoes.length)
    add('atencao', 'Nenhuma redação treinada',
      `A redação é ELIMINATÓRIA: menos de ${cfg.cortes_eliminatorios.redacao_nota_minima} pontos e a nota da objetiva não importa.`,
      'Fazer a primeira redação cronometrada para saber onde está o ponto de partida.');
  else if (checagem.redacao.ok === false)
    add('critico', 'Última redação abaixo do corte',
      `Nota ${checagem.redacao.atual} contra mínimo de ${checagem.redacao.exigido}.`,
      'Aumentar para 2 redações por semana até cruzar o corte com folga.');

  if (diasParaProva != null && diasParaProva > 0 && editalTotais.pct < 100) {
    const restantes = editalTotais.total - editalTotais.concluidos;
    const ritmo = restantes / Math.max(1, diasParaProva / 7);
    add('info', 'Ritmo necessário para fechar o edital',
      `Faltam ${restantes} tópicos e ${diasParaProva} dias. É preciso concluir ~${r1(ritmo)} tópicos por semana.`,
      'Se o ritmo não for viável, cortar profundidade nos tópicos de baixa incidência.');
  }

  if (anki?.ativo && anki.resumo && anki.resumo.media_dia_30d < cfg.metas.anki_meta_dia * 0.6)
    add('info', 'Anki abaixo da meta diária',
      `Média de ${anki.resumo.media_dia_30d} cards/dia contra meta de ${cfg.metas.anki_meta_dia}.`,
      'A fila de cards vencidos cresce em juros compostos — deixar acumular custa caro depois.');

  const ordem = { critico: 0, atencao: 1, info: 2 };
  a.sort((x, y) => ordem[x.nivel] - ordem[y.nivel]);

  const topo = prioridades[0];
  const proximaAcao = revisoes.atrasadas.length
    ? `Zerar as ${revisoes.atrasadas.length} revisões atrasadas — começando por ${revisoes.atrasadas[0].nome}.`
    : topo
      ? `Atacar ${topo.nome}: ${r1(topo.pontos_em_risco)} pontos em risco, o maior da prova.`
      : 'Registrar as primeiras questões para o sistema começar a medir.';

  return { itens: a, proxima_acao: proximaAcao };
}
