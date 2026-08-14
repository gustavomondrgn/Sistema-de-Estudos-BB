/* =========================================================================
   Sistema BB — dashboard
   Renderiza o modelo já calculado em db.js (window.BB). Não calcula regra de
   negócio aqui: qualquer fórmula mora em scripts/lib/calc.mjs.
   ========================================================================= */

(function () {
  'use strict';

  if (!window.BB) {
    document.body.innerHTML =
      '<div style="padding:40px;font-family:system-ui">' +
      '<h2>db.js não encontrado</h2><p>Rode <code>node scripts/build.mjs</code> (ou <code>atualizar.cmd</code>) para gerar os dados.</p></div>';
    return;
  }

  // BB é reatribuível: o arquivo único embute também um conjunto de exemplo,
  // e o botão da barra lateral alterna entre os dois.
  let BB = window.BB;
  let DISC = Object.fromEntries(BB.disciplinas.map((d) => [d.id, d]));
  let modoExemplo = false;

  // ---------------------------------------------------------------- utils

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );

  const n1 = (v) => (v == null ? '—' : (Math.round(v * 10) / 10).toLocaleString('pt-BR'));
  const n0 = (v) => (v == null ? '—' : Math.round(v).toLocaleString('pt-BR'));
  const pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%');

  function dataBr(iso) {
    if (!iso) return '—';
    const [a, m, d] = String(iso).slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
  }

  function plural(n, sing, plur) {
    return `${n0(n)} ${n === 1 ? sing : plur}`;
  }

  function escuro() {
    const t = document.documentElement.getAttribute('data-theme');
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  /** Cor categórica da disciplina, no passo certo para o tema atual. */
  function cor(id) {
    const d = DISC[id];
    if (!d) return 'var(--axis)';
    return escuro() ? d.cor_dark || d.cor : d.cor;
  }

  /** Cor de status — reservada, nunca usada como "série 9". */
  function corStatus(taxa) {
    if (taxa == null) return 'var(--axis)';
    const meta = BB.config.metas.aproveitamento_alvo_questoes / 100;
    if (taxa < 0.5) return 'var(--critical)';
    if (taxa < 0.7) return 'var(--serious)';
    if (taxa < meta) return 'var(--warning)';
    return 'var(--good)';
  }

  // ------------------------------------------------------------- tooltip

  const tip = $('#tip');
  document.addEventListener('mousemove', (e) => {
    const alvo = e.target.closest('[data-tip]');
    if (!alvo) {
      tip.classList.remove('on');
      return;
    }
    tip.innerHTML = alvo.getAttribute('data-tip');
    tip.classList.add('on');
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 14;
    let y = e.clientY + 14;
    if (x + r.width > window.innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  });

  // -------------------------------------------------------------- charts

  /**
   * Caminho de barra com apenas a ponta de dado arredondada (4px).
   * A base fica quadrada, ancorada na linha de base — spec de marcas.
   */
  function barraH(x, y, w, h, r = 4) {
    const rr = Math.min(r, Math.max(0, w), h / 2);
    if (w <= 0.5) return `M${x} ${y}h0.5v${h}h-0.5z`;
    return `M${x} ${y}h${w - rr}a${rr} ${rr} 0 0 1 ${rr} ${rr}v${h - 2 * rr}a${rr} ${rr} 0 0 1 ${-rr} ${rr}h${-(w - rr)}z`;
  }

  function barraV(x, y, w, h, r = 4) {
    const rr = Math.min(r, w / 2, Math.max(0, h));
    if (h <= 0.5) return `M${x} ${y + h}h${w}v0.5h${-w}z`;
    return `M${x} ${y + rr}a${rr} ${rr} 0 0 1 ${rr} ${-rr}h${w - 2 * rr}a${rr} ${rr} 0 0 1 ${rr} ${rr}v${h - rr}h${-w}z`;
  }

  /**
   * Barras horizontais com rótulo direto no fim da barra.
   * itens: [{ id, label, v, cor, tip, sub }]
   */
  function chartBarrasH(itens, opts = {}) {
    const {
      largura = 720,
      alturaBarra = 22,
      espaco = 12,
      colRotulo = 132,
      max = null,
      fmt = n1,
      sufixo = '',
      linhaMeta = null,
      rotuloMeta = '',
    } = opts;

    if (!itens.length) return '';
    const maxV = max != null ? max : Math.max(...itens.map((i) => i.v), 0.001);
    const areaX = colRotulo;
    const areaW = largura - colRotulo - 62;
    const alt = itens.length * (alturaBarra + espaco) + 26;
    const esc0 = (v) => (maxV > 0 ? (v / maxV) * areaW : 0);

    let s = `<svg class="chart" viewBox="0 0 ${largura} ${alt}" role="img">`;

    // grade recessiva a cada 25%
    for (let g = 0; g <= 4; g++) {
      const x = areaX + (areaW * g) / 4;
      s += `<line class="grid-line" x1="${x}" y1="0" x2="${x}" y2="${alt - 22}"/>`;
      s += `<text class="axis-label" x="${x}" y="${alt - 7}" text-anchor="middle">${fmt((maxV * g) / 4)}${sufixo}</text>`;
    }

    if (linhaMeta != null && linhaMeta <= maxV) {
      const x = areaX + esc0(linhaMeta);
      s += `<line x1="${x}" y1="0" x2="${x}" y2="${alt - 22}" stroke="var(--text-muted)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      if (rotuloMeta)
        s += `<text class="axis-label" x="${x + 4}" y="10" text-anchor="start">${esc(rotuloMeta)}</text>`;
    }

    itens.forEach((it, i) => {
      const y = i * (alturaBarra + espaco) + 2;
      const w = Math.max(0, esc0(it.v));
      const t = it.tip ? ` data-tip="${esc(it.tip)}"` : '';
      s += `<text class="mark-label strong" x="${colRotulo - 10}" y="${y + alturaBarra / 2 + 4}" text-anchor="end">${esc(it.label)}</text>`;
      s += `<path d="${barraH(areaX, y, w, alturaBarra)}" fill="${it.cor}"${t}/>`;
      s += `<text class="mark-label" x="${areaX + w + 8}" y="${y + alturaBarra / 2 + 4}">${esc(it.rotuloValor != null ? it.rotuloValor : fmt(it.v) + sufixo)}</text>`;
    });

    s += `<line class="axis-line" x1="${areaX}" y1="0" x2="${areaX}" y2="${alt - 22}"/>`;
    return s + '</svg>';
  }

  /** Barras verticais simples (uma série). */
  function chartBarrasV(itens, opts = {}) {
    const { largura = 720, altura = 190, fmt = n0, sufixo = '', cor: c = 'var(--accent)', max = null } = opts;
    if (!itens.length) return '';
    const maxV = max != null ? max : Math.max(...itens.map((i) => i.v), 0.001);
    const padE = 42, padB = 26, padT = 14;
    const areaW = largura - padE - 10;
    const areaH = altura - padB - padT;
    const passo = areaW / itens.length;
    const larg = Math.min(30, passo - 4); // 2px+ de folga entre barras

    let s = `<svg class="chart" viewBox="0 0 ${largura} ${altura}" role="img">`;
    for (let g = 0; g <= 3; g++) {
      const y = padT + areaH - (areaH * g) / 3;
      s += `<line class="grid-line" x1="${padE}" y1="${y}" x2="${largura - 6}" y2="${y}"/>`;
      s += `<text class="axis-label" x="${padE - 8}" y="${y + 3.5}" text-anchor="end">${fmt((maxV * g) / 3)}${sufixo}</text>`;
    }
    itens.forEach((it, i) => {
      const h = maxV > 0 ? (it.v / maxV) * areaH : 0;
      const x = padE + i * passo + (passo - larg) / 2;
      const y = padT + areaH - h;
      const t = it.tip ? ` data-tip="${esc(it.tip)}"` : '';
      s += `<path d="${barraV(x, y, larg, h)}" fill="${it.cor || c}"${t}/>`;
      if (it.label)
        s += `<text class="axis-label" x="${x + larg / 2}" y="${altura - 8}" text-anchor="middle">${esc(it.label)}</text>`;
    });
    s += `<line class="axis-line" x1="${padE}" y1="${padT + areaH}" x2="${largura - 6}" y2="${padT + areaH}"/>`;
    return s + '</svg>';
  }

  /** Linha única com pontos e faixa de meta. */
  function chartLinha(pontos, opts = {}) {
    const { largura = 720, altura = 200, fmt = (v) => Math.round(v * 100) + '%', meta = null, min = 0, max = 1 } = opts;
    if (pontos.length < 1) return '';
    const padE = 44, padB = 26, padT = 14, padD = 12;
    const areaW = largura - padE - padD;
    const areaH = altura - padB - padT;
    const px = (i) => (pontos.length === 1 ? padE + areaW / 2 : padE + (areaW * i) / (pontos.length - 1));
    const py = (v) => padT + areaH - ((v - min) / (max - min)) * areaH;

    let s = `<svg class="chart" viewBox="0 0 ${largura} ${altura}" role="img">`;
    for (let g = 0; g <= 4; g++) {
      const v = min + ((max - min) * g) / 4;
      const y = py(v);
      s += `<line class="grid-line" x1="${padE}" y1="${y}" x2="${largura - 6}" y2="${y}"/>`;
      s += `<text class="axis-label" x="${padE - 8}" y="${y + 3.5}" text-anchor="end">${fmt(v)}</text>`;
    }
    if (meta != null) {
      const y = py(meta);
      s += `<line x1="${padE}" y1="${y}" x2="${largura - 6}" y2="${y}" stroke="var(--good)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<text class="axis-label" x="${largura - 8}" y="${y - 5}" text-anchor="end" fill="var(--success-text)">meta ${fmt(meta)}</text>`;
    }

    const validos = pontos.map((p, i) => ({ ...p, i })).filter((p) => p.v != null);
    if (validos.length) {
      const d = validos.map((p, k) => `${k ? 'L' : 'M'}${px(p.i)} ${py(p.v)}`).join(' ');
      s += `<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      validos.forEach((p) => {
        s += `<circle cx="${px(p.i)}" cy="${py(p.v)}" r="4.5" fill="var(--accent)" stroke="var(--surface-1)" stroke-width="2" data-tip="${esc(p.tip || '')}"/>`;
      });
    }
    pontos.forEach((p, i) => {
      if (p.label && (pontos.length <= 12 || i % Math.ceil(pontos.length / 10) === 0))
        s += `<text class="axis-label" x="${px(i)}" y="${altura - 8}" text-anchor="middle">${esc(p.label)}</text>`;
    });
    s += `<line class="axis-line" x1="${padE}" y1="${padT + areaH}" x2="${largura - 6}" y2="${padT + areaH}"/>`;
    return s + '</svg>';
  }

  /** Barras agrupadas de duas séries (planejado x executado). */
  function chartDuplo(itens, opts = {}) {
    const { largura = 720, colRotulo = 118, altura_item = 34, rotA = 'Planejado', rotB = 'Executado' } = opts;
    if (!itens.length) return '';
    const maxV = Math.max(...itens.flatMap((i) => [i.a, i.b]), 0.001);
    const areaX = colRotulo;
    const areaW = largura - colRotulo - 56;
    const alt = itens.length * altura_item + 30;
    const hb = 9; // duas barras finas de 9px com 2px de folga

    let s = `<svg class="chart" viewBox="0 0 ${largura} ${alt}" role="img">`;
    for (let g = 0; g <= 4; g++) {
      const x = areaX + (areaW * g) / 4;
      s += `<line class="grid-line" x1="${x}" y1="0" x2="${x}" y2="${alt - 24}"/>`;
      s += `<text class="axis-label" x="${x}" y="${alt - 8}" text-anchor="middle">${n1((maxV * g) / 4)}h</text>`;
    }
    itens.forEach((it, i) => {
      const y = i * altura_item + 4;
      const wa = (it.a / maxV) * areaW;
      const wb = (it.b / maxV) * areaW;
      s += `<text class="mark-label strong" x="${colRotulo - 10}" y="${y + 13}" text-anchor="end">${esc(it.label)}</text>`;
      s += `<path d="${barraH(areaX, y, wa, hb, 3)}" fill="var(--axis)" data-tip="${esc(rotA)}: <b>${n1(it.a)}h</b>"/>`;
      s += `<path d="${barraH(areaX, y + hb + 2, wb, hb, 3)}" fill="${it.cor}" data-tip="${esc(rotB)}: <b>${n1(it.b)}h</b> (${it.pct}% do plano)"/>`;
      s += `<text class="mark-label" x="${areaX + Math.max(wa, wb) + 8}" y="${y + 15}">${it.pct}%</text>`;
    });
    s += `<line class="axis-line" x1="${areaX}" y1="0" x2="${areaX}" y2="${alt - 24}"/>`;
    return s + '</svg>';
  }

  /** Régua de nota 0–100 com marcações dos cortes. */
  function chartEscalaNota(nota, cfg) {
    const largura = 720, altura = 78;
    const padE = 8, padD = 8;
    const areaW = largura - padE - padD;
    const x = (v) => padE + (v / 100) * areaW;
    const y = 26, h = 16;

    const marcas = [
      { v: 50, rot: 'corte mínimo', cor: 'var(--critical)' },
      { v: cfg.metas.nota_minima_seguranca, rot: 'segurança', cor: 'var(--serious)' },
      { v: cfg.metas.nota_alvo, rot: 'alvo', cor: 'var(--good)' },
    ];

    let s = `<svg class="chart" viewBox="0 0 ${largura} ${altura}" role="img">`;
    s += `<rect x="${padE}" y="${y}" width="${areaW}" height="${h}" rx="4" fill="var(--grid)"/>`;
    s += `<path d="${barraH(padE, y, (Math.min(nota, 100) / 100) * areaW, h)}" fill="var(--accent)"/>`;

    marcas.forEach((m) => {
      const mx = x(m.v);
      s += `<line x1="${mx}" y1="${y - 7}" x2="${mx}" y2="${y + h + 7}" stroke="${m.cor}" stroke-width="2"/>`;
      s += `<text class="axis-label" x="${mx}" y="${y - 12}" text-anchor="middle" fill="${m.cor}">${m.rot} ${n1(m.v)}</text>`;
    });

    for (let g = 0; g <= 10; g++) {
      s += `<text class="axis-label" x="${x(g * 10)}" y="${y + h + 20}" text-anchor="middle">${g * 10}</text>`;
    }
    return s + '</svg>';
  }

  /** Mini linha (sparkline) para small multiples. */
  function sparkline(vals, opts = {}) {
    const { largura = 160, altura = 40, meta = null } = opts;
    const pts = vals.filter((v) => v != null);
    if (pts.length < 2) return `<svg class="chart" viewBox="0 0 ${largura} ${altura}"><text class="axis-label" x="6" y="${altura / 2 + 4}">amostra insuficiente</text></svg>`;
    const min = 0, max = 1;
    const px = (i) => (largura * i) / (vals.length - 1);
    const py = (v) => altura - 4 - ((v - min) / (max - min)) * (altura - 8);
    let s = `<svg class="chart" viewBox="0 0 ${largura} ${altura}">`;
    if (meta != null) s += `<line x1="0" y1="${py(meta)}" x2="${largura}" y2="${py(meta)}" stroke="var(--good)" stroke-width="1" stroke-dasharray="3 3"/>`;
    let d = '', aberto = false;
    vals.forEach((v, i) => {
      if (v == null) { aberto = false; return; }
      d += `${aberto ? 'L' : 'M'}${px(i)} ${py(v)} `;
      aberto = true;
    });
    s += `<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    const ultimo = vals.map((v, i) => ({ v, i })).filter((p) => p.v != null).pop();
    if (ultimo) s += `<circle cx="${px(ultimo.i)}" cy="${py(ultimo.v)}" r="3.5" fill="var(--accent)"/>`;
    return s + '</svg>';
  }

  // ------------------------------------------------------- blocos comuns

  function tile(label, valor, unidade, rodape, classe) {
    return `<div class="tile">
      <span class="label">${esc(label)}</span>
      <span class="value">${valor}${unidade ? `<span class="unit"> ${esc(unidade)}</span>` : ''}</span>
      ${rodape ? `<span class="foot ${classe || ''}">${rodape}</span>` : ''}
    </div>`;
  }

  function badgeCheck(c) {
    if (c.ok === null) return `<span class="badge">sem dado</span>`;
    return c.ok
      ? `<span class="badge ok"><i class="dot"></i>ok</span>`
      : `<span class="badge crit"><i class="dot"></i>reprovado</span>`;
  }

  function vazio(titulo, msg) {
    return `<div class="vazio"><strong>${esc(titulo)}</strong>${esc(msg)}</div>`;
  }

  function legendaDisciplinas(ids) {
    return (
      '<div class="legenda">' +
      ids
        .map(
          (id) =>
            `<span><i class="swatch" style="background:${cor(id)}"></i>${esc(DISC[id] ? DISC[id].curto : id)}</span>`
        )
        .join('') +
      '</div>'
    );
  }

  // --------------------------------------------------------------- pages

  function pgGeral() {
    const r = BB.resumo;
    const c = BB.checagem;
    const conf = Math.round(r.confianca * 100);

    const reprovados = ['total', 'basicos', 'especificos', 'zero_disciplina'].filter((k) => c[k].ok === false);

    let h = `<div class="page-head">
      <h2>Visão geral</h2>
      <p>Onde a preparação está hoje, em uma tela. A nota projetada é a soma, disciplina por disciplina, da sua taxa de acerto multiplicada pelo peso daquela matéria na prova.</p>
    </div>`;

    h += `<section><div class="grid g-2-1">
      <div class="hero">
        <div class="hero-top">
          <div>
            <div class="hero-label">Nota projetada na objetiva</div>
            <div class="hero-num">${n1(r.nota_projetada)}<span class="unit">/ ${n0(r.total_pontos)} pts</span></div>
          </div>
          <div style="text-align:right">
            <div class="hero-label">Confiança do cálculo</div>
            <div style="font-size:24px;font-weight:640;letter-spacing:-.02em">${conf}%</div>
            <div style="font-size:11.5px;color:var(--text-muted);max-width:22ch">${conf < 50 ? 'baseado sobretudo na autoavaliação' : 'baseado em questões resolvidas'}</div>
          </div>
        </div>
        <div style="margin-top:16px">${chartEscalaNota(r.nota_projetada, BB.config)}</div>
        <div class="nota-rodape">${
          r.gap_alvo > 0
            ? `Faltam <strong>${n1(r.gap_alvo)} pontos</strong> para a meta de ${n1(r.nota_alvo)}.`
            : `A projeção já está <strong>${n1(-r.gap_alvo)} pontos acima</strong> da meta de ${n1(r.nota_alvo)}.`
        } A nota de corte do BB 2023 foi de ~52 pontos em regiões de baixa concorrência a 85 pontos na microrregião mais disputada do Rio.</div>
      </div>

      <div class="card">
        <h4>Checagem eliminatória</h4>
        <p class="card-sub">Falhar em qualquer um destes elimina, independentemente da nota final.</p>
        <div class="tabela-wrap"><table><tbody>
          ${['total', 'basicos', 'especificos', 'zero_disciplina', 'redacao']
            .map((k) => {
              const x = c[k];
              return `<tr><td>${esc(x.rotulo)}</td><td class="num" style="white-space:nowrap">${
                k === 'zero_disciplina'
                  ? `${n0(x.atual)}`
                  : x.atual == null
                    ? '—'
                    : `${n1(x.atual)}${x.exigido != null ? ` <span style="color:var(--text-muted)">/ ${n1(x.exigido)}</span>` : ''}`
              }</td><td class="num">${badgeCheck(x)}</td></tr>`;
            })
            .join('')}
        </tbody></table></div>
      </div>
    </div></section>`;

    h += `<section><div class="grid g4">
      ${tile(
        'Questões resolvidas',
        n0(r.questoes_total),
        '',
        r.taxa_global != null ? `${pct(r.taxa_global)} de acerto geral` : 'sem registros ainda',
        r.taxa_global != null && r.taxa_global >= BB.config.metas.aproveitamento_alvo_questoes / 100 ? 'good' : ''
      )}
      ${tile('Edital concluído', n0(r.edital.pct), '%', `${n0(r.edital.concluidos)} de ${n0(r.edital.total)} tópicos`)}
      ${tile(
        'Revisões atrasadas',
        n0(BB.revisoes.atrasadas.length),
        '',
        BB.revisoes.retencao_media != null ? `retenção média ${BB.revisoes.retencao_media}%` : 'nenhum tópico rastreado',
        BB.revisoes.atrasadas.length ? 'bad' : 'good'
      )}
      ${tile(
        r.data_prova_confirmada ? 'Dias para a prova' : 'Dias para a data-alvo',
        r.dias_para_prova == null ? '—' : n0(r.dias_para_prova),
        '',
        r.data_prova ? dataBr(r.data_prova) + (r.data_prova_confirmada ? '' : ' (estimada)') : 'defina em config.json'
      )}
    </div></section>`;

    h += `<section>
      <div class="destaque"><span class="rot">Próxima ação</span><strong>${esc(BB.alertas.proxima_acao)}</strong></div>
    </section>`;

    if (reprovados.length || BB.alertas.itens.length) {
      h += `<section><h3>Alertas <span class="sub">${BB.alertas.itens.length} no total</span></h3>`;
      h += BB.alertas.itens
        .map(
          (a) => `<div class="alerta ${a.nivel}">
            <span class="icone">${a.nivel === 'critico' ? '!' : a.nivel === 'atencao' ? '▲' : 'i'}</span>
            <div><div class="titulo">${esc(a.titulo)}</div>
            <div class="detalhe">${esc(a.detalhe)}</div>
            ${a.acao ? `<div class="acao">${esc(a.acao)}</div>` : ''}</div>
          </div>`
        )
        .join('');
      h += `</section>`;
    }

    // pontos em risco
    const pr = BB.prioridades.slice();
    h += `<section><h3>Onde estão os pontos em risco <span class="sub">peso da matéria × o que você ainda erra</span></h3>
      <div class="card">
        ${chartBarrasH(
          pr.map((p) => ({
            label: p.curto,
            v: p.pontos_em_risco,
            cor: cor(p.id),
            rotuloValor: `${n1(p.pontos_em_risco)} pts`,
            tip: `<b>${esc(p.nome)}</b><br><span class="l">Peso na prova:</span> ${n1(p.pontos)} pts (${n1(p.repr)}%)<br><span class="l">Taxa de acerto:</span> ${pct(p.taxa)}<br><span class="l">Pontos em risco:</span> <b>${n1(p.pontos_em_risco)}</b>${p.amostra_fraca ? '<br><span class="l">amostra fraca — estimativa</span>' : ''}`,
          })),
          { sufixo: '', fmt: n1 }
        )}
        <div class="nota-rodape">Pontos em risco = peso da disciplina × (1 − taxa de acerto). É a leitura mais direta de onde uma hora de estudo compra mais nota. Barras com amostra fraca são estimadas a partir do seu diagnóstico, não medidas.</div>
      </div>
    </section>`;

    // constância
    h += `<section><h3>Constância <span class="sub">últimos 120 dias</span></h3><div class="card">${heatmap()}</div></section>`;

    return h;
  }

  function heatmap() {
    const dias = BB.series.heat;
    const maxMin = Math.max(...dias.map((d) => d.minutos), 1);
    const cel = dias
      .map((d) => {
        const int = d.minutos / maxMin;
        const bg =
          d.minutos === 0
            ? 'var(--grid)'
            : `color-mix(in srgb, var(--accent) ${Math.round(18 + int * 82)}%, var(--grid))`;
        return `<i style="background:${bg}" data-tip="<b>${dataBr(d.data)}</b><br>${n1(d.minutos / 60)}h de estudo<br>${n0(d.questoes)} questões${d.anki ? `<br>${n0(d.anki)} cards no Anki` : ''}"></i>`;
      })
      .join('');
    const totalH = dias.reduce((s, d) => s + d.minutos, 0) / 60;
    const ativos = dias.filter((d) => d.minutos > 0 || d.questoes > 0).length;
    return `<div style="overflow-x:auto"><div class="heat">${cel}</div></div>
      <div class="nota-rodape">${n1(totalH)}h em ${plural(ativos, 'dia ativo', 'dias ativos')} de 120. Cada coluna é uma semana; cada célula, um dia. Alimentado por <code class="inline">dados/sessoes.json</code>.</div>`;
  }

  function pgDesempenho() {
    const sem = BB.series.semanal;
    const meta = BB.config.metas.aproveitamento_alvo_questoes / 100;

    let h = `<div class="page-head">
      <h2>Desempenho</h2>
      <p>A métrica que decide a aprovação não é acertar muito numa matéria, é acertar parelho em todas. Uma disciplina fraca derruba a nota inteira, e zerar qualquer uma elimina.</p>
    </div>`;

    const comDados = BB.disciplinas.filter((d) => d.pontos > 0);

    h += `<section><h3>Taxa de acerto por disciplina</h3><div class="card">
      ${chartBarrasH(
        comDados
          .slice()
          .sort((a, b) => a.taxa_efetiva - b.taxa_efetiva)
          .map((d) => ({
            label: d.curto,
            v: d.taxa_efetiva * 100,
            cor: cor(d.id),
            rotuloValor: `${Math.round(d.taxa_efetiva * 100)}%${d.amostra_fraca ? ' *' : ''}`,
            tip: `<b>${esc(d.nome)}</b><br><span class="l">Questões:</span> ${n0(d.q_total)} (${n0(d.q_acertos)} certas)<br><span class="l">Taxa:</span> ${pct(d.taxa_efetiva)}<br><span class="l">Últimos ${BB.config.questoes.janela_recente_dias} dias:</span> ${d.taxa_recente != null ? pct(d.taxa_recente) : '—'}<br><span class="l">Confiança:</span> ${Math.round(d.confianca * 100)}%`,
          })),
        { max: 100, sufixo: '%', fmt: n0, linhaMeta: BB.config.metas.aproveitamento_alvo_questoes, rotuloMeta: 'meta' }
      )}
      <div class="nota-rodape">* amostra abaixo de ${BB.config.questoes.minimo_amostra_confiavel} questões — o valor mistura o que foi medido com a estimativa do diagnóstico. A linha tracejada é a meta de ${BB.config.metas.aproveitamento_alvo_questoes}%.</div>
    </div></section>`;

    h += `<section><h3>Tabela completa</h3><div class="card"><div class="tabela-wrap"><table>
      <thead><tr>
        <th>Disciplina</th><th class="num">Peso</th><th class="num">Questões</th><th class="num">Acertos</th>
        <th class="num">Taxa</th><th class="num">Recente</th><th class="num">Proj.</th><th class="num">Em risco</th><th class="num">Edital</th>
      </tr></thead><tbody>
      ${BB.disciplinas
        .map(
          (d) => `<tr>
        <td class="nome"><i class="swatch" style="background:${cor(d.id)}"></i>${esc(d.curto)}${d.monitorada ? ' <span class="badge">prevista</span>' : ''}</td>
        <td class="num">${n1(d.pontos)} pts</td>
        <td class="num">${n0(d.q_total)}</td>
        <td class="num">${n0(d.q_acertos)}</td>
        <td class="num" style="color:${corStatus(d.taxa_efetiva)};font-weight:600">${pct(d.taxa_efetiva)}${d.amostra_fraca ? '*' : ''}</td>
        <td class="num">${d.taxa_recente != null ? pct(d.taxa_recente) : '—'}</td>
        <td class="num">${n1(d.pontos_projetados)}</td>
        <td class="num">${n1(d.pontos_em_risco)}</td>
        <td class="num">${d.edital.concluidos}/${d.edital.total}</td>
      </tr>`
        )
        .join('')}
      </tbody></table></div>
      <div class="nota-rodape">"Proj." é quantos pontos essa disciplina rende na projeção atual; "Em risco" é quanto ela está deixando na mesa.</div>
    </div></section>`;

    if (sem.length) {
      h += `<section><h3>Evolução semanal</h3><div class="grid g2">
        <div class="card"><h4>Taxa de acerto</h4><p class="card-sub">Todas as disciplinas somadas, semana a semana.</p>
          ${chartLinha(
            sem.map((s) => ({
              v: s.taxa,
              label: dataBr(s.semana).slice(0, 5),
              tip: `<b>Semana de ${dataBr(s.semana)}</b><br>${n0(s.questoes)} questões<br><b>${pct(s.taxa)}</b> de acerto`,
            })),
            { meta, largura: 560 }
          )}
        </div>
        <div class="card"><h4>Volume de questões</h4><p class="card-sub">Meta: ${n0(BB.config.metas.questoes_meta_semana)} por semana.</p>
          ${chartBarrasV(
            sem.map((s) => ({
              v: s.questoes,
              label: dataBr(s.semana).slice(0, 5),
              cor: s.questoes >= BB.config.metas.questoes_meta_semana ? 'var(--good)' : 'var(--accent)',
              tip: `<b>Semana de ${dataBr(s.semana)}</b><br>${n0(s.questoes)} questões<br>${n1(s.horas)}h de estudo`,
            })),
            { largura: 560, max: Math.max(BB.config.metas.questoes_meta_semana, ...sem.map((s) => s.questoes)) }
          )}
        </div>
      </div></section>`;

      const discsComSerie = Object.keys(BB.series.evolucao);
      if (discsComSerie.length) {
        h += `<section><h3>Trajetória por disciplina <span class="sub">taxa acumulada — cada mini-gráfico tem a mesma escala 0–100%</span></h3>
          <div class="grid g4">${discsComSerie
            .map((id) => {
              const serie = BB.series.evolucao[id];
              const ultimo = serie[serie.length - 1];
              return `<div class="card" style="padding:14px 16px">
                <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px">
                  <strong style="font-size:13.5px"><i class="swatch" style="background:${cor(id)}"></i>${esc(DISC[id] ? DISC[id].curto : id)}</strong>
                  <span style="font-weight:640;font-size:15px;color:${corStatus(ultimo.taxa_acumulada)}">${pct(ultimo.taxa_acumulada)}</span>
                </div>
                ${sparkline(serie.map((p) => p.taxa_acumulada), { largura: 200, altura: 44, meta })}
                <div style="font-size:11.5px;color:var(--text-muted)">${n0(serie.reduce((s, p) => s + p.questoes, 0))} questões · ${plural(serie.length, 'semana', 'semanas')}</div>
              </div>`;
            })
            .join('')}</div></section>`;
      }
    } else {
      h += `<section>${vazio('Sem histórico ainda', 'Registre lotes de questões em dados/questoes.json ou importe uma prova para as séries temporais aparecerem.')}</section>`;
    }

    return h;
  }

  function pgPrioridades() {
    const p = BB.prioridades;
    const meta = BB.config.metas.aproveitamento_alvo_questoes;

    let h = `<div class="page-head">
      <h2>Prioridades</h2>
      <p>A pergunta que esta tela responde: se eu tenho uma hora, onde ela vale mais pontos? A resposta cruza o peso de cada disciplina na prova com o quanto você ainda erra nela — não adianta investir onde você já vai bem, nem ignorar uma matéria pequena onde você vai mal.</p>
    </div>`;

    h += `<section><h3>Ranking de retorno por hora estudada</h3><div class="card"><div class="tabela-wrap"><table>
      <thead><tr><th>#</th><th>Disciplina</th><th class="num">Peso na prova</th><th class="num">Medido</th><th class="num">Projetado</th><th class="num">Pontos em risco</th><th class="num">Recuperável até a meta</th><th>Situação</th></tr></thead>
      <tbody>${p
        .map((x, i) => {
          const sit = x.zerada_medida
            ? '<span class="badge crit"><i class="dot"></i>zerada — elimina</span>'
            : x.risco_eliminatorio
              ? '<span class="badge crit"><i class="dot"></i>risco eliminatório</span>'
              : x.taxa * 100 < meta
                ? '<span class="badge warn"><i class="dot"></i>abaixo da meta</span>'
                : '<span class="badge ok"><i class="dot"></i>na meta</span>';
          return `<tr>
            <td class="num" style="color:var(--text-muted)">${i + 1}</td>
            <td class="nome"><i class="swatch" style="background:${cor(x.id)}"></i>${esc(x.nome)}</td>
            <td class="num">${n1(x.pontos)} pts <span style="color:var(--text-muted)">(${n1(x.repr)}%)</span></td>
            <td class="num" style="color:${x.q_total ? corStatus(x.taxa_observada) : 'var(--text-muted)'};font-weight:600">
              ${x.q_total ? pct(x.taxa_observada) : '—'}
              <span style="color:var(--text-muted);font-weight:400"> ${x.q_total ? `${n0(x.q_acertos)}/${n0(x.q_total)}` : 'sem dado'}</span>
            </td>
            <td class="num" style="color:${corStatus(x.taxa)}">${pct(x.taxa)}${x.amostra_fraca ? ' <span style="color:var(--text-muted)">*</span>' : ''}</td>
            <td class="num" style="font-weight:640">${n1(x.pontos_em_risco)}</td>
            <td class="num">${n1(x.pontos_recuperaveis)}</td>
            <td>${sit}</td>
          </tr>`;
        })
        .join('')}</tbody></table></div>
      <div class="nota-rodape">
        <strong>Medido</strong> é a sua taxa de acerto crua nas questões registradas. <strong>Projetado</strong> mistura esse medido com a estimativa do seu diagnóstico, com peso proporcional ao tamanho da amostra — o seu palpite vale ${n0(BB.config.questoes.peso_prior_diagnostico)} questões, e vai perdendo espaço conforme o dado real chega. Por isso os dois números divergem enquanto a amostra é pequena (*), e convergem depois.<br>
        Uma disciplina <strong>zerada</strong> nunca é suavizada pela mistura: zero elimina, independentemente da nota total, e aparece como tal.<br>
        "Recuperável até a meta" é quanto entra na nota se a disciplina subir até ${meta}% de acerto.
      </div>
    </div></section>`;

    const totalRec = p.reduce((s, x) => s + x.pontos_recuperaveis, 0);
    h += `<section><div class="grid g3">
      ${tile('Pontos em risco', n1(p.reduce((s, x) => s + x.pontos_em_risco, 0)), 'pts', 'o que você perderia hoje')}
      ${tile('Recuperável até a meta', n1(totalRec), 'pts', `levaria a nota a ${n1(BB.resumo.nota_projetada + totalRec)}`, 'good')}
      ${tile('Disciplinas em risco eliminatório', n0(p.filter((x) => x.risco_eliminatorio).length), '', 'abaixo de 50% de acerto', p.some((x) => x.risco_eliminatorio) ? 'bad' : 'good')}
    </div></section>`;

    h += `<section><h3>Mapa peso × desempenho</h3><div class="card">
      <p class="card-sub">Quanto mais à direita, maior o peso na prova. Quanto mais embaixo, pior o desempenho. O canto inferior direito é onde a preparação está sangrando pontos.</p>
      ${dispersao()}
    </div></section>`;

    return h;
  }

  function dispersao() {
    const largura = 720, altura = 380;
    const padE = 52, padB = 42, padT = 16, padD = 20;
    const areaW = largura - padE - padD;
    const areaH = altura - padB - padT;
    const maxPeso = Math.max(...BB.prioridades.map((p) => p.repr), 5) * 1.12;
    const px = (v) => padE + (v / maxPeso) * areaW;
    const py = (v) => padT + areaH - v * areaH;
    const meta = BB.config.metas.aproveitamento_alvo_questoes / 100;

    let s = `<svg class="chart" viewBox="0 0 ${largura} ${altura}" role="img">`;
    for (let g = 0; g <= 4; g++) {
      const y = py(g / 4);
      s += `<line class="grid-line" x1="${padE}" y1="${y}" x2="${largura - 6}" y2="${y}"/>`;
      s += `<text class="axis-label" x="${padE - 8}" y="${y + 3.5}" text-anchor="end">${g * 25}%</text>`;
    }
    for (let g = 0; g <= 4; g++) {
      const x = px((maxPeso * g) / 4);
      s += `<text class="axis-label" x="${x}" y="${altura - 22}" text-anchor="middle">${n1((maxPeso * g) / 4)}%</text>`;
    }
    // faixas de referência
    s += `<line x1="${padE}" y1="${py(meta)}" x2="${largura - 6}" y2="${py(meta)}" stroke="var(--good)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    s += `<text class="axis-label" x="${largura - 8}" y="${py(meta) - 5}" text-anchor="end" fill="var(--success-text)">meta ${Math.round(meta * 100)}%</text>`;
    s += `<line x1="${padE}" y1="${py(0.5)}" x2="${largura - 6}" y2="${py(0.5)}" stroke="var(--critical)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    s += `<text class="axis-label" x="${largura - 8}" y="${py(0.5) + 13}" text-anchor="end" fill="var(--critical)">corte 50%</text>`;

    BB.prioridades.forEach((p) => {
      const x = px(p.repr), y = py(p.taxa);
      const r = 6 + (p.pontos_em_risco / Math.max(...BB.prioridades.map((q) => q.pontos_em_risco), 1)) * 9;
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor(p.id)}" stroke="var(--surface-1)" stroke-width="2" data-tip="<b>${esc(p.nome)}</b><br><span class='l'>Peso:</span> ${n1(p.repr)}% da prova<br><span class='l'>Taxa:</span> ${pct(p.taxa)}<br><span class='l'>Em risco:</span> <b>${n1(p.pontos_em_risco)} pts</b>"/>`;
      s += `<text class="mark-label" x="${x}" y="${y - r - 6}" text-anchor="middle">${esc(p.curto)}</text>`;
    });

    s += `<line class="axis-line" x1="${padE}" y1="${padT + areaH}" x2="${largura - 6}" y2="${padT + areaH}"/>`;
    s += `<line class="axis-line" x1="${padE}" y1="${padT}" x2="${padE}" y2="${padT + areaH}"/>`;
    s += `<text class="axis-label" x="${padE + areaW / 2}" y="${altura - 5}" text-anchor="middle">peso da disciplina na prova →</text>`;
    s += `<text class="axis-label" transform="rotate(-90 14 ${padT + areaH / 2})" x="14" y="${padT + areaH / 2}" text-anchor="middle">taxa de acerto →</text>`;
    return s + '</svg>';
  }

  function pgCronograma() {
    const cr = BB.cronograma;
    const ex = BB.execucao;

    let h = `<div class="page-head">
      <h2>Cronograma estratégico</h2>
      <p>A distribuição das horas não é chute: cada disciplina recebe tempo proporcional ao seu peso na prova, corrigido pela sua dificuldade pessoal. Matéria que vale muito e que você erra muito sobe; matéria que vale pouco e você domina cai — com piso de ${n1(BB.config.ciclo.piso_horas_semana_por_disciplina)}h por semana para nenhuma ficar esquecida.</p>
    </div>`;

    h += `<section><div class="grid g4">
      ${tile('Carga semanal', n1(cr.horas_semana), 'h', `${n1(cr.horas_dia_media)}h por dia em média`)}
      ${tile('Executado nesta semana', n1(ex.executado), 'h', `${ex.pct}% do planejado`, ex.pct >= 90 ? 'good' : ex.pct < 70 ? 'bad' : '')}
      ${tile('Tempo em revisão', n1(cr.horas_revisao_semana), 'h', `${BB.config.ciclo.pct_tempo_revisao}% do total, o resto em questões`)}
      ${tile('Redações', n0(cr.redacoes_semana), '/semana', 'eliminatória — treine mesmo indo bem')}
    </div></section>`;

    h += `<section><h3>Alocação por disciplina</h3><div class="card">
      ${chartBarrasH(
        cr.alocacao.map((a) => ({
          label: a.curto,
          v: a.horas_semana,
          cor: cor(a.id),
          rotuloValor: `${n1(a.horas_semana)}h`,
          tip: `<b>${esc(a.nome)}</b><br><span class="l">Peso na prova:</span> ${n1(a.repr)}%<br><span class="l">Dificuldade estimada:</span> ${n1(a.dificuldade)}/10<br><span class="l">Fator aplicado:</span> ×${n1(a.fator)}${a.bonus !== 1 ? ` · bônus ×${n1(a.bonus)}` : ''}<br><span class="l">Resultado:</span> <b>${n1(a.horas_semana)}h/semana</b> (${n1(a.pct_tempo)}% do tempo)`,
        })),
        { sufixo: 'h', fmt: n1 }
      )}
      <div class="nota-rodape">Fórmula: peso na prova × (${n1(BB.config.ciclo.fator_dificuldade_min)} + ${n1(BB.config.ciclo.fator_dificuldade_max - BB.config.ciclo.fator_dificuldade_min)} × dificuldade/10), normalizado para ${n1(BB.config.metas.horas_estudo_semana)}h. A dificuldade vem das suas taxas de acerto reais assim que houver amostra; antes disso, do diagnóstico em <code class="inline">dados/diagnostico.json</code>.</div>
    </div></section>`;

    h += `<section><h3>Grade semanal sugerida</h3><div class="grade">
      ${cr.grade
        .map(
          (d) => `<div class="dia">
        <h5><span>${esc(d.dia)}</span><span>${n1(d.horas)}h</span></h5>
        ${d.blocos
          .map(
            (b) =>
              `<div class="bloco" style="border-left-color:${cor(b.id)}"><span>${esc(b.curto)}</span><b>${n1(b.horas)}h</b></div>`
          )
          .join('')}
        ${d.dia === 'Sábado' && cr.redacoes_semana ? `<div class="bloco" style="border-left-color:var(--text-muted)"><span>Redação</span><b>1×</b></div>` : ''}
      </div>`
        )
        .join('')}
    </div>
    <div class="nota-rodape">Disciplinas de estudo diário: ${cr.diarias.map((id) => esc(DISC[id] ? DISC[id].curto : id)).join(', ')} — juntas concentram a maior fatia da prova e o conteúdo mais extenso. A grade é uma sugestão de distribuição, não uma camisa de força: o que importa é bater as horas da semana.</div>
    </section>`;

    h += `<section><h3>Planejado × executado <span class="sub">semana de ${dataBr(ex.semana_inicio)}</span></h3><div class="card">
      ${
        ex.executado > 0
          ? chartDuplo(
              ex.linhas.map((l) => ({ label: l.curto, a: l.planejado, b: l.executado, pct: l.pct, cor: cor(l.id) }))
            ) +
            `<div class="legenda"><span><i class="swatch" style="background:var(--axis)"></i>Planejado (barra de cima, cinza)</span><span>Executado (barra de baixo, na cor da disciplina)</span></div>`
          : vazio('Nenhuma sessão registrada nesta semana', 'Anote suas horas em dados/sessoes.json para o comparativo funcionar.')
      }
    </div></section>`;

    return h;
  }

  function pgEdital() {
    const eb = BB.edital_bruto.disciplinas;
    const r = BB.resumo.edital;

    let h = `<div class="page-head">
      <h2>Edital</h2>
      <p>Rastreamento tópico a tópico. Fechar o edital é o pré-requisito; o que separa quem passa de quem chega perto é o que vem depois — a rotina de revisão sobre o que já foi fechado.</p>
    </div>`;

    h += `<section><div class="grid g4">
      ${tile('Progresso geral', n0(r.pct), '%', `${n0(r.concluidos)} de ${n0(r.total)} tópicos`)}
      ${tile('Em estudo', n0(r.estudando), '', 'tópicos abertos agora')}
      ${tile('Não iniciados', n0(r.total - r.concluidos - r.estudando), '', 'ainda intocados')}
      ${tile(
        'Ritmo necessário',
        BB.resumo.dias_para_prova > 0 ? n1((r.total - r.concluidos) / Math.max(1, BB.resumo.dias_para_prova / 7)) : '—',
        'tóp./sem',
        BB.resumo.dias_para_prova > 0 ? `para fechar em ${n0(BB.resumo.dias_para_prova)} dias` : 'defina a data da prova'
      )}
    </div></section>`;

    h += `<section><h3>Progresso por disciplina</h3><div class="card">
      ${chartBarrasH(
        BB.disciplinas
          .filter((d) => d.edital.total > 0)
          .map((d) => ({
            label: d.curto,
            v: d.edital.pct,
            cor: cor(d.id),
            rotuloValor: `${d.edital.concluidos}/${d.edital.total}`,
            tip: `<b>${esc(d.nome)}</b><br><span class="l">Concluídos:</span> ${d.edital.concluidos}<br><span class="l">Em estudo:</span> ${d.edital.estudando}<br><span class="l">Não iniciados:</span> ${d.edital.nao_iniciados}`,
          })),
        { max: 100, sufixo: '%', fmt: n0 }
      )}
    </div></section>`;

    h += `<section><h3>Conteúdo programático</h3>`;
    for (const d of BB.disciplinas) {
      const bloco = eb[d.id];
      if (!bloco || !bloco.topicos || !bloco.topicos.length) continue;
      h += `<details class="disc">
        <summary><i class="swatch" style="background:${cor(d.id)}"></i>${esc(d.nome)}
          ${d.monitorada ? '<span class="badge">prevista para 2026</span>' : `<span class="badge">${n1(d.pontos)} pts</span>`}
          <span class="pct">${d.edital.concluidos}/${d.edital.total} · ${d.edital.pct}%</span>
        </summary>
        <div class="corpo">
          ${bloco.topicos
            .map((t) => {
              const st = t.status || 'nao_iniciado';
              const marca = st === 'concluido' ? '✓' : st === 'estudando' ? '◐' : '○';
              return `<div class="topico-linha">
                <span class="st ${st}" title="${st}">${marca}</span>
                <span class="nm">${esc(t.nome)}${t.obs ? ` <span style="color:var(--text-muted);font-size:12px">— ${esc(t.obs)}</span>` : ''}</span>
                <span class="inc ${esc(t.incidencia || '')}">${esc(t.incidencia || '')}</span>
                <span style="color:var(--text-muted);font-size:11.5px;min-width:74px;text-align:right">${t.concluido_em ? dataBr(t.concluido_em) : ''}${(t.revisoes || []).length ? ` · ${t.revisoes.length}R` : ''}</span>
              </div>`;
            })
            .join('')}
        </div>
      </details>`;
    }
    h += `<div class="nota-rodape">Marque o progresso em <code class="inline">dados/edital.json</code>: mude <code class="inline">status</code> para <code class="inline">"concluido"</code> e preencha <code class="inline">concluido_em</code>. A fila de revisões se monta sozinha a partir daí. A coluna à direita mostra a incidência estimada do tópico em prova.</div>
    </section>`;

    return h;
  }

  function pgRevisoes() {
    const rv = BB.revisoes;

    let h = `<div class="page-head">
      <h2>Revisões</h2>
      <p>Conteúdo estudado e não revisado evapora: cerca de dois terços some em 24 horas e quase 80% em um mês. A fila abaixo é gerada a partir das datas de conclusão no edital, nos intervalos D+${BB.config.revisao.intervalos_dias.join(', D+')}.</p>
    </div>`;

    if (!rv.total_rastreados) {
      return h + `<section>${vazio('Nenhum tópico concluído ainda', 'Assim que você marcar tópicos como concluídos no edital, a fila de revisão aparece aqui automaticamente.')}</section>`;
    }

    h += `<section><div class="grid g4">
      ${tile('Atrasadas', n0(rv.atrasadas.length), '', rv.atrasadas.length ? `mais antiga há ${n0(rv.atrasadas[0].atraso_dias)} dias` : 'em dia', rv.atrasadas.length ? 'bad' : 'good')}
      ${tile('Para hoje', n0(rv.hoje.length), '', 'vencem hoje')}
      ${tile('Próximos 7 dias', n0(rv.proximos7.length), '', 'planeje o espaço na agenda')}
      ${tile('Retenção média', n0(rv.retencao_media), '%', `${n0(rv.criticas.length)} tópicos em estado crítico`, rv.retencao_media >= 60 ? 'good' : 'bad')}
    </div></section>`;

    const grupos = [
      ['Atrasadas', rv.atrasadas, 'critico'],
      ['Hoje', rv.hoje, 'atencao'],
      ['Próximos 7 dias', rv.proximos7, 'info'],
    ];

    for (const [titulo, itens] of grupos) {
      if (!itens.length) continue;
      h += `<section><h3>${titulo} <span class="sub">${itens.length}</span></h3><div class="card"><div class="tabela-wrap"><table>
        <thead><tr><th>Tópico</th><th>Disciplina</th><th class="num">Concluído</th><th class="num">Revisões</th><th class="num">Prevista</th><th class="num">Retenção</th></tr></thead>
        <tbody>${itens
          .map(
            (i) => `<tr>
          <td class="nome">${esc(i.nome)}</td>
          <td><i class="swatch" style="background:${cor(i.disciplina)}"></i>${esc(i.disciplina_nome)}</td>
          <td class="num">${dataBr(i.concluido_em)}</td>
          <td class="num">${n0(i.revisoes_feitas)}</td>
          <td class="num">${dataBr(i.proxima)}${i.atraso_dias > 0 ? ` <span style="color:var(--critical)">+${n0(i.atraso_dias)}d</span>` : ''}</td>
          <td class="num"><div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">
            <div class="mini-bar"><i style="width:${i.retencao}%;background:${i.retencao < BB.config.revisao.limiar_retencao_critica ? 'var(--critical)' : i.retencao < 70 ? 'var(--warning)' : 'var(--good)'}"></i></div>
            <span style="min-width:32px">${i.retencao}%</span></div></td>
        </tr>`
          )
          .join('')}</tbody></table></div></div></section>`;
    }

    h += `<section><h3>Todos os tópicos rastreados</h3><div class="card"><div class="tabela-wrap"><table>
      <thead><tr><th>Tópico</th><th>Disciplina</th><th class="num">Revisões feitas</th><th class="num">Última</th><th class="num">Próxima</th><th class="num">Retenção</th></tr></thead>
      <tbody>${rv.itens
        .map(
          (i) => `<tr>
        <td>${esc(i.nome)}</td>
        <td><i class="swatch" style="background:${cor(i.disciplina)}"></i>${esc(i.disciplina_nome)}</td>
        <td class="num">${n0(i.revisoes_feitas)}</td>
        <td class="num">${dataBr(i.ultima_revisao)}</td>
        <td class="num">${dataBr(i.proxima)}</td>
        <td class="num" style="color:${i.critica ? 'var(--critical)' : 'var(--text-primary)'}">${i.retencao}%</td>
      </tr>`
        )
        .join('')}</tbody></table></div>
      <div class="nota-rodape">Retenção estimada = e^(−dias desde a última revisão / estabilidade), com a estabilidade crescendo a cada revisão feita. É uma heurística de ordenação da fila, não uma medida — serve para dizer o que revisar primeiro. Registre revisões acrescentando a data ao array <code class="inline">revisoes</code> do tópico em <code class="inline">dados/edital.json</code>.</div>
    </div></section>`;

    return h;
  }

  function pgProvas() {
    const ps = BB.provas;

    let h = `<div class="page-head">
      <h2>Provas e simulados</h2>
      <p>Cada prova resolvida vira nota simulada, mapa de acertos questão a questão e lista dos tópicos que derrubaram você. É o dado mais valioso do sistema: prova inteira mede resistência e gestão de tempo, coisa que lote de questão avulsa não mede.</p>
    </div>`;

    if (!ps.length) {
      return h + `<section>${vazio('Nenhuma prova importada', 'Coloque um arquivo em dados/provas/ seguindo o modelo em dados/provas/_MODELO.json e rode o build.')}</section>`;
    }

    h += `<section><h3>Histórico</h3><div class="card"><div class="tabela-wrap"><table>
      <thead><tr><th>Prova</th><th class="num">Data</th><th class="num">Questões</th><th class="num">Acertos</th><th class="num">Taxa</th><th class="num">Nota</th><th>Situação</th></tr></thead>
      <tbody>${ps
        .slice()
        .reverse()
        .map((p) => {
          const passou = Object.values(p.checagem).every((c) => c.ok);
          return `<tr>
        <td class="nome">${esc(p.nome)}${p.tipo === 'prova_oficial' ? ' <span class="badge">oficial</span>' : ''}</td>
        <td class="num">${dataBr(p.data_resolucao)}</td>
        <td class="num">${n0(p.total_questoes)}</td>
        <td class="num">${n0(p.acertos)}</td>
        <td class="num" style="color:${corStatus(p.taxa)};font-weight:600">${pct(p.taxa)}</td>
        <td class="num" style="font-weight:640">${n1(p.nota_normalizada)}</td>
        <td>${passou ? '<span class="badge ok"><i class="dot"></i>passaria nos cortes</span>' : '<span class="badge crit"><i class="dot"></i>reprovaria em algum corte</span>'}</td>
      </tr>`;
        })
        .join('')}</tbody></table></div></div></section>`;

    if (ps.length > 1) {
      h += `<section><h3>Evolução da nota</h3><div class="card">
        ${chartLinha(
          ps.map((p) => ({
            v: p.nota_normalizada / 100,
            label: dataBr(p.data_resolucao).slice(0, 5),
            tip: `<b>${esc(p.nome)}</b><br>${dataBr(p.data_resolucao)}<br><b>${n1(p.nota_normalizada)}</b> pontos · ${pct(p.taxa)}`,
          })),
          { fmt: (v) => n0(v * 100), meta: BB.config.metas.nota_alvo / 100 }
        )}
      </div></section>`;
    }

    for (const p of ps.slice().reverse()) {
      const passou = Object.values(p.checagem).every((c) => c.ok);
      h += `<section><h3>${esc(p.nome)} <span class="sub">${dataBr(p.data_resolucao)}${p.banca ? ` · ${esc(p.banca)}` : ''}</span></h3>

      <div class="grid g4" style="margin-bottom:16px">
        ${tile('Nota', n1(p.nota_normalizada), `/ ${n0(BB.config.prova.total_pontos)}`, `${n1(p.pontos_obtidos)} de ${n1(p.pontos_possiveis)} pontos brutos`, passou ? 'good' : 'bad')}
        ${tile('Acertos', n0(p.acertos), `/ ${n0(p.total_questoes)}`, `${pct(p.taxa)} de aproveitamento`)}
        ${tile('Em branco', n0(p.brancos), '', p.anuladas ? `${n0(p.anuladas)} anuladas` : 'nenhuma anulada')}
        ${tile('Tempo', p.tempo_minutos ? n1(p.tempo_minutos / 60) : '—', p.tempo_minutos ? 'h' : '', p.tempo_minutos ? `${n1(p.tempo_minutos / p.total_questoes)} min por questão` : 'não cronometrado')}
      </div>

      <div class="grid g-2-1" style="margin-bottom:16px">
        <div class="card"><h4>Desempenho por disciplina</h4><p class="card-sub">Barras na cor da disciplina; a linha tracejada é o corte de 50%.</p>
          ${chartBarrasH(
            p.por_disciplina
              .slice()
              .sort((a, b) => a.taxa - b.taxa)
              .map((d) => ({
                label: d.curto,
                v: d.taxa * 100,
                cor: cor(d.id),
                rotuloValor: `${d.acertos}/${d.total}`,
                tip: `<b>${esc(d.nome)}</b><br><span class="l">Acertos:</span> ${d.acertos} de ${d.total} (${pct(d.taxa)})<br><span class="l">Pontos:</span> ${n1(d.pontos_obtidos)} de ${n1(d.pontos_possiveis)}<br><span class="l">Erradas:</span> ${d.erradas.length ? d.erradas.join(', ') : '—'}`,
              })),
            { max: 100, sufixo: '%', fmt: n0, largura: 520, linhaMeta: 50, rotuloMeta: 'corte' }
          )}
        </div>
        <div class="card"><h4>Checagem eliminatória</h4><p class="card-sub">Se esta prova fosse a de verdade.</p>
          <table><tbody>
            ${[
              ['Total ≥ 50%', p.checagem.total],
              ['Básicos ≥ 50%', p.checagem.basicos],
              ['Específicos ≥ 50%', p.checagem.especificos],
              ['Sem disciplina zerada', p.checagem.zero_disciplina],
            ]
              .map(
                ([rot, c]) =>
                  `<tr><td>${rot}</td><td class="num">${c.exigido != null ? `${n1(c.atual)}/${n1(c.exigido)}` : n0(c.atual)}</td><td class="num">${badgeCheck(c)}</td></tr>`
              )
              .join('')}
          </tbody></table>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px"><h4>Mapa de respostas</h4>
        <p class="card-sub">Cada quadrado é uma questão, na ordem da prova. Passe o mouse para ver disciplina, gabarito e o que você marcou.</p>
        <div class="mapa">${p.questoes
          .map((q) => {
            const cls = q.anulada ? 'anulada' : q.branco ? 'branco' : q.acertou ? 'acerto' : 'erro';
            const d = DISC[q.disciplina];
            return `<i class="${cls}" data-tip="<b>Questão ${q.n}</b> · ${esc(d ? d.curto : q.disciplina)}<br><span class='l'>Gabarito:</span> ${esc(q.gabarito || '—')}<br><span class='l'>Você marcou:</span> ${esc(q.resposta || 'em branco')}<br><b>${q.anulada ? 'anulada' : q.acertou ? 'acertou' : 'errou'}</b>${q.topico ? `<br><span class='l'>Tópico:</span> ${esc(q.topico)}` : ''}">${q.n}</i>`;
          })
          .join('')}</div>
        <div class="legenda-mapa">
          <span><i style="background:var(--good)"></i>acerto</span>
          <span><i style="background:var(--critical)"></i>erro</span>
          <span><i style="background:var(--surface-2);border:1px solid var(--border-strong)"></i>em branco</span>
          <span><i style="background:var(--axis)"></i>anulada</span>
        </div>
      </div>`;

      if (p.topicos.length) {
        h += `<div class="card"><h4>Tópicos que mais derrubaram</h4>
          <p class="card-sub">Ordenado por número de erros. É desta lista que sai o plano de correção — não do "estudar mais".</p>
          <div class="tabela-wrap"><table>
          <thead><tr><th>Tópico</th><th>Disciplina</th><th class="num">Questões</th><th class="num">Acertos</th><th class="num">Taxa</th><th>Questões erradas</th></tr></thead>
          <tbody>${p.topicos
            .map(
              (t) => `<tr>
            <td class="nome">${esc(nomeTopico(t.disciplina, t.topico))}</td>
            <td><i class="swatch" style="background:${cor(t.disciplina)}"></i>${esc(DISC[t.disciplina] ? DISC[t.disciplina].curto : t.disciplina)}</td>
            <td class="num">${t.total}</td><td class="num">${t.acertos}</td>
            <td class="num" style="color:${corStatus(t.taxa)};font-weight:600">${pct(t.taxa)}</td>
            <td style="color:var(--text-muted)">${t.questoes.join(', ') || '—'}</td>
          </tr>`
            )
            .join('')}</tbody></table></div></div>`;
      }

      if (p.obs) h += `<div class="nota-rodape">${esc(p.obs)}</div>`;
      h += `</section><hr class="sep">`;
    }

    return h;
  }

  function nomeTopico(disc, id) {
    const bloco = BB.edital_bruto.disciplinas[disc];
    if (!bloco) return id;
    const t = (bloco.topicos || []).find((x) => x.id === id);
    return t ? t.nome : id;
  }

  function pgRedacao() {
    const rs = BB.redacoes;
    const min = BB.config.cortes_eliminatorios.redacao_nota_minima;

    let h = `<div class="page-head">
      <h2>Redação</h2>
      <p>Eliminatória e <strong>não</strong> classificatória: tirar 100 ou 71 dá exatamente a mesma classificação, e tirar 69 acaba com o concurso independentemente da nota da objetiva. A estratégia correta é cruzar ${n0(min)} com folga e não gastar um minuto a mais tentando brilhar.</p>
    </div>`;

    h += `<section><div class="grid g4">
      ${tile('Redações feitas', n0(BB.resumo.total_redacoes), '', `meta: ${n0(BB.config.metas.redacoes_meta_mes)} por mês`)}
      ${tile('Média', BB.resumo.media_redacao == null ? '—' : n1(BB.resumo.media_redacao), '/100', `corte em ${n0(min)}`, BB.resumo.media_redacao >= min ? 'good' : BB.resumo.media_redacao != null ? 'bad' : '')}
      ${tile('Última nota', rs.length ? n1(rs[0].nota) : '—', '/100', rs.length ? dataBr(rs[0].data) : 'nenhuma ainda', rs.length ? (rs[0].nota >= min ? 'good' : 'bad') : '')}
      ${tile('Margem sobre o corte', rs.length ? n1(rs[0].nota - min) : '—', 'pts', 'quanto maior, menor o risco', rs.length && rs[0].nota - min >= 10 ? 'good' : 'bad')}
    </div></section>`;

    if (!rs.length) {
      return h + `<section>${vazio('Nenhuma redação registrada', 'Registre os treinos em dados/redacoes.json. Sem esse dado, o risco eliminatório mais barato de eliminar fica invisível.')}</section>`;
    }

    h += `<section><h3>Evolução</h3><div class="card">
      ${chartLinha(
        rs
          .slice()
          .reverse()
          .map((x) => ({
            v: Number(x.nota) / 100,
            label: dataBr(x.data).slice(0, 5),
            tip: `<b>${dataBr(x.data)}</b><br>${esc(x.tema || '')}<br><b>${n1(x.nota)}</b>/100`,
          })),
        { fmt: (v) => n0(v * 100), meta: min / 100 }
      )}
      <div class="nota-rodape">A linha tracejada é o corte eliminatório de ${n0(min)} pontos.</div>
    </div></section>`;

    h += `<section><h3>Histórico</h3><div class="card"><div class="tabela-wrap"><table>
      <thead><tr><th class="num">Data</th><th>Tema</th><th class="num">Nota</th><th class="num">Tempo</th><th>Pontos fracos</th></tr></thead>
      <tbody>${rs
        .map(
          (x) => `<tr>
        <td class="num">${dataBr(x.data)}</td>
        <td class="nome">${esc(x.tema || '—')}</td>
        <td class="num" style="color:${x.nota >= min ? 'var(--success-text)' : 'var(--critical)'};font-weight:640">${n1(x.nota)}</td>
        <td class="num">${x.tempo_min ? n0(x.tempo_min) + ' min' : '—'}</td>
        <td style="color:var(--text-secondary)">${esc((x.pontos_fracos || []).join(', ') || '—')}</td>
      </tr>`
        )
        .join('')}</tbody></table></div></div></section>`;

    return h;
  }

  function pgAnki() {
    const a = BB.anki;

    let h = `<div class="page-head">
      <h2>Anki</h2>
      <p>Flashcard é a forma mais barata de revisão: cobre pontos do edital que ainda não viraram questão de prova, coisa que resolver questão antiga por definição não alcança.</p>
    </div>`;

    if (!a.ativo) {
      return (
        h +
        `<section>${vazio('Anki ainda não conectado', 'Instale o add-on AnkiConnect (código 2055492159), deixe o Anki aberto e rode "node scripts/anki-sync.mjs". As estatísticas diárias entram sozinhas.')}</section>
        <section><div class="card"><h4>Como conectar</h4>
          <p class="card-sub">Passo a passo, uma vez só.</p>
          <ol style="font-size:13.5px;color:var(--text-secondary);padding-left:20px;line-height:1.75">
            <li>No Anki: <strong>Ferramentas → Complementos → Obter complementos</strong> e cole o código <code class="inline">2055492159</code>.</li>
            <li>Reinicie o Anki. O AnkiConnect passa a escutar em <code class="inline">http://127.0.0.1:8765</code>.</li>
            <li>Com o Anki aberto, rode <code class="inline">node scripts/anki-sync.mjs</code> na pasta do projeto.</li>
            <li>Opcional: mapeie seus decks para disciplinas em <code class="inline">dados/anki.json</code> (campo <code class="inline">mapa_decks_disciplinas</code>) para o desempenho por matéria entrar no cálculo.</li>
            <li>Rode <code class="inline">atualizar.cmd</code> — ele faz o sync e o build de uma vez.</li>
          </ol>
          <div class="nota-rodape">O sync lê o histórico de revisões direto da sua coleção. Nada sai da sua máquina.</div>
        </div></section>`
      );
    }

    const r = a.resumo;
    h += `<section><div class="grid g4">
      ${tile('Cards em 30 dias', n0(r.revisoes_30d), '', `média de ${n0(r.media_dia_30d)}/dia · meta ${n0(BB.config.metas.anki_meta_dia)}`, r.media_dia_30d >= BB.config.metas.anki_meta_dia ? 'good' : '')}
      ${tile('Taxa de acerto', r.taxa_30d == null ? '—' : pct(r.taxa_30d), '', 'últimos 30 dias', r.taxa_30d >= 0.85 ? 'good' : '')}
      ${tile('Sequência', n0(r.streak), 'dias', 'dias seguidos revisando', r.streak >= 7 ? 'good' : '')}
      ${tile('Fila pendente', n0(r.pendentes), 'cards', r.pendentes > 200 ? 'a fila está crescendo' : 'sob controle', r.pendentes > 200 ? 'bad' : 'good')}
    </div></section>`;

    const ult = a.dias.slice(-42);
    h += `<section><h3>Cards por dia <span class="sub">últimas 6 semanas</span></h3><div class="card">
      ${chartBarrasV(
        ult.map((d) => ({
          v: Number(d.revisoes) || 0,
          label: dataBr(d.data).slice(0, 5),
          cor: (Number(d.revisoes) || 0) >= BB.config.metas.anki_meta_dia ? 'var(--good)' : 'var(--accent)',
          tip: `<b>${dataBr(d.data)}</b><br>${n0(d.revisoes)} cards<br>${d.tempo_min ? n0(d.tempo_min) + ' min' : ''}`,
        })),
        { max: Math.max(BB.config.metas.anki_meta_dia, ...ult.map((d) => Number(d.revisoes) || 0)) }
      )}
      <div class="nota-rodape">Última sincronização: ${dataBr(r.ultima_sync)} · ${n0(r.dias_registrados)} dias no histórico.</div>
    </div></section>`;

    return h;
  }

  // -------------------------------------------------------------- router

  const PAGINAS = {
    geral: pgGeral,
    desempenho: pgDesempenho,
    prioridades: pgPrioridades,
    cronograma: pgCronograma,
    edital: pgEdital,
    revisoes: pgRevisoes,
    provas: pgProvas,
    redacao: pgRedacao,
    anki: pgAnki,
  };

  let atual = 'geral';
  const renderizadas = new Set();

  function mostrar(pg, forcar) {
    atual = pg;
    $$('.nav-item').forEach((b) => {
      if (b.dataset.pg === pg) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $$('.page').forEach((p) => p.classList.toggle('on', p.id === 'pg-' + pg));
    if (forcar || !renderizadas.has(pg)) {
      const aviso = modoExemplo
        ? `<div class="alerta atencao" style="margin-bottom:18px">
             <span class="icone">▲</span>
             <div><div class="titulo">Dados de exemplo</div>
             <div class="detalhe">Tudo nesta tela é sintético, gerado só para demonstrar o painel cheio. Nenhum destes números é um resultado real.</div>
             <div class="acao">Clique em "Ver meus dados reais" na barra lateral para voltar.</div></div>
           </div>`
        : '';
      $('#pg-' + pg).innerHTML = aviso + PAGINAS[pg]();
      renderizadas.add(pg);
    }
    window.scrollTo({ top: 0 });
    location.hash = pg;
  }

  function redesenhar() {
    renderizadas.clear();
    mostrar(atual, true);
  }

  $$('.nav-item').forEach((b) => b.addEventListener('click', () => mostrar(b.dataset.pg)));

  // tema
  $('#tema').addEventListener('click', () => {
    const novo = escuro() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', novo);
    try { localStorage.setItem('bb-tema', novo); } catch (e) {}
    redesenhar();
  });
  try {
    const salvo = localStorage.getItem('bb-tema');
    if (salvo) document.documentElement.setAttribute('data-theme', salvo);
  } catch (e) {}
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!document.documentElement.getAttribute('data-theme')) redesenhar();
  });

  // alternador entre dados reais e dados de exemplo (só no arquivo único)
  const btnDemo = $('#demo');
  if (btnDemo && window.BB_EXEMPLO) {
    btnDemo.hidden = false;
    btnDemo.addEventListener('click', () => {
      modoExemplo = !modoExemplo;
      BB = modoExemplo ? window.BB_EXEMPLO : window.BB;
      DISC = Object.fromEntries(BB.disciplinas.map((d) => [d.id, d]));
      btnDemo.textContent = modoExemplo ? 'Ver meus dados reais' : 'Ver com dados de exemplo';
      atualizarCabecalho();
      redesenhar();
    });
  }

  function atualizarCabecalho() {
    const b = $('#badge-rev');
    if (b) {
      if (BB.revisoes.atrasadas.length) {
        b.textContent = BB.revisoes.atrasadas.length;
        b.hidden = false;
      } else {
        b.hidden = true;
      }
    }
    const ri = $('#rodape-info');
    if (ri)
      ri.innerHTML =
        (modoExemplo ? '<strong>Modo exemplo</strong><br>' : `Atualizado em ${dataBr(BB.gerado_em)}<br>`) +
        `Base: ${esc(BB.config.concurso.edital_referencia)}`;
  }

  $('#brand-sub').textContent =
    (BB.config.candidato.cargo === 'agente_comercial' ? 'Agente Comercial' : BB.config.candidato.cargo) +
    ' · ' +
    BB.config.concurso.orgao;

  atualizarCabecalho();

  const inicial = location.hash.replace('#', '');
  mostrar(PAGINAS[inicial] ? inicial : 'geral');
})();
