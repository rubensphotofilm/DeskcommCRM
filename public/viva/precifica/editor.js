/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
/* Precifica Viva — editor de proposta (passo a passo + prévia ao vivo) */
(function () {
  'use strict';
  const A = window.App;
  const C = A.C, PDF = A.PDF, S = A.S, h = A.h, $ = A.$, $$ = A.$$, ICON = A.ICON;
  const E = (A.editor = {});

  const STEPS = [
    { id: 'client', name: 'Cliente e projeto' },
    { id: 'offer', name: 'Proposta' },
    { id: 'extras', name: 'Opcionais e prazos' },
    { id: 'pay', name: 'Pagamento' },
    { id: 'look', name: 'Conteúdo do PDF' },
    { id: 'costs', name: 'Custos e margem' },
  ];
  E.STEPS = STEPS;
  // atalhos dos jeitos mais comuns de vender um plano
  const PLAN_PRESETS = [
    ['o', 'Serviço único, à vista', { dur: 0, pay: 'once' }],
    ['m', 'Mensal, sem prazo', { dur: -1, pay: 'month' }],
    ['m6', '6 meses, pago todo mês', { dur: 6, pay: 'month' }],
    ['m12', '12 meses, pago todo mês', { dur: 12, pay: 'month' }],
    ['s1', '6 meses, pago à vista', { dur: 6, pay: 'once' }],
    ['s3', '6 meses, em 3 parcelas', { dur: 6, pay: 'split', parcels: 3, splitEvery: 1 }],
    ['y1', '12 meses, pago à vista', { dur: 12, pay: 'once' }],
    ['y4', '12 meses, a cada 3 meses', { dur: 12, pay: 'quarter' }],
  ];
  E.PLAN_PRESETS = PLAN_PRESETS;
  const PAY_NAME = { once: 'À vista', month: 'Todo mês', quarter: 'A cada 3 meses', semester: 'A cada 6 meses', year: 'Uma vez por ano', split: 'Em parcelas iguais', custom: 'Parcelas personalizadas' };
  const PAY_DESC = { once: 'tudo de uma vez, no início', month: 'mensalidade', quarter: 'trimestral', semester: 'semestral', year: 'anual', split: 'o total dividido', custom: 'você define cada valor e quando' };
  const payOpts = (dur) => {
    if (dur < 0) return ['month', 'quarter', 'semester', 'year'];
    if (dur === 0) return ['once', 'split', 'custom'];
    return ['once', 'month'].concat(dur > 3 && dur % 3 === 0 ? ['quarter'] : []).concat(dur > 6 && dur % 6 === 0 ? ['semester'] : []).concat(['split', 'custom']);
  };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const mesesTxt = (n) => plural(n, 'mês', 'meses');
  // frase em português simples explicando o plano
  E.planSentence = function (pk, cur) {
    const M = (v) => A.money(v, cur);
    const pi = C.planInfo(pk);
    if (!pi.price) return pi.pay === 'custom' ? 'Preencha o valor de cada parcela para ver o resumo.' : 'Preencha o valor para ver o resumo do plano.';
    const dur = pi.dur === 0 ? 'É uma entrega única, sem duração.' : pi.open ? 'Não tem prazo: segue até alguém avisar que quer parar.' : `O contrato dura <b>${mesesTxt(pi.months)}</b>.`;
    let pay;
    if (pi.every) pay = `O cliente paga <b>${M(pi.price)} ${pi.every === 1 ? 'todo mês' : pi.every === 12 ? 'por ano' : `a cada ${pi.every} meses`}</b>${pi.term ? ` — ${plural(pi.term, 'pagamento', 'pagamentos')}, total <b>${M(pi.total)}</b>` : ''}.`;
    else if (pi.pay === 'split') pay = `O cliente paga <b>${M(pi.total)}</b> em <b>${pi.inst}× de ${M(pi.perPay)}</b>, uma ${pi.splitEvery === 1 ? 'por mês' : `a cada ${pi.splitEvery} meses`}, a primeira no início.`;
    else if (pi.pay === 'custom') pay = `O cliente paga <b>${M(pi.total)}</b> em <b>${plural(pi.inst, 'parcela', 'parcelas')}</b>: ${pi.parts.map((x) => `${M(x.value)}${x.when ? ' ' + h(x.when) : ''}`).join(' · ')}.`;
    else pay = `O cliente paga <b>${M(pi.total)} à vista</b>, no início.`;
    let t = `${dur} ${pay}`;
    if (pi.renew === 'auto') t += ' No fim, <b>renova sozinho</b>.';
    if (pi.renew === 'end') t += ' No fim, <b>termina</b> — só continua se fecharem de novo.';
    return t;
  };
  E.planSnap = (pk) => { const pi = C.planInfo(pk); return { pay: pi.pay, dur: pi.dur, vm: C.planValueMonths(pk), total: pi.total, payments: pi.payments, every: pi.every || pi.splitEvery || 1, price: C.n0(pk.price) }; };
  // depois de mudar a duração ou o jeito de pagar: converte o preço e prepara as parcelas
  E.planChanged = function (pk, before, r, label) {
    if (!before) return;
    const cur = r === 'p' && P() ? P().base || 'BRL' : 'BRL';
    const msgs = [];
    if (label) msgs.push(`Plano: ${label.toLowerCase()}.`);
    if (pk.pay === 'custom' && before.pay !== 'custom' && !(pk.parts || []).length) {
      const n = Math.max(1, Math.min(24, before.payments || 1));
      const v = n ? Math.round((before.total || 0) / n * 100) / 100 : 0;
      pk.parts = Array.from({ length: n }, (_, i) => ({ id: A.uid(), when: i === 0 ? 'na assinatura' : `após ${mesesTxt(i * (before.every || 1))}`, value: v || '' }));
      C.syncPlan(pk);
      msgs.push(`Montei ${plural(n, 'parcela', 'parcelas')} a partir do plano anterior. Ajuste à vontade.`);
    } else if (before.pay !== pk.pay && pk.priceMode !== 'sum' && pk.pay !== 'custom' && before.price) {
      const vm = C.planValueMonths(pk);
      if (before.pay === 'custom') { pk.price = before.total; msgs.push(`Valor total mantido: ${A.money(before.total, cur)}.`); }
      else if (before.vm && vm && before.vm !== vm) {
        pk.price = Math.round(before.price * vm / before.vm * 100) / 100;
        const lab = (m, pay) => (!C.PAY_MONTHS[pay] ? ' no total' : m === 1 ? '/mês' : m === 12 ? '/ano' : ` a cada ${m} meses`);
        msgs.push(`Valor ajustado: ${A.money(before.price, cur)}${lab(before.vm, before.pay)} → ${A.money(pk.price, cur)}${lab(vm, pk.pay)}.`);
      }
    }
    C.syncPlan(pk);
    A.persist();
    if (label) A.rerender();
    if (msgs.length) A.undoToast(msgs.join(' '));
  };
  const FREQ_OPTS = [['month', 'por mês'], ['week', 'por semana'], ['once', 'uma vez'], ['quarter', 'por trimestre'], ['semester', 'por semestre'], ['year', 'por ano'], ['project', 'no projeto'], ['none', '—']];
  const ACCENTS = ['#c2311e', '#111111', '#1f4fd1', '#1e7a43', '#d9822b', '#7a3fd1'];

  E.cur = () => S.data.proposals.find((p) => p.id === S.editId);
  const P = () => E.cur();
  const fx = () => A.fxFor(P());
  const altCur = () => { const p = P(); return (p.currencies.show || []).filter((c) => c !== (p.base || 'BRL')); };
  const sym = () => C.CUR[(P() || {}).base || 'BRL'].sym;
  const alt = (v) => { const c = altCur(); return c.length ? A.altLine(v, fx(), c) : ''; };

  // ---------- criar / abrir ----------
  // itens sem preço puxam preço e custo do catálogo (pelo nome)
  function fillFromCatalog(p) {
    const cat = S.data.catalog.items;
    const find = (name) => cat.find((x) => x.name && String(name || '').trim().toLowerCase() === x.name.trim().toLowerCase());
    const base = p.base || 'BRL';
    const fill = (it, priceKey, nameKey) => {
      const c = find(it[nameKey]);
      if (!c) return;
      if ((it[priceKey] === '' || it[priceKey] == null) && C.n0(c.price)) it[priceKey] = A.convPrice(c.price, 'BRL', base);
      if ((it.cost === '' || it.cost == null) && C.n0(c.cost)) it.cost = A.convPrice(c.cost, 'BRL', base);
    };
    p.groups.forEach((g) => g.items.forEach((it) => fill(it, 'price', 'name')));
    p.extras.forEach((x) => fill(x, 'price', 'name'));
    p.packages.forEach((pk) => (pk.items || []).forEach((it) => fill(it, 'value', 'text')));
  }
  function cloneProposal(src) {
    const p = A.clone(src);
    const reid = (arr) => (arr || []).forEach((x) => { x.id = A.uid(); if (x.items) reid(x.items); });
    ['packages', 'groups', 'extras', 'timeline', 'payParts', 'costs', 'fees'].forEach((k) => reid(p[k]));
    Object.assign(p, { id: A.uid(), status: 'draft', statusAt: null, sentAt: null, rateSnap: null, chosenPackageId: null, date: C.isoDay(new Date()), createdAt: Date.now(), updatedAt: Date.now(), followUp: '', lostReason: '', versions: [], ver: 1, locked: false, pdfAt: null, pdfPath: '', readyId: null });
    return p;
  }
  A.newProposal = function (kind, fromId, extra) {
    const d = S.data;
    let p;
    const src = fromId && d.proposals.find((x) => x.id === fromId);
    if (src) {
      p = cloneProposal(src);
      Object.assign(p, { number: A.nextNumber(), isTemplate: false });
      if (src.isTemplate) { p.templateName = ''; p.clientId = ''; p.clientName = ''; p.contactName = ''; fillFromCatalog(p); }
    } else {
      p = A.blankProposal(kind, d, { number: A.nextNumber() });
      seedKind(p);
    }
    Object.assign(p, extra || {});
    A.normProposal(p);
    d.proposals.unshift(p);
    A.persist();
    E.open(p.id, 0);
    return p;
  };
  // ---------- modelos ----------
  A.newTemplate = function (kind) {
    const p = A.blankProposal(kind, S.data, { isTemplate: true, templateName: kind === 'packages' ? 'Novo modelo de pacotes' : 'Novo modelo de projeto', number: 'MODELO' });
    seedKind(p);
    A.normProposal(p);
    S.data.proposals.push(p);
    A.persist();
    E.open(p.id, 0);
    return p;
  };
  A.duplicateTemplate = function (id) {
    const src = S.data.proposals.find((x) => x.id === id);
    if (!src) return;
    const t = cloneProposal(src);
    Object.assign(t, { isTemplate: true, number: 'MODELO', templateName: (src.templateName || 'Modelo') + ' (cópia)' });
    const i = S.data.proposals.indexOf(src);
    S.data.proposals.splice(i + 1, 0, t);
    A.persist(); A.rerender();
    A.toast('Modelo duplicado.', 'ok');
  };
  A.templateFrom = async function (id) {
    const src = S.data.proposals.find((x) => x.id === id);
    if (!src) return;
    const name = await A.prompt('Criar modelo a partir deste', 'Nome do modelo', src.title || (src.kind === 'packages' ? 'Planos mensais' : 'Projeto'), 'Criar modelo');
    if (name == null) return;
    const t = cloneProposal(src);
    Object.assign(t, { isTemplate: true, templateName: name.trim() || 'Modelo', number: 'MODELO', clientId: '', clientName: '', contactName: '' });
    S.data.proposals.push(t);
    A.persist();
    S.sel.catalogTab = 'templates';
    S.sel.tplNew = t.id;
    A.go('catalog');
    A.toast(`Modelo “${t.templateName}” criado no Catálogo. Os nomes do cliente foram tirados — use [empresa] e [contato] nos textos.`, 'ok');
  };
  function seedKind(p) {
    if (p.kind === 'packages' && !p.packages.length) {
      const lib = S.data.catalog.packages;
      p.packages = lib.length ? lib.slice(0, 3).map((x) => pkgIn(x, p.base)) : [Object.assign(A.newPackage('Pacote 1'), { items: [A.pkItem(1, '', 'month')] })];
      if (!p.payParts.length) p.payParts = [{ id: A.uid(), label: 'Primeira mensalidade na assinatura do contrato', pct: '' }, { id: A.uid(), label: 'Demais mensalidades até o dia 10 de cada mês', pct: '' }];
    }
    if (p.kind === 'project' && !p.groups.length) {
      p.groups = ['Pré-produção', 'Captação', 'Pós-produção'].map((t) => ({ id: A.uid(), title: t, items: [] }));
      if (!p.payParts.length || p.payParts.every((x) => !x.pct)) p.payParts = A.clone(S.data.defaultPayParts).map((x) => Object.assign(x, { id: A.uid() }));
    }
  }
  // pacote do catálogo (em R$) → moeda da proposta, e o caminho inverso
  function pkgIn(x, base) { const pk = reId(A.clone(x)); pkgConv(pk, 'BRL', base || 'BRL'); return pk; }
  function pkgConv(pk, from, to) {
    if (from === to) return;
    pk.price = A.convPrice(pk.price, from, to); pk.oldPrice = A.convPrice(pk.oldPrice, from, to);
    (pk.items || []).forEach((it) => { it.value = A.convPrice(it.value, from, to); it.cost = A.convPrice(it.cost, from, to); });
  }
  // converte todos os valores de uma proposta de uma moeda para outra
  function convertProposal(p, from, to) {
    const cv = (v) => A.convPrice(v, from, to);
    p.packages.forEach((pk) => pkgConv(pk, from, to));
    p.groups.forEach((g) => (g.items || []).forEach((it) => { it.price = cv(it.price); it.cost = cv(it.cost); }));
    p.extras.forEach((x) => { x.price = cv(x.price); });
    p.fees.forEach((x) => { x.value = cv(x.value); });
    p.costs.forEach((x) => { x.value = cv(x.value); });
    if (p.discount && p.discount.type === 'value') p.discount.value = cv(p.discount.value);
  }
  function hasValues(p) {
    const v = (x) => C.n0(x) !== 0;
    return p.packages.some((pk) => v(pk.price) || v(pk.oldPrice) || (pk.items || []).some((it) => v(it.value))) || p.groups.some((g) => (g.items || []).some((it) => v(it.price))) || p.extras.some((x) => v(x.price)) || p.fees.some((x) => v(x.value)) || p.costs.some((x) => v(x.value)) || (p.discount && p.discount.type === 'value' && v(p.discount.value));
  }
  E.pkgIn = pkgIn;
  function reId(pk) { pk.id = A.uid(); (pk.items || []).forEach((i) => { i.id = A.uid(); }); return pk; }
  E.reId = reId;

  E.open = function (id, step) {
    S.editId = id;
    if (step != null) S.step = step;
    pvTarget = STEP_SEC[S.step];
    A.go('edit');
  };

  // ---------- render ----------
  E.render = function () {
    const p = P();
    if (!p) { A.go('list'); return; }
    A.ctxCur = p.base || 'BRL';
    const root = $('#view-edit');
    const open = A.cfg().previewOpen !== false;
    if (!root.querySelector('.ed') || root.dataset.pid !== p.id) {
      root.dataset.pid = p.id;
      root.innerHTML = `<div class="ed ${open ? '' : 'no-prev'}">
        <div class="ed-head" id="ed-head"></div>
        <nav class="ed-steps" id="ed-steps" role="tablist"></nav>
        <div class="ed-body">
          <div class="ed-form" id="ed-form"></div>
          <aside class="ed-prev" id="ed-prev">
            <div class="pv-bar"><span class="ff-kicker">Prévia do PDF</span><span class="ff-meta" id="pv-meta"></span><span class="sp"></span>
              <span class="ff-meta pv-tip">Clique numa parte para editar</span>
              <button class="icon-btn" data-act="pv-close" title="Esconder prévia">${ICON.x}</button></div>
            <div class="pv-wrap" id="pv-wrap"><iframe id="pv-frame" title="Prévia do PDF" tabindex="-1"></iframe></div>
          </aside>
        </div>
        <div class="ff-band ed-band" id="ed-band"></div>
      </div>`;
      setupPreview();
    }
    root.querySelector('.ed').classList.toggle('no-prev', !open);
    renderHead(); renderSteps(); renderForm(); renderBand();
    E.preview(true);
  };
  E.rerenderForm = function () { if (P()) A.ctxCur = P().base || 'BRL'; const f = $('#ed-form'); const sc = f ? f.scrollTop : 0; renderHead(); renderSteps(); renderForm(); renderBand(); if (f) $('#ed-form').scrollTop = sc; E.preview(); };

  function renderHead() {
    const p = P();
    const st = A.statusOf(p.status);
    $('#ed-head').innerHTML = `
      ${p.isTemplate ? `<button class="ff-btn is-quiet is-small" data-act="go-tpls">${ICON.left}Catálogo</button><span class="tagx">Modelo</span>` : `<button class="ff-btn is-quiet is-small" data-act="go" data-view="list">${ICON.left}Orçamentos</button>
      <span class="ed-num mono">${h(p.number)}</span>${p.locked || p.versions.length ? `<button class="vtag ${p.locked ? '' : 'draft'}" data-act="ver-hist" title="Histórico de versões">v${p.ver || 1}${p.locked ? '' : ' · editando'}</button>` : ''}`}
      <span class="ed-who" title="${h(A.clientLabel(p))}">${h(p.isTemplate ? (p.templateName || 'Modelo') : A.clientLabel(p))}${p.title ? `<span class="muted"> · ${h(p.title)}</span>` : ''}</span>
      <span class="sp"></span>
      <span class="ff-meta" id="savestate">Salvo</span>
      ${!p.isTemplate && p.status === 'won' && A.contracts ? A.contracts.headBtn(p) : ''}
      ${p.isTemplate ? '' : `<button class="status-btn" data-act="status-menu" title="Situação do orçamento"><span class="dot ${st.dot}"></span><span>${h(st.name)}</span><svg class="chev" viewBox="0 0 10 6" width="10" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>`}
      <button class="ff-btn is-small ${A.cfg().previewOpen !== false ? 'is-on' : ''}" data-act="pv-toggle" title="Mostrar ou esconder a prévia">${ICON.eye}Prévia</button>
      <button class="icon-btn" data-act="ed-more" title="Mais opções" aria-label="Mais opções">${ICON.more}</button>`;
  }

  function stepMeta(i, p) {
    const fx0 = fx();
    if (i === 0 && p.isTemplate) return p.kind === 'packages' ? 'Por pacotes' : 'Projeto avulso';
    if (i === 0) return p.clientName || p.clientId ? (p.kind === 'packages' ? 'Por pacotes' : 'Projeto avulso') : 'falta o cliente';
    if (i === 1) {
      if (p.kind === 'packages') { const n = p.packages.length; const empty = p.packages.filter((x) => !C.packagePrice(x)).length; return empty ? `${n} pacote${n === 1 ? '' : 's'} · ${empty} sem preço` : `${n} pacote${n === 1 ? '' : 's'}`; }
      const t = C.projectTotals(p).total; return t ? A.money(t) : 'sem itens';
    }
    if (i === 2) { const a = p.extras.filter((x) => x.name).length, b = p.timeline.filter((x) => x.stage).length; return a || b ? `${a} opcion${a === 1 ? 'al' : 'ais'} · ${b} etapa${b === 1 ? '' : 's'}` : 'opcional'; }
    if (i === 3) { const n = E.payIds(p).length; return `${n} forma${n === 1 ? '' : 's'}${p.rateSnap ? ' · câmbio fixo' : ''}`; }
    if (i === 4) { const n = p.sections.filter((s) => s.on).length; return `${n} seções`; }
    if (i === 5) { const pk = p.kind === 'packages' ? (p.packages.find((x) => x.featured) || p.packages[0]) : null; const c = C.costFor(p, pk); return c ? 'custo ' + A.money(c) : 'só você vê'; }
    return '';
  }
  // conjuntos efetivos: null = segue o padrão (atualiza sozinho quando você muda o padrão)
  E.payIds = (p) => (Array.isArray(p.payMethodIds) ? p.payMethodIds : S.data.payMethods.filter((m) => m.def).map((m) => m.id));
  E.workIds = (p) => (Array.isArray(p.workIds) ? p.workIds : (S.data.company.works || []).filter((w) => w.def).map((w) => w.id));
  E.tstIds = (p) => (Array.isArray(p.testimonialIds) ? p.testimonialIds : S.data.testimonials.filter((t) => t.def).map((t) => t.id));
  const autoNote = (auto, kind, link) => `<div class="autonote ${auto ? 'on' : ''}"><span class="dot ${auto ? 'live' : 'on'}"></span><span>${auto ? `Seguindo o padrão: ${kind} marcados como padrão entram sozinhos, inclusive os novos.` : 'Escolha manual para esta proposta.'}</span>${auto ? '' : `<button class="linkbtn" data-act="${link}">Voltar a seguir o padrão</button>`}</div>`;
  function stepWarn(i, p) {
    if (i === 0) return !p.isTemplate && !(p.clientName || p.clientId);
    if (i === 1) return p.kind === 'packages' ? p.packages.some((x) => !C.packagePrice(x)) || !p.packages.length : !C.projectTotals(p).total;
    return false;
  }
  function renderSteps() {
    const p = P();
    $('#ed-steps').innerHTML = STEPS.map((s, i) => `<button class="st ${i === S.step ? 'on' : ''}" data-act="step" data-i="${i}" role="tab" aria-selected="${i === S.step}">
      <span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${h(s.name)}</span><span class="m ${stepWarn(i, p) ? 'warn' : ''}" data-stepmeta="${i}">${h(stepMeta(i, p))}</span></button>`).join('');
  }
  function updateStepMetas() {
    const p = P();
    $$('[data-stepmeta]').forEach((el) => { const i = +el.dataset.stepmeta; el.textContent = stepMeta(i, p); el.classList.toggle('warn', stepWarn(i, p)); });
  }

  function renderForm() {
    const p = P();
    const fn = [stepClient, stepOffer, stepExtras, stepPay, stepLook, stepCosts][S.step] || stepClient;
    const next = STEPS[S.step + 1], prev = STEPS[S.step - 1];
    $('#ed-form').innerHTML = `<div class="ed-inner">${A.contracts ? A.contracts.adjustBanner(p) : ''}${A.versionBanner ? A.versionBanner(p) : ''}<div data-calc="tags"></div>${fn(p)}
      <div class="step-nav">
        ${prev ? `<button class="ff-btn is-quiet" data-act="step" data-i="${S.step - 1}">${ICON.left}${h(prev.name)}</button>` : '<span></span>'}
        ${next ? `<button class="ff-btn is-primary" data-act="step" data-i="${S.step + 1}">Próximo: ${h(next.name)}${ICON.right}</button>` : p.isTemplate ? `<button class="ff-btn is-primary" data-act="tpl-use" data-id="${p.id}">Usar este modelo${ICON.right}</button>` : `<button class="ff-btn is-accent" data-act="pdf-save">${ICON.pdf}Salvar PDF</button>`}
      </div></div>`;
    if (p.locked && !p.isTemplate) {
      $$('#ed-form input, #ed-form select, #ed-form textarea').forEach((x) => { x.disabled = true; });
      $$('#ed-form button').forEach((x) => { if (!E.LOCK_OK.has(x.dataset.act)) x.disabled = true; });
    }
    $('#ed-form').classList.toggle('is-locked', !!(p.locked && !p.isTemplate));
    E.live(true);
  }
  // ações permitidas com a versão travada
  E.LOCK_OK = new Set(['ct-adj-done', 'ct-adj-cancel', 'ct-new', 'ct-open', 'step', 'pv-toggle', 'pv-close', 'pdf-save', 'pdf-view', 'msg', 'ver-edit', 'ver-hist', 'ed-more', 'client-open', 'status-menu', 'go', 'go-tpls', 'pk-lib']);
  E.isLocked = () => { const p = P(); return !!(p && p.locked && !p.isTemplate); };

  // blocos
  const blk = (title, aside, inner, act, cls) => `<section class="blk ${cls || ''}"><div class="blk-h"><h3>${title}</h3>${aside ? `<span class="ff-meta">${aside}</span>` : ''}${act ? `<div class="act">${act}</div>` : ''}</div>${inner}</section>`;
  const addBtn = (label, attrs) => `<button class="add" ${attrs}>${ICON.plus}${h(label)}</button>`;
  const rowActs = (r, list, i, n, extra) => `<div class="ra">${extra || ''}<button class="icon-btn" data-act="mv" data-r="${r}" data-list="${list}" data-i="${i}" data-d="-1" title="Subir" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button><button class="icon-btn" data-act="mv" data-r="${r}" data-list="${list}" data-i="${i}" data-d="1" title="Descer" ${i === n - 1 ? 'disabled' : ''}>${ICON.down}</button><button class="icon-btn is-danger" data-act="del" data-r="${r}" data-list="${list}" data-i="${i}" title="Remover">${ICON.trash}</button></div>`;
  E.rowActs = rowActs; E.blk = blk; E.addBtn = addBtn;

  // ---------- 01 Cliente e projeto ----------
  function stepClient(p) {
    const clients = S.data.clients;
    const linked = A.clientOf(p);
    const vu = A.validUntil(p);
    return `
      <div class="step-h"><span class="ff-kicker">Passo 1 de 6</span><h2 class="ff-h2">Para quem é e o que é</h2><p class="hint">Comece pelo cliente e pelo tipo de orçamento. O resto do app se ajusta à escolha.</p></div>
      ${p.isTemplate ? blk('Modelo', 'fica no Catálogo', `${A.field('Nome do modelo', A.inp('p', 'templateName', p.templateName, { ph: 'Ex.: Vídeo institucional' }), 'Aparece em “Novo orçamento → A partir de um modelo”. Os nomes do cliente entram depois, ao usar o modelo: escreva [empresa] e [contato] nos textos.')}`) : ''}
      ${blk('Tipo de orçamento', '', `<div class="choices">
        <button class="choice ${p.kind === 'packages' ? 'on' : ''}" data-act="kind" data-v="packages"><span class="ff-kicker">A</span><b>Por pacotes</b><span>Planos com entregas por mês, semestre ou única vez. Ex.: Essencial, Profissional, Completo.</span></button>
        <button class="choice ${p.kind === 'project' ? 'on' : ''}" data-act="kind" data-v="project"><span class="ff-kicker">B</span><b>Projeto avulso</b><span>Um trabalho fechado e certeiro. Itens com quantidade e valor, organizados por tópicos.</span></button>
      </div>`)}
      ${blk('Moeda dos preços', 'moeda base', `${A.seg('p', 'base', p.base || 'BRL', [['BRL', 'R$ Real'], ['PYG', '₲ Guaraní'], ['USD', 'US$ Dólar']])}
        <p class="hint">Você digita todos os valores desta proposta nesta moeda. As outras aparecem convertidas pelo câmbio de hoje${p.base && p.base !== 'BRL' ? '. O catálogo está em reais e é convertido ao inserir' : ''}.</p>`)}
      ${p.isTemplate ? '' : blk('Cliente', linked ? `ligado a ${h(linked.company || linked.name)}` : clients.length ? `${clients.length} na agenda` : '', `
        <div class="grid2">
          ${A.field('Empresa ou cliente', `<input class="input" list="dl-clients" data-r="p" data-b="clientName" data-client value="${h(p.clientName)}" placeholder="Ex.: Clínica Lago Azul" aria-label="Empresa ou cliente">
            <datalist id="dl-clients">${clients.map((c) => `<option value="${h(c.company || c.name)}">${h(c.company ? c.name : '')}</option>`).join('')}</datalist>`, linked ? '' : clients.length ? 'Digite para buscar na agenda ou escreva um nome novo. Troca [empresa] nos textos.' : 'Troca [empresa] nos textos.')}
          ${A.field('Falar com', A.inp('p', 'contactName', p.contactName, { ph: 'Nome da pessoa de contato' }), 'Aparece no “Olá, …” da apresentação e troca [contato] nos textos.')}
        </div>
        ${!linked && p.clientName ? `<div class="inline-note"><span>“${h(p.clientName)}” não está na agenda.</span><button class="ff-btn is-small" data-act="client-save">${ICON.plus}Salvar nos clientes</button></div>` : ''}
        ${linked ? `<div class="inline-note"><span class="mono">${h([linked.phone, linked.email, linked.city].filter(Boolean).join(' · ') || 'sem contato salvo')}</span><button class="ff-btn is-small is-quiet" data-act="client-open" data-id="${linked.id}">Abrir cliente</button><button class="ff-btn is-small is-quiet" data-act="client-unlink">Desligar</button></div>` : ''}
      `)}
      ${blk('Projeto', '', `
        ${A.field('Título do projeto', A.inp('p', 'title', p.title, { ph: p.kind === 'packages' ? 'Ex.: Gestão de conteúdo audiovisual 2027' : 'Ex.: Vídeo institucional da nova unidade' }), 'Vai na capa, logo abaixo do nome do cliente.')}
        <div class="grid3">
          ${A.field('Data da proposta', `<input type="date" class="input" data-r="p" data-b="date" value="${h(p.date)}" aria-label="Data">`)}
          ${A.field('Validade', `<div class="affix">${A.inp('p', 'validDays', p.validDays, { num: true, label: 'Validade em dias' })}<span class="suf">dias</span></div>`, `<span data-calc="valid">até ${h(C.fmtDate(vu))}</span>`)}
          ${A.field('Idioma do PDF', A.seg('p', 'lang', p.lang, [['pt', 'Português'], ['es', 'Español'], ['en', 'English']], { small: true }), `<button class="linkbtn" data-act="translate">Traduzir os textos da proposta</button>`)}
        </div>
      `)}
      ${blk('Apresentação', 'carta de abertura', `${A.area('p', 'intro', p.intro, { rows: 6, ph: 'Uma mensagem curta e pessoal para o cliente.' })}
        <div class="row-btns"><button class="ff-btn is-small is-quiet" data-act="text-default" data-k="intro">Usar texto padrão</button><span class="hint">Linha em branco separa parágrafos. Comece linhas com “-” para virar lista. <b>[empresa]</b> e <b>[contato]</b> viram os nomes do cliente no PDF.</span></div>`)}
      ${blk('O projeto em detalhes', 'tudo opcional', `
        ${A.field('Objetivo', A.area('p', 'objective', p.objective, { rows: 2, ph: 'O que o cliente quer alcançar com esse conteúdo?' }))}
        ${A.field('Escopo', A.area('p', 'scope', p.scope, { rows: 3, ph: 'Como vamos trabalhar: captação, roteiro, edição, publicação…' }))}
        <div class="grid2">
          ${A.field('Entregáveis', A.area('p', 'deliverables', p.deliverables, { rows: 4, ph: 'Um por linha' }), 'Um por linha.')}
          ${A.field('Não está incluso', A.area('p', 'notIncluded', p.notIncluded, { rows: 4, ph: 'Um por linha' }), 'Evita mal-entendido depois.')}
        </div>`)}`;
  }

  // ---------- 02 Proposta ----------
  function stepOffer(p) {
    const head = `<div class="step-h"><span class="ff-kicker">Passo 2 de 6 · ${p.kind === 'packages' ? 'por pacotes' : 'projeto avulso'}</span><h2 class="ff-h2">${p.kind === 'packages' ? 'Monte os pacotes' : 'Monte o orçamento'}</h2>
      <p class="hint">${p.kind === 'packages' ? 'Cada pacote tem um preço, uma cobrança (mensal, semestral…) e uma lista do que entra. Os valores em ₲ e US$ aparecem embaixo de cada preço.' : 'Organize os itens em tópicos. Quantidade × valor unitário dá o total de cada linha.'}
      <button class="linkbtn" data-act="kind" data-v="${p.kind === 'packages' ? 'project' : 'packages'}">Trocar para ${p.kind === 'packages' ? 'projeto avulso' : 'pacotes'}</button></p></div>`;
    const intro = blk('Texto de abertura da proposta', 'opcional', A.area('p', 'offerIntro', p.offerIntro, { rows: 2, ph: p.kind === 'packages' ? 'Ex.: Escolha o plano que combina com o ritmo da sua marca.' : 'Ex.: Valores para a produção completa, da pré-produção à entrega.' }));
    if (p.kind === 'packages') {
      return head + p.packages.map((pk, i) => E.pkgEditor('p', 'packages', pk, i, p.packages.length, true)).join('') + `
        <div class="pk-add">
          ${addBtn('Novo pacote em branco', 'data-act="add" data-r="p" data-list="packages" data-kind="package"')}
          <button class="add" data-act="pk-lib">${ICON.box}Pacote do catálogo${S.data.catalog.packages.length ? ` <span class="ff-meta">${S.data.catalog.packages.length}</span>` : ''}</button>
        </div>
        ${blk('Como mostrar no PDF', '', `<div class="opts">
          ${A.tog('p', 'showItemPrices', !!p.showItemPrices, 'Mostrar o valor de cada entrega')}
          ${A.seg('p', 'look.pkLayout', p.look.pkLayout || 'cols', [['cols', 'Pacotes lado a lado'], ['stack', 'Um embaixo do outro']], { small: true })}
        </div><span class="hint">Com mais de 3 pacotes, o PDF coloca um embaixo do outro automaticamente.</span>`)}
        ${intro}`;
    }
    const tt = C.projectTotals(p);
    return head + p.groups.map((g, gi) => groupEditor(p, g, gi)).join('') + `
      <div class="pk-add">${addBtn('Novo tópico', 'data-act="add" data-r="p" data-list="groups" data-kind="group"')}</div>
      ${blk('Desconto e adicionais', '', `
        <div class="grid3">
          ${A.field('Desconto', `<div class="affix">${A.inp('p', 'discount.value', p.discount.value, { num: true, label: 'Desconto', ph: '0' })}${A.sel('p', 'discount.type', p.discount.type, [['pct', '%'], ['value', sym()]], { cls: 'cur', label: 'Tipo de desconto' })}</div>`)}
          ${A.field('Motivo do desconto', A.inp('p', 'discount.label', p.discount.label, { ph: 'Ex.: pagamento à vista' }), '', 'span2')}
        </div>
        <div class="rows">${p.fees.map((f, i) => `<div class="row r-fee">${A.inp('p', `fees.${i}.name`, f.name, { ph: 'Ex.: Deslocamento até Asunción' })}${A.moneyInp('p', `fees.${i}.value`, f.value)}${rowActs('p', 'fees', i, p.fees.length)}</div>`).join('')}</div>
        ${addBtn('Adicional (deslocamento, taxa…)', 'data-act="add" data-r="p" data-list="fees" data-kind="fee"')}
      `)}
      ${blk('Total', '', `<div class="totbox" data-calc="tot"></div>`)}
      ${blk('Como mostrar no PDF', '', `<div class="opts">${A.seg('p', 'showItemPrices', p.showItemPrices !== false ? 'true' : 'false', [['true', 'Detalhar valor por item'], ['false', 'Só o total por tópico']], { small: true })}</div>`)}
      ${intro}`;
  }

  // bloco "Duração e pagamento" do pacote: três perguntas em ordem
  E.planBlock = function (r, base, pk) {
    C.syncPlan(pk);
    const pi = C.planInfo(pk);
    const cur = r === 'p' ? (P().base || 'BRL') : 'BRL';
    const dur = pi.dur;
    const DUR = [['0', 'Entrega única'], ['1', '1 mês'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses'], ['-1', 'Sem prazo']];
    const durOther = dur > 0 && ![1, 3, 6, 12].includes(dur);
    const q = (n, title, body, hint) => `<div class="pq"><span class="pq-n mono">${n}</span><div class="pq-b"><div class="pq-t">${title}</div>${body}${hint ? `<span class="hint">${hint}</span>` : ''}</div></div>`;
    const opts = payOpts(dur);
    const payBtns = `<div class="paygrid">${opts.map((o) => `<button class="payopt ${pi.pay === o ? 'on' : ''}" data-r="${r}" data-b="${base}.pay" data-seg data-v="${o}"><b>${h(PAY_NAME[o])}</b><span>${h(PAY_DESC[o])}</span></button>`).join('')}</div>`;
    let payExtra = '';
    if (pi.pay === 'split') payExtra = `<div class="pq-inline">${`<div class="affix sm">${A.inp(r, `${base}.parcels`, pk.parcels, { num: true, ph: '2', label: 'Parcelas' })}<span class="suf">parcelas</span></div>`}<span>uma a cada</span><div class="affix sm">${A.inp(r, `${base}.splitEvery`, pk.splitEvery, { num: true, ph: '1', label: 'Intervalo' })}<span class="suf">${pi.splitEvery === 1 ? 'mês' : 'meses'}</span></div><span class="muted" data-calc="plansplit:${r}:${base}">${pi.price ? `= ${pi.inst}× de ${h(A.money(pi.perPay, cur))}` : ''}</span></div>`;
    if (pi.pay === 'custom') payExtra = `<div class="parts">
        <div class="part head"><span>Nº</span><span>Quando</span><span>Valor</span><span></span></div>
        ${(pk.parts || []).map((x, i) => `<div class="part"><span class="mono muted">${i + 1}</span>${A.inp(r, `${base}.parts.${i}.when`, x.when, { ph: i === 0 ? 'Ex.: na assinatura' : 'Ex.: 15 de março, na entrega…' })}${A.moneyInp(r, `${base}.parts.${i}.value`, x.value, { cur, ph: '0' })}<button class="icon-btn" data-act="pk-part-del" data-r="${r}" data-base="${base}" data-i="${i}" title="Tirar parcela">${ICON.x}</button></div>`).join('')}
        <div class="part foot"><span></span><span class="row-btns">${addBtn('Parcela', `data-act="pk-part-add" data-r="${r}" data-base="${base}"`)}${(pk.parts || []).length > 1 ? `<button class="add" data-act="pk-part-even" data-r="${r}" data-base="${base}">Dividir o total por igual</button>` : ''}</span><b class="mono" data-calc="partsum:${r}:${base}">${h(A.money(pi.total, cur))}</b><span></span></div>
      </div>`;
    const valLabel = pi.every ? (pi.every === 1 ? 'Valor por mês' : pi.every === 12 ? 'Valor por ano' : `Valor a cada ${pi.every} meses`) : 'Valor total';
    const valSuf = pi.every ? (C.PERIODS[pi.pay] || {}).short ? C.PERIODS[pi.pay].short.pt : '' : '';
    const valBody = pi.pay === 'custom'
      ? `<div class="sumval mono">${h(A.money(pi.total, cur))}</div><span class="hint">É a soma das parcelas.</span>`
      : `<div class="pq-val">
          ${pk.priceMode === 'sum'
            ? `<div class="sumval mono" data-calc="pksum:${r}:${base}">${A.money(C.packageItemsSum(pk))}${valSuf}</div>`
            : A.moneyInp(r, `${base}.price`, pk.price, { suf: valSuf, cls: !C.n0(pk.price) ? 'is-empty' : '' })}
          ${A.seg(r, `${base}.priceMode`, pk.priceMode || 'manual', [['manual', 'Digitar o valor'], ['sum', 'Somar as entregas']], { small: true })}
        </div>
        <span class="hint">${pk.priceMode === 'sum' ? 'Soma o valor de cada entrega da lista abaixo.' : `<span data-calc="conv:${r}:${base}.price"></span>`}</span>
        <div class="pq-old">${A.field('Preço antigo (riscado no PDF)', A.moneyInp(r, `${base}.oldPrice`, pk.oldPrice, { ph: 'opcional' }))}</div>`;
    return `<div class="pkg-plan">
      <div class="plan-top"><span class="ff-kicker">Duração e pagamento</span><span class="sp"></span><button class="ff-btn is-small is-quiet" data-act="pk-presets" data-r="${r}" data-base="${base}">${ICON.layers}Atalhos</button></div>
      ${q(1, 'Quanto tempo dura o contrato?', `<div class="pq-row">${A.seg(r, `${base}.dur`, durOther ? '' : String(dur), DUR, { small: true })}<span class="or">ou</span><div class="affix sm">${A.inp(r, `${base}.dur`, durOther ? dur : '', { num: true, ph: 'outro', label: 'Meses', cls: durOther ? 'is-on' : '' })}<span class="suf">meses</span></div></div>`, dur === 0 ? 'Um trabalho com começo e fim: vídeo, evento, ensaio.' : dur < 0 ? 'Contínuo, sem data para acabar. Qualquer lado pode parar com aviso prévio (no contrato).' : '')}
      ${q(2, 'Como o cliente paga?', payBtns + payExtra)}
      ${q(3, valLabel, valBody)}
      ${pi.months ? q(4, 'E quando acabar?', A.seg(r, `${base}.renew`, pk.renew || 'auto', [['auto', 'Renova sozinho'], ['end', 'Termina']], { small: true })) : ''}
      <p class="plan-sum" data-calc="plan:${r}:${base}">${E.planSentence(pk, cur)}</p>
    </div>`;
  };

  E.pkgEditor = function (r, list, pk, i, n, inProposal) {
    const base = `${list}.${i}`;
    const sum = C.packageItemsSum(pk);
    const per = C.PERIODS[pk.period] || C.PERIODS.once;
    return `<section class="pkg ${pk.featured ? 'feat' : ''}">
      <div class="pkg-h">
        <span class="n mono">${String(i + 1).padStart(2, '0')}</span>
        <input class="input jornal" data-r="${r}" data-b="${base}.name" value="${h(pk.name)}" placeholder="Nome do pacote" aria-label="Nome do pacote">
        <div class="act">
          ${inProposal ? `<label class="toggle small" title="Destacar no PDF">${`<input type="checkbox" data-r="${r}" data-b="${base}.featured" ${pk.featured ? 'checked' : ''}>`}<span class="sw"></span><span>Mais escolhido</span></label>` : ''}
          <button class="icon-btn" data-act="pk-more" data-r="${r}" data-list="${list}" data-i="${i}" title="Mais opções do pacote">${ICON.more}</button>
          ${rowActs(r, list, i, n)}
        </div>
      </div>
      ${A.inp(r, `${base}.tagline`, pk.tagline, { ph: 'Frase curta: para quem é esse pacote', cls: 'sub-in' })}
      ${E.planBlock(r, base, pk)}
      <div class="rows pk-items">
        <div class="row r-pk head"><span>Qtd.</span><span>Entrega</span><span>Frequência</span><span>${pk.priceMode === 'sum' ? 'Valor (un.)' : 'Valor (opcional)'}</span><span></span></div>
        ${(pk.items || []).map((it, j) => `<div class="row r-pk">
          ${A.inp(r, `${base}.items.${j}.qty`, it.qty, { num: true, ph: '1', label: 'Quantidade' })}
          ${A.inp(r, `${base}.items.${j}.text`, it.text, { ph: 'Ex.: Vídeos curtos editados (Reels)' })}
          ${A.sel(r, `${base}.items.${j}.freq`, it.freq || 'month', FREQ_OPTS, { label: 'Frequência' })}
          ${A.moneyInp(r, `${base}.items.${j}.value`, it.value, { ph: '—' })}
          ${rowActs(r, `${base}.items`, j, pk.items.length)}
        </div>`).join('')}
      </div>
      <div class="row-btns">
        ${addBtn('Entrega', `data-act="add" data-r="${r}" data-list="${base}.items" data-kind="pkitem"`)}
        <button class="add" data-act="cat-insert" data-r="${r}" data-list="${base}.items" data-kind="pkitem">${ICON.book}Do catálogo</button>
        ${pk.priceMode !== 'sum' && sum ? `<span class="ff-meta">soma das entregas: ${A.money(sum)}</span>` : ''}
      </div>
      <details class="more" ${pk.note || pk.badge ? 'open' : ''}><summary>Observação e selo</summary>
        <div class="grid2">${A.field('Observação no pacote', A.inp(r, `${base}.note`, pk.note, { ph: 'Ex.: Fotos entregues em até 5 dias úteis.' }))}${A.field('Texto do selo de destaque', A.inp(r, `${base}.badge`, pk.badge, { ph: 'Mais escolhido' }))}</div>
      </details>
    </section>`;
  };

  function groupEditor(p, g, gi) {
    const base = `groups.${gi}`;
    return `<section class="pkg grp">
      <div class="pkg-h">
        <span class="n mono">${String(gi + 1).padStart(2, '0')}</span>
        <input class="input jornal" data-r="p" data-b="${base}.title" value="${h(g.title)}" placeholder="Nome do tópico (ex.: Captação)" aria-label="Nome do tópico">
        <span class="ff-meta grp-tot" data-calc="grp:${gi}"></span>
        <div class="act">${rowActs('p', 'groups', gi, p.groups.length)}</div>
      </div>
      <div class="rows">
        ${g.items.length ? `<div class="row r-it head"><span>Item</span><span>Qtd.</span><span>Unidade</span><span>Valor unit.</span><span class="r">Total</span><span></span></div>` : ''}
        ${g.items.map((it, j) => `<div class="row r-it">
          <div class="stackin">${A.inp('p', `${base}.items.${j}.name`, it.name, { ph: 'Ex.: Diária de captação' })}${A.inp('p', `${base}.items.${j}.desc`, it.desc, { ph: 'detalhe (opcional)', cls: 'desc-in' })}</div>
          ${A.inp('p', `${base}.items.${j}.qty`, it.qty, { num: true, ph: '1', label: 'Quantidade' })}
          ${A.inp('p', `${base}.items.${j}.unit`, it.unit, { ph: 'un.', label: 'Unidade' })}
          ${A.moneyInp('p', `${base}.items.${j}.price`, it.price)}
          <span class="rt mono" data-calc="row:${gi}.${j}"></span>
          ${rowActs('p', `${base}.items`, j, g.items.length)}
        </div>`).join('')}
      </div>
      <div class="row-btns">
        ${addBtn('Item', `data-act="add" data-r="p" data-list="${base}.items" data-kind="item"`)}
        <button class="add" data-act="cat-insert" data-r="p" data-list="${base}.items" data-kind="item">${ICON.book}Do catálogo</button>
      </div>
    </section>`;
  }

  // ---------- 03 Opcionais e prazos ----------
  function stepExtras(p) {
    return `<div class="step-h"><span class="ff-kicker">Passo 3 de 6</span><h2 class="ff-h2">Opcionais e cronograma</h2><p class="hint">Opcionais aparecem separados, sem somar no total — o cliente escolhe se quer. O cronograma mostra as etapas e quando cada uma acontece.</p></div>
      ${blk('Opcionais', `${p.extras.length}`, `<div class="rows">
        ${p.extras.length ? `<div class="row r-ex head"><span>Opcional</span><span>Valor</span><span>Cobrança</span><span></span></div>` : ''}
        ${p.extras.map((x, i) => `<div class="row r-ex">
          <div class="stackin">${A.inp('p', `extras.${i}.name`, x.name, { ph: 'Ex.: Tomadas com drone' })}${A.inp('p', `extras.${i}.desc`, x.desc, { ph: 'detalhe (opcional)', cls: 'desc-in' })}</div>
          <div>${A.moneyInp('p', `extras.${i}.price`, x.price)}<span class="hint mono" data-calc="conv:p:extras.${i}.price"></span></div>
          ${A.sel('p', `extras.${i}.period`, x.period || 'once', [['once', 'único'], ['month', '/mês'], ['quarter', '/trimestre'], ['semester', '/semestre'], ['year', '/ano']], { label: 'Cobrança' })}
          ${rowActs('p', 'extras', i, p.extras.length)}
        </div>`).join('')}
      </div>
      <div class="row-btns">${addBtn('Opcional', 'data-act="add" data-r="p" data-list="extras" data-kind="extra"')}<button class="add" data-act="cat-insert" data-r="p" data-list="extras" data-kind="extra">${ICON.book}Do catálogo</button></div>`)}
      ${blk('Cronograma', `${p.timeline.length} etapas`, `<div class="rows">
        ${p.timeline.length ? `<div class="row r-tl head"><span>Etapa</span><span>Quando</span><span></span></div>` : ''}
        ${p.timeline.map((x, i) => `<div class="row r-tl">
          <div class="stackin">${A.inp('p', `timeline.${i}.stage`, x.stage, { ph: 'Ex.: Roteiro e aprovação' })}${A.inp('p', `timeline.${i}.desc`, x.desc, { ph: 'detalhe (opcional)', cls: 'desc-in' })}</div>
          ${A.inp('p', `timeline.${i}.when`, x.when, { ph: 'Ex.: Semana 1' })}
          ${rowActs('p', 'timeline', i, p.timeline.length)}
        </div>`).join('')}
      </div>
      <div class="row-btns">${addBtn('Etapa', 'data-act="add" data-r="p" data-list="timeline" data-kind="stage"')}${!p.timeline.length ? `<button class="add" data-act="tl-suggest">${ICON.list}Usar sugestão de etapas</button>` : ''}</div>`)}`;
  }

  // ---------- 04 Pagamento ----------
  function stepPay(p) {
    const f = fx();
    const methods = S.data.payMethods;
    const sel = E.payIds(p);
    const snap = p.rateSnap;
    const isProj = p.kind === 'project';
    return `<div class="step-h"><span class="ff-kicker">Passo 4 de 6</span><h2 class="ff-h2">Pagamento e condições</h2><p class="hint">Escolha as moedas do PDF, como o cliente pode pagar e as regras do combinado.</p></div>
      ${blk('Moedas no PDF', '', `
        <div class="grid2">
          ${A.field('Moeda principal', A.seg('p', 'currencies.main', p.currencies.main, [['BRL', 'R$ Real'], ['PYG', '₲ Guaraní'], ['USD', 'US$ Dólar']], { small: true }), `É a que aparece grande no PDF. Os preços continuam em ${h(C.CUR[p.base || 'BRL'].name.toLowerCase())} (moeda base, passo 1).`)}
          ${A.field('Mostrar também', `<div class="checks">${['BRL', 'PYG', 'USD'].map((c) => `<label class="chk"><input type="checkbox" data-act-chk="cur" data-c="${c}" ${(p.currencies.show || []).includes(c) ? 'checked' : ''} ${c === p.currencies.main ? 'disabled' : ''}><span>${C.CUR[c].sym} ${C.CUR[c].name}</span></label>`).join('')}</div>`)}
        </div>
        <div class="fxline">
          <span class="dot ${snap ? 'on' : 'live'}"></span>
          <span class="mono">${h(f.label)}</span>
          <span class="ff-meta">${snap ? 'fixado em ' + h(C.fmtDate(new Date(snap.at))) + ' ' + new Date(snap.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'câmbio de hoje · atualiza sozinho'}</span>
          <span class="sp"></span>
          ${snap ? `<button class="ff-btn is-small" data-act="fx-unfix">Usar câmbio de hoje</button>` : `<button class="ff-btn is-small" data-act="fx-fix">Fixar câmbio de agora</button>`}
        </div>
        <span class="hint">Ao salvar o PDF o câmbio é fixado sozinho, para a proposta não mudar de valor depois. Arredondamento e casa de câmbio ficam na aba Câmbio.</span>`)}
      ${blk('Formas de pagamento', `${sel.length} de ${methods.length}`, `${autoNote(!Array.isArray(p.payMethodIds), 'as formas', 'pm-auto')}<div class="rows chk-rows">${methods.map((m) => `<label class="row r-chk ${sel.includes(m.id) ? 'on' : ''}"><input type="checkbox" data-act-chk="pm" data-id="${m.id}" ${sel.includes(m.id) ? 'checked' : ''}><b>${h(m.name)}</b><span class="muted">${h(m.detail || '')}</span></label>`).join('')}</div>
        <div class="row-btns"><button class="ff-btn is-small is-quiet" data-act="go" data-view="company" data-sec="pay">${ICON.edit}Editar formas de pagamento</button></div>`)}
      ${blk('Condição de pagamento', isProj ? 'com % calcula os valores' : 'texto livre', `<div class="rows">
        ${p.payParts.length ? `<div class="row r-part head"><span>%</span><span>Quando / como</span><span class="r">${isProj ? 'Valor' : ''}</span><span></span></div>` : ''}
        ${p.payParts.map((x, i) => `<div class="row r-part">
          <div class="affix">${A.inp('p', `payParts.${i}.pct`, x.pct, { num: true, ph: '—', label: 'Porcentagem' })}<span class="suf">%</span></div>
          ${A.inp('p', `payParts.${i}.label`, x.label, { ph: 'Ex.: na aprovação da proposta' })}
          <span class="rt mono" data-calc="part:${i}"></span>
          ${rowActs('p', 'payParts', i, p.payParts.length)}
        </div>`).join('')}
      </div>
      <div class="row-btns">${addBtn('Parcela', 'data-act="add" data-r="p" data-list="payParts" data-kind="part"')}
        <span class="ff-meta">Prontos:</span>
        <button class="ff-btn is-small is-quiet" data-act="parts" data-v="50/50">50% + 50%</button>
        <button class="ff-btn is-small is-quiet" data-act="parts" data-v="1">À vista</button>
        <button class="ff-btn is-small is-quiet" data-act="parts" data-v="3x">3 vezes</button>
        <button class="ff-btn is-small is-quiet" data-act="parts" data-v="mensal">Mensal</button>
      </div>
      <span class="hint" data-calc="partsum"></span>
      ${A.field('Observação de pagamento', A.area('p', 'payNote', p.payNote, { rows: 2, ph: 'Ex.: 5% de desconto para pagamento à vista no Pix.' }))}`)}
      ${blk('Condições gerais', 'uma por linha', `${A.area('p', 'terms', p.terms, { rows: 7 })}<div class="row-btns"><button class="ff-btn is-small is-quiet" data-act="text-default" data-k="terms">Restaurar texto padrão</button></div>`)}
      ${blk('Próximos passos', 'uma por linha', `${A.area('p', 'nextSteps', p.nextSteps, { rows: 3, ph: PDF.L[p.lang || 'pt'].steps.join('\n') })}<span class="hint">Vazio = usa os passos padrão mostrados em cinza.</span>`)}`;
  }

  // ---------- 05 Conteúdo do PDF ----------
  function stepLook(p) {
    const tst = S.data.testimonials;
    const ids = E.tstIds(p);
    const works = S.data.company.works || [];
    const wids = E.workIds(p);
    const look = p.look || {};
    const accent = look.accent || A.cfg().pdfAccent;
    const coverUrl = p.coverImage ? A.imgUrl(p.coverImage, () => E.rerenderForm()) : '';
    return `<div class="step-h"><span class="ff-kicker">Passo 5 de 6</span><h2 class="ff-h2">O que vai no PDF</h2><p class="hint">Ligue e desligue seções, mude a ordem e escolha se começam em página nova. A prévia ao lado mostra na hora.</p></div>
      ${blk('Seções', `${p.sections.filter((s) => s.on).length} ligadas`, `<div class="rows secs">
        <div class="row r-sec head"><span></span><span>Seção</span><span>Título no PDF</span><span>Página nova</span><span></span></div>
        ${p.sections.map((s, i) => `<div class="row r-sec ${s.on ? '' : 'off'}">
          <label class="toggle"><input type="checkbox" data-r="p" data-b="sections.${i}.on" ${s.on ? 'checked' : ''}><span class="sw"></span></label>
          <span class="nm">${h(PDF.SECTION_NAMES[s.id])}${secSource(s.id)}</span>
          ${s.id === 'cover' ? '<span class="muted ff-meta">—</span>' : `<input class="input" data-r="p" data-b="titles.${s.id}" value="${h((p.titles || {})[s.id] || '')}" placeholder="${h(defaultTitle(s.id, p))}" aria-label="Título da seção">`}
          ${s.id === 'cover' ? '<span></span>' : `<label class="chk"><input type="checkbox" data-r="p" data-b="sections.${i}.newPage" ${s.newPage ? 'checked' : ''}><span></span></label>`}
          ${rowActs('p', 'sections', i, p.sections.length).replace(/<button class="icon-btn is-danger"[\s\S]*?<\/button>/, '')}
        </div>`).join('')}
      </div><div class="row-btns"><button class="ff-btn is-small is-quiet" data-act="sec-default">Usar como padrão nas próximas</button><button class="ff-btn is-small is-quiet" data-act="sec-reset">Voltar à ordem padrão</button></div>`)}
      ${blk('Capa', '', `<div class="cover-pick">
        <div class="thumb ${coverUrl ? '' : 'empty'}">${coverUrl ? `<img src="${coverUrl}" alt="">` : `${ICON.image}<span>Sem foto</span>`}</div>
        <div><p class="hint" style="margin-top:0">Uma foto de um trabalho seu (ou do cliente) deixa a capa forte. Sem foto, a capa fica só com tipografia.</p>
          <div class="opts" style="margin-bottom:10px">${A.tog('p', 'look.coverInvert', look.coverInvert !== false, 'Capa com o tema oposto ao do documento')}</div>
          <div class="row-btns"><button class="ff-btn is-small" data-act="cover-pick">${ICON.image}${coverUrl ? 'Trocar foto' : 'Escolher foto'}</button>${coverUrl ? '<button class="ff-btn is-small is-quiet" data-act="cover-del">Remover</button>' : ''}</div></div>
      </div>`)}
      ${blk('Trabalhos', `${wids.length} de ${works.length}`, works.length ? `${autoNote(!Array.isArray(p.workIds), 'trabalhos', 'work-auto')}<div class="rows chk-rows">${works.map((w) => { const u = w.image ? A.imgUrl(w.image, () => E.rerenderForm()) : ''; return `<label class="row r-chk r-work ${wids.includes(w.id) ? 'on' : ''}"><input type="checkbox" data-act-chk="work" data-id="${w.id}" ${wids.includes(w.id) ? 'checked' : ''}><span class="wthumb">${u ? `<img src="${u}" alt="">` : ''}</span><b>${h(w.title || 'Sem título')}</b><span class="muted clip">${h(w.client || '')}</span></label>`; }).join('')}</div>
        <div class="row-btns"><button class="ff-btn is-small is-quiet" data-act="go" data-view="company" data-sec="works">${ICON.edit}Editar trabalhos</button></div>` : `<div class="empty-mini">Nenhum trabalho cadastrado. <button class="linkbtn" data-act="go" data-view="company" data-sec="works">Adicionar trabalhos</button> — fotos de projetos seus com link para o vídeo.</div>`)}
      ${blk('Depoimentos', `${ids.length} de ${tst.length}`, tst.length ? `${autoNote(!Array.isArray(p.testimonialIds), 'depoimentos', 'tst-auto')}<div class="rows chk-rows">${tst.map((t) => `<label class="row r-chk ${ids.includes(t.id) ? 'on' : ''}"><input type="checkbox" data-act-chk="tst" data-id="${t.id}" ${ids.includes(t.id) ? 'checked' : ''}><b>${h(t.name)}${t.example ? ' <span class="tagx">exemplo</span>' : ''}</b><span class="muted clip">${h(t.text)}</span></label>`).join('')}</div>
        <div class="row-btns"><button class="ff-btn is-small is-quiet" data-act="go" data-view="testimonials">${ICON.edit}Editar depoimentos</button></div>` : `<div class="empty-mini">Nenhum depoimento ainda. <button class="linkbtn" data-act="go" data-view="testimonials">Adicionar depoimentos</button></div>`)}
      ${blk('Aparência', '', `
        <div class="grid2">
          ${A.field('Fundo', A.seg('p', 'look.theme', look.theme || A.cfg().pdfTheme, [['paper', 'Papel'], ['white', 'Branco'], ['night', 'Noite']], { small: true }), 'Branco gasta menos tinta se for imprimir.')}
          ${A.field('Densidade', A.seg('p', 'look.density', look.density || 'normal', [['normal', 'Normal'], ['compact', 'Compacta']], { small: true }), 'Compacta cabe mais em cada página.')}
        </div>
        ${A.field('Cor de destaque do PDF', `<div class="swatches">${ACCENTS.map((c) => `<button class="sw-c ${c.toLowerCase() === String(accent).toLowerCase() ? 'on' : ''}" data-act="accent" data-v="${c}" style="--c:${c}" title="${c}"></button>`).join('')}<label class="sw-c custom" title="Outra cor"><input type="color" data-act-color value="${h(accent)}"></label><span class="ff-meta">${h(accent)}</span></div>`, 'Usada nos números de seção, no pacote mais escolhido e nos detalhes. Combine com a cor da marca.')}
        <div class="opts">
          ${A.tog('p', 'look.qr', look.qr !== false, 'QR codes (portfólio e aprovar pelo WhatsApp)')}
          ${A.tog('p', 'look.signature', look.signature !== false, 'Linha de assinatura do cliente')}
        </div>`)}`;
  }
  function secSource(id) {
    const m = { about: 'company', clients: 'company', works: 'company', testimonials: 'testimonials' };
    if (!m[id]) return '';
    return ` <button class="linkbtn ff-meta" data-act="go" data-view="${m[id]}" ${id === 'clients' ? 'data-sec="served"' : id === 'about' ? 'data-sec="about"' : id === 'works' ? 'data-sec="works"' : ''}>editar</button>`;
  }
  function defaultTitle(id, p) {
    const T = PDF.L[p.lang || 'pt'];
    return { letter: T.letter, about: T.about + ' ' + (S.data.company.name || ''), scope: T.scope, offer: p.kind === 'packages' ? T.offerPk : T.offerPr, extras: T.extras, timeline: T.timeline, testimonials: T.testimonials, clients: T.clients, payment: T.payment, terms: T.terms, accept: T.accept }[id] || '';
  }

  // ---------- 06 Custos e margem ----------
  function stepCosts(p) {
    const tax = p.taxPct === '' || p.taxPct == null ? A.cfg().taxPct : p.taxPct;
    return `<div class="step-h"><span class="ff-kicker">Passo 6 de 6 · só você vê</span><h2 class="ff-h2">Custos e margem</h2><p class="hint">Nada daqui vai para o PDF. Os custos dos itens vêm do catálogo (dá para mudar aqui); some outros gastos deste trabalho e veja quanto sobra.${p.kind === 'packages' ? ' Nos pacotes, tudo é calculado por período de cobrança (ex.: por mês).' : ''}</p></div>
      ${itemCostsBlock(p)}
      ${blk('Outros custos', 'valem para todos os pacotes', `<div class="rows">
        ${p.costs.length ? `<div class="row r-cost head"><span>Custo</span><span>Valor</span><span></span></div>` : ''}
        ${p.costs.map((x, i) => `<div class="row r-cost">${A.inp('p', `costs.${i}.name`, x.name, { ph: 'Ex.: Freelancer de áudio, combustível, locação' })}${A.moneyInp('p', `costs.${i}.value`, x.value)}${rowActs('p', 'costs', i, p.costs.length)}</div>`).join('')}
      </div><div class="row-btns">${addBtn('Custo', 'data-act="add" data-r="p" data-list="costs" data-kind="cost"')}${!p.costs.length ? `<button class="add" data-act="cost-suggest">${ICON.list}Usar lista sugerida</button>` : ''}</div>
      <div class="grid3">
        ${A.field('Impostos e taxas', `<div class="affix">${A.inp('p', 'taxPct', tax, { num: true, ph: '0', label: 'Impostos' })}<span class="suf">% do preço</span></div>`)}
        ${A.field('Margem que você quer', `<div class="affix">${A.inp('p', 'targetMargin', p.targetMargin == null ? 40 : p.targetMargin, { num: true, label: 'Margem desejada' })}<span class="suf">%</span></div>`)}
      </div>`)}
      ${blk('Resultado', '', '<div data-calc="margin"></div>')}
      ${blk('Anotações', 'só para você', `<div class="grid2">${A.field('Retomar contato em', `<input type="date" class="input" data-r="p" data-b="followUp" value="${h(p.followUp || '')}" aria-label="Retomar contato">`, 'Aparece no Início no dia.')}</div>${A.field('Notas', A.area('p', 'notes', p.notes, { rows: 4, ph: 'O que o cliente falou, objeções, ideias…' }))}`)}`;
  }

  function itemCostsBlock(p) {
    const row = (path, name, qty, cost, extra) => `<div class="row r-icost"><span class="nm">${h(name || '—')}</span><span class="mono muted">${h(qty === '' || qty == null ? '1' : C.fmtNum(C.n0(qty), C.n0(qty) % 1 ? 1 : 0))}×</span>${A.moneyInp('p', path, cost, { ph: '—', label: 'Custo unitário' })}<span class="rt mono muted">${extra || ''}</span></div>`;
    let inner = '';
    if (p.kind === 'packages') {
      inner = p.packages.map((pk, i) => (pk.items || []).filter((it) => it.text).length ? `<div class="icost-g"><div class="ff-kicker">${h(pk.name || 'Pacote ' + (i + 1))}<span class="mono" data-calc="pkcost:${i}"></span></div>
        ${(pk.items || []).map((it, j) => (it.text ? row(`packages.${i}.items.${j}.cost`, it.text, it.qty, it.cost, h(C.FREQS[it.freq || 'month'].pt)) : '')).join('')}</div>` : '').join('');
    } else {
      inner = p.groups.map((g, gi) => g.items.some((it) => it.name) ? `<div class="icost-g"><div class="ff-kicker">${h(g.title || 'Tópico ' + (gi + 1))}</div>
        ${g.items.map((it, j) => (it.name ? row(`groups.${gi}.items.${j}.cost`, it.name, it.qty, it.cost, it.unit ? '/' + h(it.unit) : '') : '')).join('')}</div>` : '').join('');
    }
    if (!inner) return '';
    return blk('Custo dos itens', 'custo por unidade', `<div class="rows icost">${inner}</div><span class="hint">Itens que vieram do catálogo já trazem o custo. Cadastre os custos em Catálogo → Serviços para não digitar toda vez.</span>`);
  }
  function marginHtml(p) {
    const tax = C.n0(p.taxPct === '' || p.taxPct == null ? A.cfg().taxPct : p.taxPct) / 100;
    const tgt = C.n0(p.targetMargin == null ? 40 : p.targetMargin) / 100;
    const rows = p.kind === 'packages'
      ? p.packages.map((pk) => ({ name: (pk.name || 'Pacote') + ((C.PERIODS[pk.period] || {}).months ? ' ' + C.PERIODS[pk.period].short.pt : ''), price: C.packagePrice(pk), cost: C.costFor(p, pk) }))
      : [{ name: 'Projeto', price: C.projectTotals(p).total, cost: C.costFor(p) }];
    const sugs = rows.map((r) => (tgt + tax < 0.98 && r.cost ? r.cost / (1 - tgt - tax) : 0));
    const step = { BRL: 10, USD: 5, PYG: 10000 }[p.base || 'BRL'];
    return `<div class="mtable">
      <div class="mgrow head"><span></span><span>Preço</span><span>Custos</span><span>Impostos</span><span>Sobra</span><span>Margem</span></div>
      ${rows.map((r) => {
        const cost = r.cost;
        const tx = r.price * tax;
        const profit = r.price - cost - tx;
        const m = r.price ? profit / r.price : 0;
        const low = r.price && m < tgt;
        return `<div class="mgrow"><span>${h(r.name)}</span><span class="mono">${A.money(r.price)}</span><span class="mono">${A.money(cost)}</span><span class="mono">${A.money(tx)}</span><span class="mono ${profit < 0 ? 'accent' : ''}">${A.money(profit)}</span><span class="mono ${low ? 'accent' : 'ok'}">${r.price ? C.fmtNum(m * 100, 0) + '%' : '—'}</span></div>`;
      }).join('')}
    </div>
    ${sugs.some(Boolean) ? `<div class="suggest"><span class="ff-kicker">Preço para ${C.fmtNum(tgt * 100, 0)}% de margem</span><div class="sugs">${rows.map((r, i) => (sugs[i] ? `<span><i>${h(r.name)}</i><b class="mono">${A.money(C.roundTo(sugs[i], { step, dir: 'up' }))}</b></span>` : '')).join('')}</div></div>` : `<p class="hint">Lance seus custos para ver a margem e um preço sugerido.</p>`}`;
  }

  // ---------- atualizações ao vivo ----------
  function calcFor(key, p) {
    const [kind, ...rest] = key.split(':');
    const arg = rest.join(':');
    if (kind === 'conv') {
      const [r, path] = [arg.split(':')[0], arg.split(':').slice(1).join(':')];
      const v = C.n0(A.getPath(A.root(r), path));
      const c = r === 'p' ? altCur() : ['PYG', 'USD'];
      return v && c.length ? '= ' + h(A.altLine(v, r === 'p' ? fx() : A.fxNow(), c)) : '';
    }
    if (kind === 'pksum') {
      const [r, path] = [arg.split(':')[0], arg.split(':').slice(1).join(':')];
      const pk = A.getPath(A.root(r), path);
      const per = C.PERIODS[pk.period] || C.PERIODS.once;
      const v = C.packageItemsSum(pk);
      return `${A.money(v)}${per.months ? per.short.pt : ''}<span class="hint mono">${v ? '= ' + h(A.altLine(v, r === 'p' ? fx() : A.fxNow(), r === 'p' ? altCur() : ['PYG', 'USD'])) : ''}</span>`;
    }
    if (kind === 'term') {
      const [r, path] = [arg.split(':')[0], arg.split(':').slice(1).join(':')];
      const pk = A.getPath(A.root(r), path);
      const c = C.packageContract(pk);
      const pi = C.planInfo(pk);
      return c.term ? `= ${pi.months} ${pi.months === 1 ? 'mês' : 'meses'}${c.price ? ' · total ' + A.money(c.total) : ''}` : 'vazio = sem mínimo';
    }
    if (kind === 'plansplit' || kind === 'partsum') {
      const [r, path] = [arg.split(':')[0], arg.split(':').slice(1).join(':')];
      const pk = A.getPath(A.root(r), path);
      if (!pk) return '';
      C.syncPlan(pk);
      const pi = C.planInfo(pk);
      const cur = r === 'p' ? (p.base || 'BRL') : 'BRL';
      return kind === 'partsum' ? h(A.money(pi.total, cur)) : pi.price ? `= ${pi.inst}× de ${h(A.money(pi.perPay, cur))}` : '';
    }
    if (kind === 'plan') {
      const [r, path] = [arg.split(':')[0], arg.split(':').slice(1).join(':')];
      const pk = A.getPath(A.root(r), path);
      return pk ? E.planSentence(pk, r === 'p' ? (p.base || 'BRL') : 'BRL') : '';
    }
    if (kind === 'row') {
      const [g, i] = arg.split('.').map(Number);
      const it = p.groups[g] && p.groups[g].items[i];
      return it ? A.money(C.itemTotal(it)) : '';
    }
    if (kind === 'grp') {
      const g = p.groups[+arg];
      const t = g ? g.items.reduce((a, it) => a + C.itemTotal(it), 0) : 0;
      return t ? A.money(t) : '';
    }
    if (kind === 'tot') {
      const t = C.projectTotals(p);
      return `${t.discount || t.fees ? `<div class="tr"><span>Subtotal</span><span class="mono">${A.money(t.subtotal)}</span></div>` : ''}
        ${t.discount ? `<div class="tr"><span>Desconto</span><span class="mono">−${A.money(t.discount)}</span></div>` : ''}
        ${t.fees ? `<div class="tr"><span>Adicionais</span><span class="mono">${A.money(t.fees)}</span></div>` : ''}
        <div class="tr big"><span>Total</span><span>${A.money(t.total)}</span></div>
        ${altCur().length ? `<div class="hint mono" style="text-align:right">${h(alt(t.total))}</div>` : ''}`;
    }
    if (kind === 'part') {
      const x = p.payParts[+arg];
      if (!x || p.kind !== 'project' || !C.n0(x.pct)) return '';
      return A.money(C.projectTotals(p).total * C.n0(x.pct) / 100);
    }
    if (kind === 'partsum') {
      const s = p.payParts.reduce((a, x) => a + C.n0(x.pct), 0);
      if (!s) return '';
      return Math.abs(s - 100) < 0.01 ? 'As parcelas somam 100%.' : `<span class="accent">As parcelas somam ${C.fmtNum(s, s % 1 ? 1 : 0)}% — confira.</span>`;
    }
    if (kind === 'imargin') { const x = S.data.catalog.items[+arg]; if (!x || !C.n0(x.price) || !C.n0(x.cost)) return ''; const m = (C.n0(x.price) - C.n0(x.cost)) / C.n0(x.price); return `<span class="${m < 0.3 ? 'accent' : ''}">margem ${C.fmtNum(m * 100, 0)}%</span>`; }
    if (kind === 'vsum') return A.vsumHtml ? A.vsumHtml(p) : '';
    if (kind === 'tags') {
      if (p.isTemplate) return '';
      const miss = PDF.missingTags(p, S.data);
      if (!miss.length) return '';
      const field = { empresa: '“Empresa ou cliente”', contato: '“Falar com”' };
      return `<div class="tagwarn" role="alert"><span class="dot alert"></span><div><b>${miss.map((k) => `[${k}]`).join(' e ')} ${miss.length > 1 ? 'estão' : 'está'} nos textos, mas ${miss.map((k) => field[k]).join(' e ')} ${miss.length > 1 ? 'estão vazios' : 'está vazio'}.</b><span>No PDF ${miss.length > 1 ? 'elas ficariam' : 'ela ficaria'} escrita${miss.length > 1 ? 's' : ''} assim, entre colchetes.</span></div>${S.step !== 0 ? '<button class="ff-btn is-small" data-act="step" data-i="0">Preencher cliente</button>' : ''}</div>`;
    }
    if (kind === 'valid') { const d = A.daysLeft(p); return `até ${h(C.fmtDate(A.validUntil(p)))}${d < 0 ? ' <span class="accent">· vencida</span>' : ''}`; }
    if (kind === 'margin') return marginHtml(p);
    if (kind === 'pkcost') { const pk = p.packages[+arg]; const c = pk ? C.packageItemsCost(pk) : 0; return c ? ' · ' + A.money(c) + ((C.PERIODS[pk.period] || {}).months ? C.PERIODS[pk.period].short.pt : '') : ''; }
    return '';
  }
  E.calcFor = calcFor;
  E.live = function (noPreview) {
    const p = P();
    if (!p || S.view !== 'edit') return;
    A.ctxCur = p.base || 'BRL';
    $$('#view-edit [data-calc]').forEach((el) => { const v = calcFor(el.dataset.calc, p); if (el.innerHTML !== v) el.innerHTML = v; });
    updateStepMetas();
    renderBand();
    if (!noPreview) E.preview();
  };

  function renderBand() {
    const p = P();
    const el = $('#ed-band');
    if (!el || !p) return;
    let main = '', sub = '', label = 'Total';
    const f = fx();
    if (p.kind === 'packages') {
      label = p.packages.length > 1 ? `${p.packages.length} pacotes` : 'Pacote';
      main = p.packages.map((pk) => { const per = C.PERIODS[pk.period] || C.PERIODS.once; return `<span class="bp ${pk.featured ? 'feat' : ''}"><i>${h(pk.name || '—')}</i>${A.money(C.packagePrice(pk))}<small>${h(per.months ? per.short.pt : '')}</small></span>`; }).join('');
      const pk = p.packages.find((x) => x.featured) || p.packages[0];
      sub = pk ? `${h(pk.name || '')}: ${h(alt(C.packagePrice(pk)) || '')}` : '';
    } else {
      const t = C.projectTotals(p).total;
      main = `<span class="bp single">${A.money(t)}</span>`;
      sub = h(alt(t));
    }
    const fpk = p.kind === 'packages' ? (p.packages.find((x) => x.featured) || p.packages[0]) : null;
    const cost = C.costFor(p, fpk);
    let mg = '';
    if (cost) {
      const price = p.kind === 'project' ? C.projectTotals(p).total : C.packagePrice(fpk || {});
      const tax = C.n0(p.taxPct === '' || p.taxPct == null ? A.cfg().taxPct : p.taxPct) / 100;
      const m = price ? (price - cost - price * tax) / price : 0;
      mg = `<button class="bmargin" data-act="step" data-i="5" title="Margem estimada">margem <b>${price ? C.fmtNum(m * 100, 0) + '%' : '—'}</b></button>`;
    }
    el.innerHTML = `<div class="bl"><span class="ff-kicker">${h(label)}</span><div class="bv">${main}</div><span class="bsub mono">${sub}${p.rateSnap ? ' · câmbio fixo' : ''}</span></div>${mg}
      <span class="sp"></span>
      <button class="ff-btn is-quiet band-btn" data-act="msg" title="Texto pronto para mandar com o PDF">${ICON.chat}<span class="lbl">Mensagem</span></button>
      <button class="ff-btn band-btn" data-act="pdf-view" title="Gerar e abrir o PDF real">${ICON.eye}<span class="lbl">Ver PDF</span></button>
      ${p.isTemplate ? '' : `<button class="ff-btn is-accent" data-act="pdf-save" title="Ctrl+P">${ICON.pdf}Salvar PDF</button>`}`;
  }

  // ---------- prévia ----------
  let pvT = null, pvScale = 1;
  const STEP_OF = { works: 4, cover: 0, letter: 0, scope: 0, offer: 1, extras: 2, timeline: 2, payment: 3, terms: 3, accept: 3, about: 4, testimonials: 4, clients: 4 };
  function setupPreview() {
    const wrap = $('#pv-wrap');
    const fr = $('#pv-frame');
    const fit = () => {
      if (!wrap || !wrap.clientWidth) return;
      pvScale = Math.min(1.2, (wrap.clientWidth - 8) / 860);
      fr.style.transform = `scale(${pvScale})`;
      fr.style.height = Math.ceil(wrap.clientHeight / pvScale) + 'px';
    };
    new ResizeObserver(fit).observe(wrap);
    fit();
    fr.addEventListener('load', () => {
      const doc = fr.contentDocument;
      if (!doc) return;
      const st = doc.createElement('style');
      st.textContent = 'section.sec,.cover{cursor:pointer;transition:outline-color .11s}section.sec:hover,.cover:hover{outline:1.5px dashed #c2311e;outline-offset:6px}.cover:hover{outline-offset:-10px}';
      doc.head.appendChild(st);
      doc.addEventListener('click', (e) => {
        const s = e.target.closest('section.sec,.cover');
        if (!s) return;
        const id = s.classList.contains('cover') ? 'cover' : (Array.from(s.classList).find((c) => c.startsWith('s-')) || '').slice(2);
        if (id === 'about' || id === 'clients') { S.sel.company = id === 'clients' ? 'served' : 'about'; A.toast('Esta seção vem da aba Empresa. Mudanças lá valem para todas as propostas.', '', { label: 'Abrir Empresa', run: () => A.go('company') }); }
        if (id === 'testimonials') { if (S.step !== 4) { S.step = 4; E.rerenderForm(); } return; }
        if (STEP_OF[id] != null && STEP_OF[id] !== S.step) { pvScroll = fr.contentWindow.scrollY; S.step = STEP_OF[id]; E.rerenderForm(); $('#ed-form').scrollTop = 0; }
      });
      const tgt = pvTarget && doc.querySelector(pvTarget);
      if (tgt) { const sh = tgt.closest('.sheet') || tgt; fr.contentWindow.scrollTo(0, Math.max(0, (tgt.classList.contains('cover') ? sh.offsetTop : tgt.getBoundingClientRect().top + fr.contentWindow.scrollY) - 24)); }
      else if (pvScroll != null) fr.contentWindow.scrollTo(0, pvScroll);
      pvTarget = null; pvScroll = null;
    });
  }
  let pvScroll = null, pvTarget = null;
  const STEP_SEC = ['.cover', '.s-offer', '.s-extras,.s-timeline', '.s-payment,.s-terms', null, null];
  E.goStep = function (i) {
    if (i < 0 || i >= STEPS.length) return;
    S.step = i;
    pvTarget = STEP_SEC[i];
    E.rerenderForm();
    $('#ed-form').scrollTop = 0;
  };
  E.buildHtml = function (p, forPdf) {
    const missing = [];
    const img = forPdf ? null : (id) => { const u = A.imgUrl(id, () => E.preview()); if (!u) missing.push(id); return u || ''; };
    return PDF.build({ p, data: S.data, fx: A.fxFor(p), img, preview: !forPdf });
  };
  E.preview = function (now) {
    clearTimeout(pvT);
    const run = () => {
      const p = P();
      const fr = $('#pv-frame');
      if (!p || !fr || A.cfg().previewOpen === false || S.view !== 'edit') return;
      const out = E.buildHtml(p, false);
      try { pvScroll = fr.contentWindow ? fr.contentWindow.scrollY : null; } catch (e) { pvScroll = null; }
      fr.srcdoc = out.html;
      const m = $('#pv-meta'); if (m) m.textContent = `${out.sheets} folha${out.sheets === 1 ? '' : 's'}${out.sheets ? ' · aprox.' : ''}`;
    };
    if (now) run(); else pvT = setTimeout(run, 380);
  };

  // ---------- PDF ----------
  function fileName(p) {
    const tpl = A.cfg().fileName || 'Proposta {N} - {CLIENTE}';
    return tpl.replace('{N}', p.number || '').replace('{CLIENTE}', A.clientLabel(p)).replace('{TITULO}', p.title || '').replace('{DATA}', p.date || '').replace(/\s+-\s*$/, '').trim() + '.pdf';
  }
  E.savePdf = async function (preview) {
    const p = P();
    if (!p) return;
    if (p.isTemplate && !preview) return E.savePdf(true);
    const warn = [];
    if (!(p.clientName || p.clientId)) warn.push('sem nome de cliente');
    PDF.missingTags(p, S.data).forEach((k) => warn.push(`[${k}] sem nome para trocar`));
    if (p.kind === 'packages' && p.packages.some((x) => !C.packagePrice(x))) warn.push('pacote sem preço');
    if (p.kind === 'project' && !C.projectTotals(p).total) warn.push('total zerado');
    if (warn.length && !preview) {
      const ok = await A.confirm('Gerar mesmo assim?', `A proposta está com: <b>${h(warn.join(', '))}</b>.`, 'Gerar PDF');
      if (!ok) return;
    }
    if (!preview && !p.rateSnap) p.rateSnap = A.fxNow();
    const out = E.buildHtml(p, true);
    A.toast(preview ? 'Gerando a prévia…' : 'Gerando o PDF…');
    try {
      const r = await A.api.pdf(out.html, fileName(p), { preview, folder: A.cfg().pdfFolder });
      if (!r) { if (!preview && !A.api.isElectron) return; if (!preview) { A.persist(); E.rerenderForm(); } return; }
      if (preview) return A.toast(`Prévia aberta · ${r.pages} página${r.pages === 1 ? '' : 's'}.`, 'ok');
      if (r.folder) A.cfg().pdfFolder = r.folder;
      p.pdfAt = Date.now(); p.pdfPath = r.path;
      A.recordVersion(p, r.path);
      const wasDraft = p.status === 'draft' && !p.isTemplate;
      if (wasDraft) { p.status = 'sent'; p.sentAt = Date.now(); p.statusAt = Date.now(); (p.statusLog || (p.statusLog = [])).push({ s: 'sent', at: Date.now(), ver: p.ver }); }
      p.updatedAt = Date.now();
      A.persist();
      E.rerenderForm();
      A.toast(`PDF da v${p.ver} salvo · ${r.pages} página${r.pages === 1 ? '' : 's'}${wasDraft ? ' · marcado como Enviado' : ''}. A versão ficou guardada.`, 'ok', { label: 'Mostrar na pasta', run: () => A.api.showFile(r.path) });
    } catch (e) {
      A.toast('Não consegui gerar o PDF: ' + e.message, 'err');
    }
  };

  // ---------- mensagem para o cliente ----------
  function messageText(p) {
    const lang = p.lang || 'pt';
    const f = fx();
    const curs = altCur();
    const val = (v) => A.money(v) + (curs.length && v ? ` (≈ ${A.altLine(v, f, curs)})` : '');
    const names = PDF.tagNames(p, S.data);
    const first = names.contato.split(' ')[0];
    p = Object.assign({}, p, { title: PDF.fillText(p.title, names) });
    const co = S.data.company.name || 'Viva Films';
    const vu = C.fmtDate(A.validUntil(p), lang);
    let lines = [];
    if (p.kind === 'packages') lines = p.packages.map((pk) => { const per = C.PERIODS[pk.period] || C.PERIODS.once; return `• ${pk.name}: ${val(C.packagePrice(pk))}${per.months ? (lang === 'es' ? per.short.es : per.short.pt) : ''}`; });
    else lines = [(lang === 'es' ? 'Inversión: ' : 'Investimento: ') + val(C.projectTotals(p).total)];
    if (lang === 'es') return `¡Hola${first ? ', ' + first : ''}! Te envío la propuesta ${p.number} de ${co}${p.title ? ' para ' + p.title : ''}.\n\n${lines.join('\n')}\n\nVálida hasta ${vu}. Cualquier duda, estoy a disposición.`;
    return `Olá${first ? ', ' + first : ''}! Segue a proposta ${p.number} da ${co}${p.title ? ' para ' + p.title : ''}.\n\n${lines.join('\n')}\n\nVálida até ${vu}. Qualquer dúvida, estou à disposição.`;
  }
  A.copyText = async function (t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    }
  };
  async function showMessage() {
    const p = P();
    const txt = messageText(p);
    const cl = A.clientOf(p);
    const phone = cl && String(cl.phone || '').replace(/\D/g, '');
    const r = await A.modal('Mensagem para o cliente', `<p class="hint" style="margin-top:0">Texto pronto para mandar junto com o PDF. Dá para editar antes de copiar.</p><textarea class="input" id="msg-tx" rows="10">${h(txt)}</textarea>`,
      [{ id: 'no', label: 'Fechar', cls: 'is-quiet' }].concat(phone ? [{ id: 'wa', label: 'Abrir no WhatsApp' }] : []).concat([{ id: 'ok', label: 'Copiar texto', cls: 'is-primary' }]), { wide: true });
    if (!r || r.id === 'no') return;
    const t = r.root.querySelector('#msg-tx').value;
    if (r.id === 'ok') { await A.copyText(t); A.toast('Mensagem copiada.', 'ok'); }
    if (r.id === 'wa') A.api.openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(t)}`);
  }

  // ---------- ações ----------
  E.act = async function (act, b, e) {
    const p = P();
    if (p && E.isLocked() && act && !E.LOCK_OK.has(act) && b.closest('#view-edit')) { A.lockedToast(); return true; }
    switch (act) {
      case 'go-tpls': S.sel.catalogTab = 'templates'; A.go('catalog'); return true;
      case 'tpl-use': A.newProposal(null, b.dataset.id); return true;
      case 'status-menu': A.statusMenu(b, p); return true;
      case 'ver-hist': A.showHistory(p); return true;
      case 'ver-edit': A.startNewVersion(p); return true;
      case 'ver-discard': A.discardVersion(p); return true;
      case 'translate': A.translateProposal(p); return true;
      case 'work-auto': p.workIds = null; A.persist(); E.rerenderForm(); return true;
      case 'step': E.goStep(+b.dataset.i); return true;
      case 'kind': {
        const v = b.dataset.v;
        if (v === p.kind) return true;
        p.kind = v; seedKind(p);
        if (v === 'project' && p.showItemPrices == null) p.showItemPrices = true;
        A.persist(); E.rerenderForm();
        A.toast(v === 'packages' ? 'Agora é por pacotes. Os itens do projeto avulso continuam guardados.' : 'Agora é projeto avulso. Os pacotes continuam guardados.');
        return true;
      }
      case 'pv-toggle': case 'pv-close': {
        const ed = $('#view-edit .ed');
        if (innerWidth <= 1040) { const on = act === 'pv-toggle' && !ed.classList.contains('pv-over'); ed.classList.toggle('pv-over', on); if (on) { A.cfg().previewOpen = true; ed.classList.remove('no-prev'); E.preview(true); } return true; }
        A.cfg().previewOpen = act === 'pv-close' ? false : A.cfg().previewOpen === false; A.persist(); E.render(); return true;
      }
      case 'pdf-save': E.savePdf(false); return true;
      case 'pdf-view': E.savePdf(true); return true;
      case 'msg': showMessage(); return true;
      case 'client-save': {
        const c = { id: A.uid(), company: p.clientName, name: p.contactName || '', phone: '', email: '', city: '', doc: '', notes: '', createdAt: Date.now() };
        S.data.clients.unshift(c); p.clientId = c.id; A.persist(); E.rerenderForm(); A.toast('Cliente salvo na agenda.', 'ok'); return true;
      }
      case 'client-unlink': p.clientId = ''; A.persist(); E.rerenderForm(); return true;
      case 'client-open': S.sel.clients = b.dataset.id; A.go('clients'); return true;
      case 'text-default': {
        const k = b.dataset.k; const tx = S.data.texts[p.lang] || S.data.texts.pt;
        p[k] = tx[k] || ''; A.persist(); E.rerenderForm(); A.undoToast('Texto padrão aplicado.'); return true;
      }
      case 'tl-suggest': {
        const es = p.lang === 'es';
        p.timeline = (es ? [['Reunión de briefing', 'Semana 1'], ['Guion y planificación', 'Semana 1'], ['Grabación', 'Semana 2'], ['Edición y primera versión', 'Semana 3'], ['Ajustes y entrega final', 'Semana 4']] : [['Reunião de briefing', 'Semana 1'], ['Roteiro e planejamento', 'Semana 1'], ['Captação', 'Semana 2'], ['Edição e primeira versão', 'Semana 3'], ['Ajustes e entrega final', 'Semana 4']]).map(([stage, when]) => ({ id: A.uid(), stage, when, desc: '' }));
        A.persist(); E.rerenderForm(); return true;
      }
      case 'cost-suggest': p.costs = ['Equipe / freelancers', 'Locação de equipamento', 'Transporte e combustível', 'Alimentação', 'Trilha / banco de imagens'].map((name) => ({ id: A.uid(), name, value: '' })); A.persist(); E.rerenderForm(); return true;
      case 'parts': {
        const v = b.dataset.v; const es = p.lang === 'es';
        const mk = (pct, label) => ({ id: A.uid(), pct, label });
        if (v === '50/50') p.payParts = [mk(50, es ? 'al aprobar la propuesta' : 'na aprovação da proposta'), mk(50, es ? 'en la entrega final' : 'na entrega final')];
        if (v === '1') p.payParts = [mk(100, es ? 'al contado, al aprobar' : 'à vista, na aprovação')];
        if (v === '3x') p.payParts = [mk(40, es ? 'al aprobar' : 'na aprovação'), mk(30, es ? 'en la grabación' : 'na captação'), mk(30, es ? 'en la entrega' : 'na entrega')];
        if (v === 'mensal') p.payParts = [mk('', es ? 'Primera cuota al firmar el contrato' : 'Primeira mensalidade na assinatura do contrato'), mk('', es ? 'Demás cuotas hasta el día 10 de cada mes' : 'Demais mensalidades até o dia 10 de cada mês')];
        A.persist(); E.rerenderForm(); return true;
      }
      case 'pm-auto': p.payMethodIds = null; A.persist(); E.rerenderForm(); return true;
      case 'tst-auto': p.testimonialIds = null; A.persist(); E.rerenderForm(); return true;
      case 'fx-fix': p.rateSnap = A.fxNow(); A.persist(); E.rerenderForm(); A.toast('Câmbio fixado nesta proposta.', 'ok'); return true;
      case 'fx-unfix': p.rateSnap = null; A.persist(); E.rerenderForm(); A.toast('Usando o câmbio de hoje.'); return true;
      case 'accent': p.look.accent = b.dataset.v; A.persist(); E.rerenderForm(); return true;
      case 'cover-pick': { const im = await A.pickImage(); if (im) { p.coverImage = im.id; A.persist(); E.rerenderForm(); } return true; }
      case 'cover-del': p.coverImage = ''; A.persist(); E.rerenderForm(); return true;
      case 'sec-default': A.cfg().sections = A.clone(p.sections); A.persist(); A.toast('Ordem e seções salvas como padrão.', 'ok'); return true;
      case 'sec-reset': p.sections = A.clone(PDF.DEFAULT_SECTIONS); A.persist(); E.rerenderForm(); A.undoToast('Seções na ordem padrão.'); return true;
      case 'pk-lib': {
        const lib = S.data.catalog.packages;
        if (!lib.length) { A.toast('O catálogo ainda não tem pacotes. Use ⋯ num pacote para salvar.'); return true; }
        A.menu(b, [{ kicker: 'Pacotes do catálogo' }].concat(lib.map((pk) => ({ label: pk.name || 'Sem nome', meta: (C.packagePrice(pk) ? A.money(C.packagePrice(pk), 'BRL') : '') + ' · ' + (pk.items || []).length + ' entregas', run: () => { p.packages.push(pkgIn(pk, p.base)); A.persist(); E.rerenderForm(); } }))));
        return true;
      }
      case 'pk-presets': {
        const r = b.dataset.r, pk = A.getPath(A.root(r), b.dataset.base);
        if (!pk) return true;
        A.menu(b, [{ kicker: 'Preenche duração e pagamento' }].concat(PLAN_PRESETS.map(([k, n, v]) => ({ label: n, run: () => { const before = E.planSnap(pk); Object.assign(pk, v); C.syncPlan(pk); E.planChanged(pk, before, r, n); } }))));
        return true;
      }
      case 'pk-part-add': {
        const r = b.dataset.r, pk = A.getPath(A.root(r), b.dataset.base);
        if (!pk) return true;
        pk.parts = pk.parts || [];
        pk.parts.push({ id: A.uid(), when: pk.parts.length ? '' : 'na assinatura', value: '' });
        C.syncPlan(pk); A.persist(); A.rerender();
        const ins = $$(`[data-b^="${b.dataset.base}.parts."][data-b$=".when"]`); if (ins.length) ins[ins.length - 1].focus();
        return true;
      }
      case 'pk-part-del': {
        const r = b.dataset.r, pk = A.getPath(A.root(r), b.dataset.base);
        if (!pk) return true;
        pk.parts.splice(+b.dataset.i, 1); C.syncPlan(pk); A.persist(); A.rerender();
        return true;
      }
      case 'pk-part-even': {
        const r = b.dataset.r, pk = A.getPath(A.root(r), b.dataset.base);
        if (!pk || !pk.parts.length) return true;
        const tot = pk.parts.reduce((a, x) => a + C.n0(x.value), 0);
        const each = Math.floor(tot / pk.parts.length * 100) / 100;
        pk.parts.forEach((x, i) => { x.value = i === pk.parts.length - 1 ? Math.round((tot - each * (pk.parts.length - 1)) * 100) / 100 : each; });
        C.syncPlan(pk); A.persist(); A.rerender(); A.undoToast('Total dividido por igual entre as parcelas.');
        return true;
      }
      case 'pk-more': {
        const r = b.dataset.r, list = b.dataset.list, i = +b.dataset.i;
        const arr = A.getPath(A.root(r), list);
        const pk = arr[i];
        A.menu(b, [
          { label: 'Duplicar pacote', icon: ICON.copy, run: () => { const c = reId(A.clone(pk)); c.name = (pk.name || 'Pacote') + ' (cópia)'; c.featured = false; arr.splice(i + 1, 0, c); A.persist(); A.rerender(); } },
          r === 'p' ? { label: 'Salvar no catálogo', icon: ICON.book, meta: 'reusar depois', run: () => { const c = reId(A.clone(pk)); c.featured = false; pkgConv(c, P().base || 'BRL', 'BRL'); S.data.catalog.packages.push(c); A.persist(); A.toast(`“${pk.name || 'Pacote'}” salvo no catálogo.`, 'ok'); } } : null,
          { label: 'Limpar entregas', icon: ICON.x, run: () => { pk.items = []; A.persist(); A.rerender(); A.undoToast('Entregas removidas.'); } },
        ].filter(Boolean));
        return true;
      }
      case 'ed-more': {
        A.menu(b, [
          p.isTemplate ? { label: 'Duplicar modelo', icon: ICON.copy, run: () => A.duplicateTemplate(p.id) } : { label: 'Duplicar proposta', icon: ICON.copy, run: () => { A.newProposal(null, p.id); A.toast('Cópia criada.', 'ok'); } },
          p.isTemplate ? { label: 'Usar este modelo', icon: ICON.right, meta: 'novo orçamento', run: () => A.newProposal(null, p.id) } : { label: 'Criar modelo a partir deste', icon: ICON.layers, meta: 'vai para o Catálogo', run: () => A.templateFrom(p.id) },
          p.isTemplate ? null : { label: 'Histórico de versões', icon: ICON.list, meta: `v${p.ver || 1}`, run: () => A.showHistory(p) },
          p.isTemplate ? null : { label: 'Mostrar PDF na pasta', icon: ICON.folder, disabled: !p.pdfPath, run: () => A.api.showFile(p.pdfPath) },
          '-',
          { label: p.isTemplate ? 'Excluir modelo' : 'Excluir proposta', icon: ICON.trash, run: () => A.deleteProposal(p.id) },
        ].filter(Boolean));
        return true;
      }
    }
    return false;
  };

  // checkboxes especiais (moedas, formas de pagamento, depoimentos)
  E.chk = function (el) {
    const p = P();
    const k = el.dataset.actChk;
    if (k === 'cur') {
      const s = new Set(p.currencies.show || []);
      if (el.checked) s.add(el.dataset.c); else s.delete(el.dataset.c);
      s.add(p.currencies.main);
      p.currencies.show = ['BRL', 'PYG', 'USD'].filter((c) => s.has(c));
    }
    if (k === 'pm') {
      const s = new Set(E.payIds(p));
      if (el.checked) s.add(el.dataset.id); else s.delete(el.dataset.id);
      p.payMethodIds = S.data.payMethods.map((m) => m.id).filter((id) => s.has(id));
    }
    if (k === 'work') {
      const s = new Set(E.workIds(p));
      if (el.checked) s.add(el.dataset.id); else s.delete(el.dataset.id);
      p.workIds = (S.data.company.works || []).map((w) => w.id).filter((id) => s.has(id));
    }
    if (k === 'tst') {
      const s = new Set(E.tstIds(p));
      if (el.checked) s.add(el.dataset.id); else s.delete(el.dataset.id);
      p.testimonialIds = S.data.testimonials.map((t) => t.id).filter((id) => s.has(id));
    }
    A.persist(); E.rerenderForm();
  };

  // chamado depois que um campo [data-b] mudou na proposta
  E.changed = function (path, el, typing) {
    const p = P();
    p.updatedAt = Date.now();
    if (path === 'lang') {
      const prev = el && el.dataset.prev;
      ['intro', 'terms', 'notIncluded', 'payNote'].forEach((k) => {
        const old = S.data.texts[prev] || {};
        const nu = S.data.texts[p.lang] || S.data.texts.pt;
        if (old[k] != null && p[k] === old[k] && nu[k] != null) p[k] = nu[k];
      });
    }
    if (path === 'base') { baseChanged(p, (el && el.dataset.prev) || 'BRL'); return; }
    if (path === 'currencies.main') { const s = new Set(p.currencies.show || []); s.add(p.currencies.main); p.currencies.show = ['BRL', 'PYG', 'USD'].filter((c) => s.has(c)); }
    if (path === 'status') return A.setStatus(p, p.status, el && el.dataset.prev);
    if (path === 'clientName' && el && !typing) {
      const m = S.data.clients.find((c) => (c.company || c.name).toLowerCase() === String(p.clientName).trim().toLowerCase());
      if (m) { p.clientId = m.id; p.clientName = m.company || m.name; if (!p.contactName && m.company) p.contactName = m.name; }
      else if (p.clientId) { const c = A.clientOf(p); if (c && (c.company || c.name) !== p.clientName) p.clientId = ''; }
    }
    if (typing && path === 'clientName' && !p.clientId) {
      const m = S.data.clients.find((c) => (c.company || c.name).toLowerCase() === String(p.clientName).trim().toLowerCase());
      if (m) { p.clientId = m.id; if (!p.contactName && m.company) { p.contactName = m.name; const ci = $('[data-r="p"][data-b="contactName"]'); if (ci) ci.value = m.name; } }
    }
    if (typing) { E.live(); const hd = $('#ed-head .ed-who'); if (hd && (path === 'clientName' || path === 'title')) hd.innerHTML = `${h(A.clientLabel(p))}${p.title ? `<span class="muted"> · ${h(p.title)}</span>` : ''}`; return; }
    E.rerenderForm();
  };

  async function baseChanged(p, from) {
    const to = p.base || 'BRL';
    if (from === to) return;
    const s = new Set(p.currencies.show || []); s.add(to);
    p.currencies.show = ['BRL', 'PYG', 'USD'].filter((c) => s.has(c));
    p.currencies.main = to;
    if (hasValues(p)) {
      const r = await A.modal('Converter os valores já digitados?', `<p style="margin:0;color:var(--ink-2)">A proposta passa a ser em <b>${h(C.CUR[to].name.toLowerCase())} (${h(C.CUR[to].sym)})</b>. Os preços que já estão nela podem ser convertidos pelo câmbio de hoje (<span class="mono">${h(A.fxNow().label)}</span>) ou ficar com os mesmos números.</p>`,
        [{ id: 'keep', label: 'Manter os números', cls: 'is-quiet' }, { id: 'ok', label: `Converter para ${C.CUR[to].sym}`, cls: 'is-primary' }]);
      if (r && r.id === 'ok') { convertProposal(p, from, to); A.toast(`Valores convertidos para ${C.CUR[to].sym}.`, 'ok'); }
    }
    A.persist();
    E.rerenderForm();
  }

  A.setStatus = async function (p, st, prev) {
    if (prev === st) return;
    p.statusAt = Date.now();
    if (st === 'sent' && !p.sentAt) p.sentAt = Date.now();
    if (st === 'sent' && !p.rateSnap) p.rateSnap = A.fxNow();
    if (st === 'draft') { p.sentAt = null; }
    if (st === 'won' && p.kind === 'packages' && p.packages.length > 1) {
      const r = await A.modal('Qual pacote o cliente escolheu?', `<div class="rows chk-rows">${p.packages.map((pk, i) => `<label class="row r-chk"><input type="radio" name="pkc" value="${pk.id}" ${pk.id === p.chosenPackageId || (!p.chosenPackageId && pk.featured) || (!p.chosenPackageId && !p.packages.some((x) => x.featured) && i === 0) ? 'checked' : ''}><b>${h(pk.name || 'Pacote ' + (i + 1))}</b><span class="mono muted">${A.money(C.packagePrice(pk), p.base)}${h((C.PERIODS[pk.period] || {}).months ? C.PERIODS[pk.period].short.pt : '')}</span></label>`).join('')}</div><p class="hint">O contrato já sai com este pacote. Dá para trocar depois.</p>`, [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }, { id: 'ok', label: 'Confirmar', cls: 'is-primary' }]);
      if (!r || r.id !== 'ok') { p.status = prev; A.rerender(); return; }
      const v = r.root.querySelector('input[name=pkc]:checked'); if (v) p.chosenPackageId = v.value;
    } else if (st === 'won' && p.kind === 'packages' && p.packages[0]) p.chosenPackageId = p.packages[0].id;
    if (st === 'won') {
      // o conteúdo aprovado fica guardado: se nunca foi travado, vira uma versão agora
      if (!p.versions.length) A.recordVersion(p, '');
      p.approvedVer = p.locked ? p.ver : p.versions[p.versions.length - 1].n;
    }
    if (st === 'lost') {
      const why = await A.prompt('Por que não fechou?', 'Motivo (opcional, ajuda a entender depois)', p.lostReason || '', 'Salvar');
      if (why != null) p.lostReason = why;
    }
    (p.statusLog || (p.statusLog = [])).push({ s: st, at: Date.now(), ver: p.ver });
    A.persist();
    A.rerender();
    if (S.view !== 'edit') A.renderTabs();
    if (st === 'won') A.toast(`Aprovado (v${p.approvedVer}). Próximo passo: o contrato.`, 'ok', A.contracts ? { label: 'Gerar contrato', run: () => A.contracts.forProposal(p) } : null);
    else A.toast(`Situação: ${A.statusOf(st).name.toLowerCase()}.`);
  };
})();
