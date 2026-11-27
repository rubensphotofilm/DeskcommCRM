/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
/* Precifica Viva — versões dos orçamentos, menu de situação e tradução */
(function () {
  'use strict';
  const A = window.App;
  const C = A.C, S = A.S, h = A.h, $ = A.$, ICON = A.ICON, E = A.editor;

  const TEXTS = { title: 'título', intro: 'apresentação', objective: 'objetivo', scope: 'escopo', deliverables: 'entregáveis', notIncluded: 'não incluso', offerIntro: 'abertura da proposta', payNote: 'observação de pagamento', terms: 'condições gerais', nextSteps: 'próximos passos' };
  const same = (a, b) => JSON.stringify(a == null ? '' : a) === JSON.stringify(b == null ? '' : b);
  const byId = (arr) => { const m = {}; (arr || []).forEach((x) => { m[x.id] = x; }); return m; };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // ---------- o que mudou entre duas versões (a = antiga, b = nova) ----------
  A.diffSummary = function (a, b) {
    const out = [];
    if (!a || !b) return out;
    const ma = (v) => C.fmtMoney(C.n0(v), a.base || 'BRL');
    const mb = (v) => C.fmtMoney(C.n0(v), b.base || 'BRL');
    const per = (pk) => ((C.PERIODS[pk.period] || {}).months ? C.PERIODS[pk.period].short.pt : '');
    if ((a.clientName || '') !== (b.clientName || '')) out.push(`Cliente: ${a.clientName || '—'} → ${b.clientName || '—'}`);
    if ((a.base || 'BRL') !== (b.base || 'BRL')) out.push(`Moeda: ${C.CUR[a.base || 'BRL'].sym} → ${C.CUR[b.base || 'BRL'].sym}`);
    if (a.kind !== b.kind) out.push(b.kind === 'packages' ? 'Virou orçamento por pacotes' : 'Virou projeto avulso');
    if (b.kind === 'packages') {
      const A1 = byId(a.packages), B1 = byId(b.packages);
      (b.packages || []).forEach((pk) => {
        const o = A1[pk.id];
        const nm = pk.name || 'Pacote';
        if (!o) { out.push(`Novo pacote: ${nm} (${mb(C.packagePrice(pk))}${per(pk)})`); return; }
        if (C.packagePrice(o) !== C.packagePrice(pk)) out.push(`${nm}: ${ma(C.packagePrice(o))} → ${mb(C.packagePrice(pk))}${per(pk)}`);
        if ((o.name || '') !== (pk.name || '')) out.push(`Pacote “${o.name || '—'}” agora é “${nm}”`);
        const oi = C.planInfo(A.clone(o)), ni = C.planInfo(pk);
        const durT = (x) => (x.dur === 0 ? 'entrega única' : x.open ? 'sem prazo' : `${x.months} ${x.months === 1 ? 'mês' : 'meses'}`);
        const payT = { once: 'à vista', month: 'todo mês', quarter: 'a cada 3 meses', semester: 'a cada 6 meses', year: 'por ano', split: 'em parcelas', custom: 'parcelas personalizadas' };
        if (oi.dur !== ni.dur) out.push(`${nm}: duração ${durT(oi)} → ${durT(ni)}`);
        if (oi.pay !== ni.pay) out.push(`${nm}: pagamento ${payT[oi.pay]} → ${payT[ni.pay]}`);
        else if (oi.inst !== ni.inst) out.push(`${nm}: parcelas ${oi.inst}× → ${ni.inst}×`);
        else if (ni.pay === 'custom' && JSON.stringify(oi.parts) !== JSON.stringify(ni.parts)) out.push(`${nm}: parcelas alteradas`);
        if ((o.renew || 'auto') !== (pk.renew || 'auto')) out.push(`${nm}: ${(pk.renew || 'auto') === 'auto' ? 'agora renova sozinho' : 'agora termina no fim'}`);
        const io = byId(o.items), ib = byId(pk.items);
        const add = (pk.items || []).filter((x) => !io[x.id] && x.text).length;
        const rem = (o.items || []).filter((x) => !ib[x.id] && x.text).length;
        const chg = (pk.items || []).filter((x) => io[x.id] && (!same(io[x.id].qty, x.qty) || !same(io[x.id].text, x.text) || !same(io[x.id].freq, x.freq))).length;
        const bits = [add ? `+${plural(add, 'entrega', 'entregas')}` : '', rem ? `−${plural(rem, 'entrega', 'entregas')}` : '', chg ? plural(chg, 'entrega alterada', 'entregas alteradas') : ''].filter(Boolean);
        if (bits.length) out.push(`${nm}: ${bits.join(', ')}`);
      });
      (a.packages || []).forEach((pk) => { if (!B1[pk.id]) out.push(`Saiu o pacote ${pk.name || '—'}`); });
      const fa = (a.packages || []).find((x) => x.featured), fb = (b.packages || []).find((x) => x.featured);
      if ((fa && fa.id) !== (fb && fb.id) && fb) out.push(`Mais escolhido agora: ${fb.name || '—'}`);
    } else {
      const ta = C.projectTotals(a), tb = C.projectTotals(b);
      if (Math.abs(ta.total - tb.total) > 0.004) out.push(`Total: ${ma(ta.total)} → ${mb(tb.total)}`);
      const items = (p) => { const r = {}; (p.groups || []).forEach((g) => (g.items || []).forEach((x) => { r[x.id] = x; })); return r; };
      const ia = items(a), ib = items(b);
      const add = Object.values(ib).filter((x) => !ia[x.id] && x.name).length;
      const rem = Object.values(ia).filter((x) => !ib[x.id] && x.name).length;
      const chg = Object.values(ib).filter((x) => ia[x.id] && (!same(ia[x.id].qty, x.qty) || C.n0(ia[x.id].price) !== C.n0(x.price) || !same(ia[x.id].name, x.name))).length;
      const bits = [add ? `+${plural(add, 'item', 'itens')}` : '', rem ? `−${plural(rem, 'item', 'itens')}` : '', chg ? plural(chg, 'item alterado', 'itens alterados') : ''].filter(Boolean);
      if (bits.length) out.push(`Itens: ${bits.join(', ')}`);
      if (Math.abs(ta.discount - tb.discount) > 0.004) out.push(`Desconto: ${ma(ta.discount)} → ${mb(tb.discount)}`);
      if (Math.abs(ta.fees - tb.fees) > 0.004) out.push(`Adicionais: ${ma(ta.fees)} → ${mb(tb.fees)}`);
    }
    const ea = byId(a.extras), eb = byId(b.extras);
    (b.extras || []).forEach((x) => { if (!ea[x.id] && x.name) out.push(`Novo opcional: ${x.name}`); else if (ea[x.id] && C.n0(ea[x.id].price) !== C.n0(x.price)) out.push(`Opcional ${x.name}: ${ma(ea[x.id].price)} → ${mb(x.price)}`); });
    (a.extras || []).forEach((x) => { if (!eb[x.id] && x.name) out.push(`Saiu o opcional ${x.name}`); });
    if (C.n0(a.validDays) !== C.n0(b.validDays)) out.push(`Validade: ${C.n0(a.validDays)} → ${C.n0(b.validDays)} dias`);
    if (!same(a.payParts, b.payParts)) out.push('Condição de pagamento alterada');
    if (!same(a.payMethodIds, b.payMethodIds)) out.push('Formas de pagamento alteradas');
    if (!same(a.timeline, b.timeline)) out.push('Cronograma alterado');
    if ((a.lang || 'pt') !== (b.lang || 'pt')) out.push(`Idioma: ${(a.lang || 'pt').toUpperCase()} → ${(b.lang || 'pt').toUpperCase()}`);
    const tx = Object.keys(TEXTS).filter((k) => !same(a[k], b[k]));
    if (tx.length) out.push(`Textos: ${tx.map((k) => TEXTS[k]).join(', ')}`);
    if (!same(a.testimonialIds, b.testimonialIds)) out.push('Depoimentos alterados');
    if (!same(a.workIds, b.workIds)) out.push('Trabalhos alterados');
    if (!same(a.sections, b.sections) || !same(a.look, b.look) || !same(a.coverImage, b.coverImage) || !same(a.titles, b.titles)) out.push('Visual do PDF alterado');
    if (!same(a.currencies, b.currencies)) out.push('Moedas mostradas no PDF alteradas');
    return out;
  };

  // resumo da versão atual em relação à anterior (para a lista e o editor)
  A.versionInfo = function (p) {
    if (!p || p.isTemplate || !p.versions || !p.versions.length) return null;
    const vs = p.versions;
    const last = vs[vs.length - 1];
    if (!p.locked) return { n: p.ver, vs: last.n, editing: true, items: A.diffSummary(last.snap, A.snapOf(p)) };
    if (vs.length < 2) return null;
    return { n: last.n, vs: vs[vs.length - 2].n, editing: false, items: last.summary || A.diffSummary(vs[vs.length - 2].snap, last.snap) };
  };
  A.summaryLine = function (items, max) {
    if (!items || !items.length) return 'sem mudanças';
    max = max || 3;
    return items.slice(0, max).join(' · ') + (items.length > max ? ` · +${items.length - max}` : '');
  };

  // ---------- gravar / travar ----------
  A.recordVersion = function (p, path) {
    if (p.isTemplate) return;
    const vs = p.versions || (p.versions = []);
    const last = vs[vs.length - 1];
    if (p.locked && last && last.n === p.ver) { last.pdfPath = path || last.pdfPath; return; }
    const snap = A.snapOf(p);
    const summary = last ? A.diffSummary(last.snap, snap) : null;
    vs.push({ n: p.ver || 1, at: Date.now(), pdfPath: path || '', snap, summary });
    p.locked = true;
  };
  A.lockedToast = function () {
    const p = E.cur();
    A.toast(`A v${p.ver} já foi enviada e está travada. Para mudar, crie uma nova versão.`, '', { label: `Criar v${(p.ver || 1) + 1}`, run: () => A.startNewVersion(p) });
  };
  A.startNewVersion = function (p) {
    if (!p || !p.locked) return;
    const last = p.versions[p.versions.length - 1];
    p.locked = false;
    p.ver = (last ? last.n : p.ver || 1) + 1;
    p.rateSnap = null;
    p.updatedAt = Date.now();
    A.persist();
    E.rerenderForm();
    A.toast(`Agora você está editando a v${p.ver}. A v${p.ver - 1} continua guardada no histórico.`, 'ok');
  };
  const KEEP = ['id', 'number', 'versions', 'createdAt', 'status', 'statusAt', 'sentAt', 'chosenPackageId', 'lostReason', 'followUp', 'notes', 'statusLog', 'approvedVer'];
  function applySnap(p, snap) {
    const keep = {}; KEEP.forEach((k) => { keep[k] = p[k]; });
    Object.keys(p).forEach((k) => { delete p[k]; });
    Object.assign(p, A.clone(snap), keep);
    A.normProposal(p);
  }
  A.discardVersion = async function (p) {
    if (!p || p.locked || !p.versions.length) return;
    const last = p.versions[p.versions.length - 1];
    if (!(await A.confirm(`Descartar a v${p.ver}?`, `As mudanças feitas desde a v${last.n} serão perdidas e a proposta volta a ser a v${last.n}, travada. Dá para desfazer com Ctrl+Z.`, 'Descartar', true))) return;
    applySnap(p, last.snap);
    p.ver = last.n; p.locked = true;
    A.persist(); E.rerenderForm();
    A.undoToast(`De volta à v${last.n}.`);
  };
  async function restore(p, v) {
    const target = p.locked ? `uma nova versão (v${p.versions[p.versions.length - 1].n + 1})` : `a v${p.ver}, que está em edição`;
    if (!(await A.confirm(`Voltar ao conteúdo da v${v.n}?`, `O conteúdo da v${v.n} vira ${target}. Nenhuma versão enviada é apagada.`, 'Restaurar'))) return;
    const ver = p.locked ? p.versions[p.versions.length - 1].n + 1 : p.ver;
    applySnap(p, v.snap);
    p.ver = ver; p.locked = false; p.rateSnap = null; p.updatedAt = Date.now();
    A.persist();
    if (S.view === 'edit' && S.editId === p.id) E.rerenderForm(); else E.open(p.id, 0);
    A.toast(`Conteúdo da v${v.n} restaurado como v${ver}.`, 'ok');
  }

  // ---------- faixa no topo do editor ----------
  A.versionBanner = function (p) {
    if (p.isTemplate) return '';
    if (p.locked) {
      const last = p.versions[p.versions.length - 1] || {};
      return `<div class="vbanner locked"><span class="lockico">${ICON.lock || ''}</span><div><b>Versão ${p.ver} · ${last.pdfPath ? 'enviada' : 'guardada'} em ${h(C.fmtDate(new Date(last.at || Date.now())))} às ${new Date(last.at || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b><span>${last.pdfPath ? 'Travada para guardar exatamente o que o cliente recebeu.' : 'Travada porque foi aprovada ou ajustada para o contrato (sem PDF ainda).'} Para mudar algo, crie uma nova versão — esta continua no histórico.</span></div>
        <div class="vb-act">${p.versions.length > 1 ? '<button class="ff-btn is-small is-quiet" data-act="ver-hist">Histórico</button>' : ''}<button class="ff-btn is-small is-accent" data-act="ver-edit">${ICON.edit}Editar — criar v${p.ver + 1}</button></div></div>`;
    }
    if (p.versions.length) {
      const last = p.versions[p.versions.length - 1];
      return `<div class="vbanner"><span class="dot warn"></span><div><b>Versão ${p.ver} em edição · ainda não enviada</b><span data-calc="vsum"></span></div>
        <div class="vb-act"><button class="ff-btn is-small is-quiet" data-act="ver-hist">Histórico</button><button class="ff-btn is-small is-quiet" data-act="ver-discard">Descartar e voltar à v${last.n}</button></div></div>`;
    }
    return '';
  };
  A.vsumHtml = function (p) {
    const info = A.versionInfo(p);
    if (!info || !info.editing) return '';
    return info.items.length ? `Mudou desde a v${info.vs}: ${h(A.summaryLine(info.items, 4))}` : `Nada mudou ainda desde a v${info.vs}. Salve o PDF para enviar a v${p.ver}.`;
  };

  // ---------- histórico ----------
  A.showHistory = async function (p) {
    if (!p) return;
    const vs = p.versions || [];
    if (!vs.length && !p.locked) { A.toast('Esta proposta ainda não foi enviada. A versão 1 é guardada quando você salvar o PDF.'); return; }
    const money = (snap) => A.headline(snap).text;
    const rows = [];
    if (!p.locked) {
      const info = A.versionInfo(p);
      rows.push(`<div class="hv-row cur"><div class="hv-h"><b>v${p.ver}</b><span class="stag"><span class="dot warn"></span>em edição · não enviada</span><span class="mono">${h(money(p))}</span></div>
        <div class="hv-sum">${info && info.items.length ? info.items.map((x) => `<span>${h(x)}</span>`).join('') : '<span class="muted">Nada mudou ainda.</span>'}</div></div>`);
    }
    vs.slice().reverse().forEach((v, ri) => {
      const i = vs.length - 1 - ri;
      const prev = vs[i - 1];
      const items = prev ? (v.summary || A.diffSummary(prev.snap, v.snap)) : null;
      rows.push(`<div class="hv-row"><div class="hv-h"><b>v${v.n}</b><span class="ff-meta">${v.pdfPath ? 'enviada' : 'guardada'} em ${h(C.fmtDate(new Date(v.at)))} · ${new Date(v.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span><span class="mono">${h(money(v.snap))}</span></div>
        <div class="hv-sum">${items ? (items.length ? items.map((x) => `<span>${h(x)}</span>`).join('') : '<span class="muted">Mesmo conteúdo da anterior (PDF gerado de novo).</span>') : '<span class="muted">Primeira versão enviada.</span>'}</div>
        <div class="hv-act"><button class="ff-btn is-small" data-hv="pdf" data-i="${i}">${ICON.pdf}Abrir PDF</button>${(p.locked && i === vs.length - 1) ? '' : `<button class="ff-btn is-small is-quiet" data-hv="restore" data-i="${i}">Restaurar como nova versão</button>`}</div></div>`);
    });
    A.modal(`Versões · ${A.clientLabel(p)}`, `<p class="hint" style="margin-top:0">${h(p.number)} · cada versão enviada fica guardada com o PDF dela. O resumo mostra o que mudou em relação à versão anterior.</p><div class="hv">${rows.join('')}</div>`, [{ id: 'ok', label: 'Fechar', cls: 'is-primary' }], {
      wide: true,
      onOpen: (bd, close) => {
        bd.addEventListener('click', async (e) => {
          const b = e.target.closest('[data-hv]');
          if (!b) return;
          const v = vs[+b.dataset.i];
          if (b.dataset.hv === 'pdf') {
            const ok = v.pdfPath && A.api.openPath ? await A.api.openPath(v.pdfPath) : false;
            if (!ok) {
              A.toast(`O arquivo da v${v.n} não está mais na pasta. Gerando de novo…`);
              const snap = Object.assign({}, v.snap, { isTemplate: false });
              await A.api.pdf(E.buildHtml(snap, true).html, `Proposta ${p.number} v${v.n} - ${A.clientLabel(p)}.pdf`, { preview: true });
            }
          }
          if (b.dataset.hv === 'restore') { close(null); restore(p, v); }
        });
      },
    });
  };

  // ---------- menu de situação ----------
  A.statusMenu = function (b, p) {
    const cur = A.statusOf(p.status);
    const ks = (A.contracts && A.contracts.ofProposal(p)) || [];
    A.menu(b, [{ kicker: `Agora: ${cur.name.toLowerCase()} · ${cur.desc}` }]
      .concat((A.STATUS_NEXT[p.status] || []).map((id) => { const s = A.statusOf(id); return { label: A.STATUS_ACT[id], icon: `<span class="dot ${s.dot}" style="margin:0 4px 0 2px"></span>`, meta: id === 'draft' ? 'ainda não mandou' : '', run: () => { const prev = p.status; p.status = id; A.setStatus(p, id, prev); } }; }))
      .concat(p.status === 'won' && A.contracts ? ['-', ks.length ? { label: `Abrir contrato ${ks[0].number}`, icon: A.ICON.book, run: () => A.contracts.open(ks[0].id) } : { label: 'Gerar contrato', icon: A.ICON.book, meta: 'a partir deste orçamento', run: () => A.contracts.forProposal(p) }] : [])
      .concat(['-', { label: 'Linha do tempo', icon: A.ICON.list, meta: `${(p.statusLog || []).length} registro${(p.statusLog || []).length === 1 ? '' : 's'}`, run: () => A.statusTimeline(p) }]));
  };
  A.statusTimeline = function (p) {
    const log = (p.statusLog || []).slice().reverse();
    const ks = (A.contracts && A.contracts.ofProposal(p)) || [];
    const rows = log.map((x) => { const s = A.statusOf(x.s); return `<div class="tl-row"><span class="dot ${s.dot}"></span><b>${h(s.name)}</b><span class="ff-meta">v${x.ver || 1}</span><span class="mono muted">${h(new Date(x.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span></div>`; });
    ks.forEach((k) => { if (k.signedAt) rows.unshift(`<div class="tl-row"><span class="dot live"></span><b>Contrato ${h(k.number)} assinado</b><span class="ff-meta">v${k.ver}</span><span class="mono muted">${h(C.fmtDate(k.signedAt))}</span></div>`); });
    A.modal(`Linha do tempo · ${p.number}`, rows.length ? `<div class="tl-list">${rows.join('')}</div>${p.lostReason && p.status === 'lost' ? `<p class="hint">Motivo: ${h(p.lostReason)}</p>` : ''}` : '<p class="hint">Sem registros ainda.</p>', [{ id: 'ok', label: 'Fechar', cls: 'is-primary' }]);
  };

  // ---------- tradução ----------
  const LNAME = { pt: 'português', es: 'espanhol', en: 'inglês' };
  function textRefs(p) {
    const refs = [];
    const add = (o, k) => { if (o && typeof o[k] === 'string' && o[k].trim()) refs.push([o, k]); };
    Object.keys(TEXTS).forEach((k) => add(p, k));
    (p.packages || []).forEach((pk) => { ['name', 'tagline', 'note', 'badge'].forEach((k) => add(pk, k)); (pk.items || []).forEach((it) => add(it, 'text')); });
    (p.groups || []).forEach((g) => { add(g, 'title'); (g.items || []).forEach((it) => { add(it, 'name'); add(it, 'desc'); add(it, 'unit'); }); });
    (p.extras || []).forEach((x) => { add(x, 'name'); add(x, 'desc'); });
    (p.timeline || []).forEach((x) => { add(x, 'stage'); add(x, 'desc'); add(x, 'when'); });
    (p.payParts || []).forEach((x) => add(x, 'label'));
    (p.fees || []).forEach((x) => add(x, 'name'));
    add(p.discount, 'label');
    Object.keys(p.titles || {}).forEach((k) => add(p.titles, k));
    return refs;
  }
  const fixTags = (t) => String(t).replace(/\[\s*(empresa|company|compa[ñn][ií]a)\s*\]/gi, '[empresa]').replace(/\[\s*(contato|contacto|contact)\s*\]/gi, '[contato]');
  async function runTranslate(p, to) {
    const from = p.lang || 'pt';
    const std = S.data.texts;
    // textos padrão: usa a versão pronta do outro idioma (melhor que tradução automática)
    if (std[from] && std[to] && to !== 'en' && from !== 'en') ['intro', 'terms', 'notIncluded', 'payNote', 'nextSteps'].forEach((k) => { if (p[k] && p[k] === std[from][k] && std[to][k] != null) p[k] = std[to][k]; });
    const refs = textRefs(p).filter(([o, k]) => !(o === p && std[to] && std[to][k] === p[k]));
    const uniq = [...new Set(refs.map(([o, k]) => o[k]))];
    let res = [];
    if (uniq.length) res = await A.api.translate(uniq, from === 'en' ? 'en' : from, to);
    const map = {}; let fail = 0;
    uniq.forEach((t, i) => { const r = res[i]; if (r && r.ok) map[t] = fixTags(r.text); else fail++; });
    refs.forEach(([o, k]) => { if (map[o[k]] != null) o[k] = map[o[k]]; });
    p.lang = to; p.updatedAt = Date.now();
    return { n: uniq.length, fail };
  }
  A.translateProposal = async function (p) {
    if (!p) return;
    const locked = p.locked && !p.isTemplate;
    const from = p.lang || 'pt';
    const r = await A.modal('Traduzir a proposta', `<p class="hint" style="margin-top:0">Traduz os seus textos (apresentação, pacotes, itens, cronograma, condições…) de ${LNAME[from]} para o idioma escolhido, e o PDF passa a sair nele. Revise antes de mandar: é tradução automática. [empresa] e [contato] continuam funcionando.</p>
      <div class="field"><label>Traduzir para</label><div class="ff-seg" id="tr-to">${['es', 'en', 'pt'].filter((l) => l !== from).map((l, i) => `<button data-v="${l}" class="${i === 0 ? 'on' : ''}">${{ es: 'Español', en: 'English', pt: 'Português' }[l]}</button>`).join('')}</div></div>
      <label class="chk" style="margin-top:14px"><input type="checkbox" id="tr-copy" ${locked ? 'checked disabled' : 'checked'}><span>Criar uma cópia traduzida (esta continua em ${LNAME[from]})${locked ? ' — obrigatório, esta versão já foi enviada' : ''}</span></label>
      <p class="hint">Precisa de internet. Os textos passam pelo Google Tradutor.</p>`,
    [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }, { id: 'ok', label: 'Traduzir', cls: 'is-primary' }], {
      onOpen: (bd) => { bd.querySelectorAll('#tr-to button').forEach((x) => (x.onclick = () => { bd.querySelectorAll('#tr-to button').forEach((y) => y.classList.toggle('on', y === x)); })); },
    });
    if (!r || r.id !== 'ok') return;
    const to = r.root.querySelector('#tr-to .on').dataset.v;
    const copy = r.root.querySelector('#tr-copy').checked;
    A.toast('Traduzindo…');
    let target = p;
    if (copy) {
      target = p.isTemplate ? (A.duplicateTemplate(p.id), S.data.proposals[S.data.proposals.indexOf(p) + 1]) : A.newProposal(null, p.id);
      if (p.isTemplate) target.templateName = (p.templateName || 'Modelo') + ` (${to.toUpperCase()})`;
    }
    try {
      const out = await runTranslate(target, to);
      A.persist();
      if (copy && p.isTemplate) E.open(target.id, 0); else E.rerenderForm();
      A.toast(out.fail ? `Traduzido, mas ${out.fail} texto${out.fail === 1 ? '' : 's'} não ${out.fail === 1 ? 'passou' : 'passaram'} (sem internet?). Confira.` : `Pronto: ${out.n} texto${out.n === 1 ? '' : 's'} em ${LNAME[to]}${copy ? ', numa cópia' : ''}. Revise antes de enviar.`, out.fail ? 'err' : 'ok');
    } catch (e) {
      A.toast('Não consegui traduzir: ' + e.message, 'err');
    }
  };
})();
