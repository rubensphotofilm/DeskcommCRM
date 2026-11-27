/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
/* Precifica Viva — telas, navegação, ligação dos campos e inicialização */
(function () {
  'use strict';
  const A = window.App;
  const C = A.C, PDF = A.PDF, S = A.S, h = A.h, $ = A.$, $$ = A.$$, ICON = A.ICON, E = A.editor;
  const V = A.views;

  const TABS = [
    { id: 'home', name: 'Início', key: '1' },
    { id: 'list', name: 'Orçamentos', key: '2' },
    { id: 'clients', name: 'Clientes', key: '3' },
    { id: 'testimonials', name: 'Depoimentos', key: '4' },
    { id: 'catalog', name: 'Catálogo', key: '5' },
    { id: 'company', name: 'Empresa', key: '6' },
    { id: 'rates', name: 'Câmbio', key: '7' },
    { id: 'settings', name: 'Ajustes', key: '8' },
  ];

  // ---------- raízes dos campos ----------
  A.root = function (r) {
    const d = S.data;
    switch (r) {
      case 'p': return E.cur();
      case 'co': return d.company;
      case 's': return d.settings;
      case 'd': return d;
      case 'tx': return d.texts;
      case 'cat': return d.catalog;
      case 'cl': return d.clients.find((c) => c.id === S.sel.clients);
      case 'ts': return d.testimonials.find((t) => t.id === S.sel.testimonials);
      case 'ct': return A.contracts ? A.contracts.cur() : null;
      case 'kc': return d.contractCfg;
      default: return null;
    }
  };

  // ---------- navegação ----------
  A.go = function (view, opts) {
    opts = opts || {};
    const prev = S.view;
    // saiu do contrato para outra tela: guarda o caminho de volta
    if (A.contracts && prev === 'contract' && view !== 'contract' && !opts.noBack && S.contractId) S.backTo = { id: S.contractId, step: S.ctStep };
    if (view === 'contract') S.backTo = null;
    S.view = view;
    if (view !== 'edit') A.ctxCur = 'BRL';
    $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === 'view-' + view));
    $('#main').classList.toggle('is-edit', view === 'edit' || view === 'contract');
    renderTabs();
    if (view === 'edit') E.render(); else (V[view] || V.home)();
    if (!opts.keepScroll && prev !== view) $('#main').scrollTop = 0;
  };
  A.rerender = function () {
    const sc = $('#main').scrollTop;
    if (S.view === 'edit') E.rerenderForm(); else (V[S.view] || V.home)();
    $('#main').scrollTop = sc;
  };
  function renderTabs() {
    const open = S.data.proposals.filter((p) => !p.isTemplate && (p.status === 'sent' || p.status === 'talk')).length;
    $('#tabs').innerHTML = TABS.map((t) => {
      const on = S.view === t.id || (S.view === 'edit' && t.id === (E.cur() && E.cur().isTemplate ? 'catalog' : 'list')) || (S.view === 'contract' && t.id === 'list');
      return `<button class="tab ${on ? 'is-active' : ''}" data-act="go" data-view="${t.id}" role="tab" aria-selected="${on}" title="${h(t.name)} (Ctrl+${t.key})">${h(t.name)}${t.id === 'list' && open ? `<span class="count">${open}</span>` : ''}</button>`;
    }).join('') + (A.contracts ? A.contracts.backChip() : '');
  }
  A.renderTabs = renderTabs;

  // ---------- ligação dos campos ----------
  function readVal(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.dataset.t === 'num') {
      const raw = el.value.trim();
      if (raw === '') return '';
      const n = C.parseNum(raw);
      return Number.isFinite(n) ? n : '';
    }
    return el.value;
  }
  function apply(el, typing) {
    if (el.dataset.r === 'p' && E.isLocked && E.isLocked()) { A.lockedToast(); E.rerenderForm(); return; }
    if (el.dataset.r === 'ct' && A.contracts && A.contracts.isLocked()) { A.contracts.lockedToast(); A.contracts.rerender(); return; }
    const root = A.root(el.dataset.r);
    if (!root) return;
    const path = el.dataset.b;
    const old = A.getPath(root, path);
    const val = el.hasAttribute('data-seg') ? (el.dataset.v === 'true' ? true : el.dataset.v === 'false' ? false : el.dataset.v) : readVal(el);
    el.dataset.prev = old == null ? '' : String(old);
    // plano do pacote: guarda como era antes para converter o preço se mudar o jeito de pagar
    const pm = String(path).match(/^(.*?packages\.\d+)\.(dur|pay|parcels|splitEvery|parts|price|priceMode|renew)\b/);
    const pkObj = pm ? A.getPath(root, pm[1]) : null;
    const before = pkObj ? E.planSnap(pkObj) : null;
    A.setPath(root, path, val);
    if (pkObj) { C.syncPlan(pkObj); if (!typing && (pm[2] === 'pay' || pm[2] === 'dur')) E.planChanged(pkObj, before, el.dataset.r); }
    A.persist();
    changed(el.dataset.r, path, el, typing);
  }
  function changed(r, path, el, typing) {
    if (S.view === 'edit' && r === 'p') return E.changed(path, el, typing);
    if (S.view === 'contract' && A.contracts) return A.contracts.changed(r, path, el, typing);
    if (r === 'kc') { if (!typing) A.rerender(); return; }
    if (r === 's' && (path === 'theme')) A.applyTheme();
    if (r === 's' && /^(rate|useManual|manual|spreadPct|rounding)/.test(path)) { A.renderRateChip(); }
    if (r === 's' && path === 'autoRefreshMin') A.scheduleAuto();
    if (typing) {
      $$(`[data-mirror="${r}:${path}"]`).forEach((m) => { m.textContent = el.value || m.dataset.empty || ''; });
      if (S.view === 'edit') E.live();
      if (S.view === 'catalog') $$('#view-catalog [data-calc]').forEach((x) => { x.innerHTML = E.calcFor(x.dataset.calc, E.cur() || {}); });
      if (S.view === 'rates') V.ratesLive();
      if (S.view === 'testimonials') V.tsLive();
      return;
    }
    if (r === 's' && /^rate(Source|Branch)/.test(path)) A.refreshRates(path.startsWith('rateBranch') ? path.split('.')[1] : null);
    A.rerender();
  }
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-b]');
    if (!el || el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT') return;
    apply(el, true);
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.actChk) { if (S.view === 'edit') E.chk(t); return; }
    if (t.dataset.actColor != null && t.matches('[data-act-color]')) { const p = E.cur(); if (p) { p.look.accent = t.value; A.persist(); E.rerenderForm(); } return; }
    const el = t.closest('[data-b]');
    if (!el) return;
    if (el.type === 'checkbox' || el.tagName === 'SELECT' || el.type === 'date') { apply(el, false); return; }
    if (el.dataset.client != null) { E.changed('clientName', el, false); return; }
    if (el.dataset.t === 'num') { const v = A.getPath(A.root(el.dataset.r), el.dataset.b); if (v !== '' && v != null) el.value = A.numStr(v); }
  });

  // ---------- listas genéricas ----------
  const NEW = {
    package: () => Object.assign(A.newPackage(''), { items: [A.pkItem(1, '', 'month')] }),
    pkitem: () => A.pkItem(1, '', 'month'),
    group: () => ({ id: A.uid(), title: '', items: [{ id: A.uid(), name: '', desc: '', qty: 1, unit: '', price: '' }] }),
    item: () => ({ id: A.uid(), name: '', desc: '', qty: 1, unit: '', price: '' }),
    extra: () => ({ id: A.uid(), name: '', desc: '', price: '', period: 'once' }),
    stage: () => ({ id: A.uid(), stage: '', when: '', desc: '' }),
    part: () => ({ id: A.uid(), label: '', pct: '' }),
    cost: () => ({ id: A.uid(), name: '', value: '' }),
    fee: () => ({ id: A.uid(), name: '', value: '' }),
    stat: () => ({ value: '', label: '' }),
    diff: () => ({ title: '', text: '' }),
    served: () => ({ id: A.uid(), name: '', logo: '' }),
    link: () => ({ label: '', url: '' }),
    paymethod: () => ({ id: A.uid(), name: '', detail: '', def: true }),
    catitem: () => ({ id: A.uid(), name: '', desc: '', unit: '', price: '', cost: '', cat: S.sel.catCat || '' }),
    work: () => ({ id: A.uid(), title: '', client: '', url: '', desc: '', image: '', def: true }),
  };
  function focusNew(list, idx) {
    setTimeout(() => {
      const all = $$(`[data-b^="${list}.${idx}."]`).filter((x) => x.type !== 'checkbox' && x.dataset.b.split('.').length === list.split('.').length + 2);
      const el = all.find((x) => /\.(text|name|stage|label|title|value)$/.test(x.dataset.b) && x.dataset.t !== 'num') || all[0];
      if (el) { el.focus(); el.scrollIntoView({ block: 'nearest' }); }
    }, 30);
  }
  function listAct(act, b) {
    const root = A.root(b.dataset.r);
    const list = b.dataset.list;
    let arr = A.getPath(root, list);
    if (!Array.isArray(arr)) { A.setPath(root, list, []); arr = A.getPath(root, list); }
    const i = +b.dataset.i;
    if (act === 'add') {
      const it = NEW[b.dataset.kind]();
      if (b.dataset.kind === 'package') it.name = 'Pacote ' + (arr.length + 1);
      arr.push(it);
      A.persist(); A.rerender(); focusNew(list, arr.length - 1);
    }
    if (act === 'del') {
      arr.splice(i, 1);
      A.persist(); A.rerender(); A.undoToast('Removido.');
    }
    if (act === 'mv') {
      const j = i + +b.dataset.d;
      if (j < 0 || j >= arr.length) return;
      const [x] = arr.splice(i, 1); arr.splice(j, 0, x);
      A.persist(); A.rerender();
    }
  }
  // Inserir do catálogo
  function catInsert(b) {
    const root = A.root(b.dataset.r);
    const arr = A.getPath(root, b.dataset.list);
    const kind = b.dataset.kind;
    const items = S.data.catalog.items;
    if (!items.length) return A.toast('O catálogo está vazio. Cadastre seus serviços na aba Catálogo.');
    const cats = [...new Set(items.map((x) => x.cat || 'Outros'))];
    const menu = [];
    cats.forEach((c) => {
      menu.push({ kicker: c });
      items.filter((x) => (x.cat || 'Outros') === c).forEach((x) => menu.push({
        label: x.name, meta: C.n0(x.price) ? A.money(C.n0(x.price), 'BRL') + (x.unit ? '/' + x.unit : '') : (x.unit || ''),
        run: () => {
          const pb = b.dataset.r === 'p' && E.cur() ? E.cur().base || 'BRL' : 'BRL';
          const price = A.convPrice(x.price, 'BRL', pb);
          const cost = A.convPrice(x.cost, 'BRL', pb);
          if (kind === 'pkitem') arr.push({ id: A.uid(), qty: 1, text: x.name, freq: 'month', value: price, cost: cost == null ? '' : cost });
          if (kind === 'item') arr.push({ id: A.uid(), name: x.name, desc: x.desc || '', qty: 1, unit: x.unit || '', price, cost: cost == null ? '' : cost });
          if (kind === 'extra') arr.push({ id: A.uid(), name: x.name, desc: x.desc || '', price, period: 'once' });
          A.persist(); A.rerender();
        },
      }));
    });
    A.menu(b, menu);
  }

  // ---------- cliques ----------
  document.addEventListener('click', async (e) => {
    const seg = e.target.closest('[data-seg]');
    if (seg) { apply(seg, false); return; }
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (A.contracts && /^ct-/.test(act) && (await A.contracts.act(act, b, e))) return;
    if (A.contracts && /^kl-/.test(act) && (await A.contracts.libAct(act, b))) return;
    if ((S.view === 'edit' || /^pk-/.test(act)) && (await E.act(act, b, e))) return;
    switch (act) {
      case 'go':
        if (b.dataset.sec) S.sel.company = b.dataset.sec;
        A.go(b.dataset.view); break;
      case 'add': case 'del': case 'mv': listAct(act, b); break;
      case 'cat-insert': catInsert(b); break;
      case 'new': newMenu(b); break;
      case 'new-kind': A.newProposal(b.dataset.kind, null, b.dataset.client ? clientExtra(b.dataset.client) : null); break;
      case 'new-from': newFromMenu(b); break;
      case 'open': E.open(b.dataset.id, 0); break;
      case 'row-more': rowMore(b); break;
      case 'row-status': { const p = S.data.proposals.find((x) => x.id === b.dataset.id); if (p) A.statusMenu(b, p); break; }
      case 'list-mode': S.listMode = b.dataset.v; V.list(); break;
      case 'go-clauses': S.sel.catalogTab = 'clauses'; A.go('catalog'); break;
      case 'filter': S.listFilter = b.dataset.v; V.list(); break;
      case 'rates-refresh': A.refreshRates(b.dataset.src || null); break;
      case 'rates-use': A.cfg().rateSource = b.dataset.src; A.cfg().useManual = false; A.persist(); A.renderRateChip(); V.rates(); break;
      case 'ratechip': A.go('rates'); break;
      case 'welcome-ok': A.cfg().welcomed = true; A.persist(); V.home(); break;
      default: if (V.act && (await V.act(act, b, e))) return;
    }
  });
  const clientExtra = (id) => { const c = S.data.clients.find((x) => x.id === id); return c ? { clientId: c.id, clientName: c.company || c.name, contactName: c.company ? c.name : '' } : null; };
  function newMenu(b, clientId) {
    const tpl = S.data.proposals.filter((p) => p.isTemplate);
    const ex = clientId ? clientExtra(clientId) : null;
    A.menu(b, [
      { kicker: 'Novo orçamento' },
      { label: 'Por pacotes', icon: ICON.box, meta: 'mensal, semestral…', run: () => A.newProposal('packages', null, ex) },
      { label: 'Projeto avulso', icon: ICON.list, meta: 'itens com valor', run: () => A.newProposal('project', null, ex) },
    ].concat(tpl.length ? ['-', { kicker: 'A partir de um modelo' }].concat(tpl.map((t) => ({ label: t.templateName || t.title || 'Modelo', icon: ICON.layers, meta: t.kind === 'packages' ? 'pacotes' : 'avulso', run: () => A.newProposal(null, t.id, ex) }))) : []));
  }
  A.newMenu = newMenu;
  function newFromMenu(b) {
    const tpl = S.data.proposals.filter((p) => p.isTemplate);
    const recent = S.data.proposals.filter((p) => !p.isTemplate).slice(0, 8);
    if (!tpl.length && !recent.length) return A.toast('Ainda não há modelos. Dentro de uma proposta, use ⋯ → Salvar como modelo.');
    A.menu(b, (tpl.length ? [{ kicker: 'Modelos' }].concat(tpl.map((t) => ({ label: t.templateName || t.title || 'Modelo', icon: ICON.layers, meta: t.kind === 'packages' ? 'pacotes' : 'avulso', run: () => A.newProposal(null, t.id) }))) : [])
      .concat(recent.length ? [{ kicker: 'Copiar uma proposta' }].concat(recent.map((p) => ({ label: `${A.clientLabel(p)}${p.title ? ' · ' + p.title : ''}`, meta: p.number, icon: ICON.copy, run: () => A.newProposal(null, p.id) }))) : []));
  }
  A.deleteProposal = function (id) {
    const i = S.data.proposals.findIndex((p) => p.id === id);
    if (i < 0) return;
    const p = S.data.proposals[i];
    S.data.proposals.splice(i, 1);
    A.persist();
    if (S.view === 'edit' && S.editId === id) { if (p.isTemplate) { S.sel.catalogTab = 'templates'; A.go('catalog'); } else A.go('list'); } else A.rerender();
    renderTabs();
    A.undoToast(`${p.isTemplate ? 'Modelo' : 'Proposta ' + p.number} excluída.`);
  };
  function rowMore(b) {
    const p = S.data.proposals.find((x) => x.id === b.dataset.id);
    if (!p) return;
    const ks = (A.contracts && A.contracts.ofProposal(p)) || [];
    A.menu(b, [
      { label: 'Abrir', icon: ICON.edit, run: () => E.open(p.id, 0) },
      p.status === 'won' && A.contracts ? (ks.length ? { label: `Abrir contrato ${ks[0].number}`, icon: ICON.book, run: () => A.contracts.open(ks[0].id) } : { label: 'Gerar contrato', icon: ICON.book, meta: 'aprovado', run: () => A.contracts.forProposal(p) }) : null,
      { label: 'Mudar situação…', icon: `<span class="dot ${A.statusOf(p.status).dot}" style="margin:0 3px"></span>`, run: () => A.statusMenu(b, p) },
      '-',
      { label: 'Duplicar', icon: ICON.copy, run: () => A.newProposal(null, p.id) },
      { label: 'Criar modelo a partir deste', icon: ICON.layers, meta: 'vai para o Catálogo', run: () => A.templateFrom(p.id) },
      { label: 'Histórico de versões', icon: ICON.list, meta: `v${p.ver || 1}`, run: () => A.showHistory(p) },
      { label: 'Linha do tempo', icon: ICON.list, run: () => A.statusTimeline(p) },
      '-', { label: 'Excluir', icon: ICON.trash, run: () => A.deleteProposal(p.id) },
    ].filter(Boolean));
  }

  // ---------- pedaços ----------
  const statusTag = (p) => { const s = A.statusOf(p.status); return `<button class="stag s-${s.id}" data-act="row-status" data-id="${p.id}" title="Mudar situação"><span class="dot ${s.dot}"></span><span class="sn">${h(s.name)}<i>${h(A.statusAge(p))}</i></span></button>`; };
  const kindTag = (p) => `<span class="ktag">${p.kind === 'packages' ? 'PACOTES' : 'AVULSO'}</span>`;
  function propRow(p) {
    const hl = A.headline(p);
    const dl = A.daysLeft(p);
    const open = p.status === 'sent' || p.status === 'talk' || p.status === 'draft';
    const warn = !p.isTemplate && open && dl <= 2 ? `<span class="accent">${dl < 0 ? 'vencida' : dl === 0 ? 'vence hoje' : `vence em ${dl} d`}</span>` : '';
    const vi = A.versionInfo ? A.versionInfo(p) : null;
    const vline = vi ? `<span class="vsum" title="${h(vi.items.join('\n'))}"><b class="${vi.editing ? 'ed' : ''}">v${vi.n}${vi.editing ? ' em edição' : ''}</b> ${h(vi.items.length ? A.summaryLine(vi.items, 2) : 'sem mudanças desde a v' + vi.vs)}</span>` : '';
    return `<div class="prow" data-act="open" data-id="${p.id}" tabindex="0" role="button">
      <span class="no mono">${h(p.isTemplate ? 'MODELO' : p.number)}${!p.isTemplate && (p.ver > 1 || p.locked) ? `<i class="vno">v${p.ver}${p.locked ? '' : '*'}</i>` : ''}</span>
      <span class="who"><b>${h(p.isTemplate ? (p.templateName || 'Modelo') : A.clientLabel(p))}</b><span class="ff-meta">${h([p.title && !p.isTemplate ? PDF.fillText(p.title, PDF.tagNames(p, S.data)) : p.title, C.fmtDate(p.date)].filter(Boolean).join(' · '))}${warn ? ' · ' + warn : ''}</span>${vline}${!p.isTemplate && A.contracts ? A.contracts.rowChip(p) : ''}</span>
      ${kindTag(p)}
      ${p.isTemplate ? '<span></span>' : statusTag(p)}
      <span class="val"><b class="mono">${h(hl.text)}</b><span class="ff-meta">${h(hl.alt)}</span></span>
      <span class="ra"><button class="icon-btn" data-act="row-more" data-id="${p.id}" title="Mais opções">${ICON.more}</button></span>
    </div>`;
  }

  // ---------- INÍCIO ----------
  V.home = function () {
    const d = S.data;
    const ps = d.proposals.filter((p) => !p.isTemplate);
    const now = new Date();
    const mStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const openP = ps.filter((p) => p.status === 'sent' || p.status === 'talk');
    const openV = openP.reduce((a, p) => a + A.toBRL(C.proposalValue(p), p), 0);
    const wonM = ps.filter((p) => p.status === 'won' && (p.statusAt || p.updatedAt) >= mStart);
    const wonV = wonM.reduce((a, p) => a + A.toBRL(C.proposalValue(p), p), 0);
    const d90 = Date.now() - 90 * 86400000;
    const dec = ps.filter((p) => (p.status === 'won' || p.status === 'lost') && (p.statusAt || p.updatedAt) >= d90);
    const rate = dec.length ? dec.filter((p) => p.status === 'won').length / dec.length : null;
    const createdM = ps.filter((p) => p.createdAt >= mStart).length;
    const today = C.isoDay(now);
    const att = [];
    ps.forEach((p) => {
      const dl = A.daysLeft(p);
      if ((p.status === 'sent' || p.status === 'talk') && dl >= 0 && dl <= 3) att.push({ p, why: dl === 0 ? 'vence hoje' : `vence em ${dl} dia${dl === 1 ? '' : 's'}`, k: 1 });
      else if ((p.status === 'sent' || p.status === 'talk') && dl < 0) att.push({ p, why: 'validade passou — renove ou feche', k: 2 });
      if (p.followUp && p.followUp <= today && p.status !== 'won' && p.status !== 'lost') att.push({ p, why: p.followUp === today ? 'retomar contato hoje' : 'retomar contato (atrasado)', k: 0 });
      if (p.status === 'sent' && p.sentAt && Date.now() - p.sentAt > 5 * 86400000 && !p.followUp) att.push({ p, why: `enviada há ${Math.floor((Date.now() - p.sentAt) / 86400000)} dias sem resposta`, k: 3 });
      if (p.status === 'draft' && Date.now() - (p.updatedAt || p.createdAt) > 3 * 86400000) att.push({ p, why: 'rascunho parado', k: 4 });
      if (p.status === 'won' && A.contracts && !A.contracts.ofProposal(p).length) att.push({ p, why: 'aprovado, falta o contrato', k: 1 });
    });
    att.sort((a, b) => a.k - b.k);
    const r = A.rates();
    const u = C.perUnit(r, A.cfg().rateMode);
    const fx0 = A.fxNow();
    const welcome = !A.cfg().welcomed ? `<div class="welcome">
      <span class="ff-kicker accent">Primeira vez</span>
      <p>Antes da primeira proposta, deixe a base pronta: <b>Empresa</b> (logo, sobre, contatos, chave Pix) e <b>Depoimentos</b> de clientes. Isso entra em todo PDF — você preenche uma vez só. O câmbio já vem das casas de Ciudad del Este.</p>
      <button class="ff-btn is-small" data-act="go" data-view="company">Preencher Empresa</button>
      <button class="ff-btn is-small" data-act="go" data-view="testimonials">Depoimentos</button>
      <button class="ff-btn is-small is-quiet" data-act="welcome-ok">Entendi</button></div>` : '';
    const greet = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
    $('#view-home').innerHTML = `<div class="page">
      <div class="page-head"><h1 class="ff-h1">${h(greet)}${d.company.signName ? ', ' + h(d.company.signName.split(' ')[0]) : ''}.</h1><span class="ff-meta">${h(now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</span></div>
      ${welcome}
      <div class="sec-head"><h3>Novo orçamento</h3><span class="ff-meta">Ctrl+N</span></div>
      <div class="starts">
        <button class="start" data-act="new-kind" data-kind="packages"><span class="ff-kicker">A</span><b>Por pacotes</b><span>Planos com entregas mensais, semestrais ou únicas. Ideal para gestão de conteúdo.</span><i>${ICON.right}</i></button>
        <button class="start" data-act="new-kind" data-kind="project"><span class="ff-kicker">B</span><b>Projeto avulso</b><span>Um trabalho específico: itens com quantidade e valor, desconto e total.</span><i>${ICON.right}</i></button>
        <button class="start" data-act="new-from"><span class="ff-kicker">C</span><b>A partir de outro</b><span>Use um modelo salvo ou copie uma proposta que já mandou.</span><i>${ICON.right}</i></button>
      </div>
      <div class="kpis">
        <div><span class="ff-kicker">Em aberto</span><b class="mono">${A.money(openV)}</b><span class="ff-meta">${openP.length} proposta${openP.length === 1 ? '' : 's'} enviada${openP.length === 1 ? '' : 's'}</span></div>
        <div><span class="ff-kicker">Fechado no mês</span><b class="mono">${A.money(wonV)}</b><span class="ff-meta">${wonM.length} aprovada${wonM.length === 1 ? '' : 's'} · ${h(A.altLine(wonV, fx0, ['PYG']))}</span></div>
        <div><span class="ff-kicker">Taxa de aprovação</span><b class="mono">${rate == null ? '—' : C.fmtNum(rate * 100, 0) + '%'}</b><span class="ff-meta">últimos 90 dias · ${dec.length} decidida${dec.length === 1 ? '' : 's'}</span></div>
        <div><span class="ff-kicker">Criadas no mês</span><b class="mono">${createdM}</b><span class="ff-meta">${ps.length} no total</span></div>
      </div>
      <div class="home-cols">
        <div>
          <div class="sec-head"><h3>Precisa de atenção</h3><span class="ff-meta">${att.length}</span></div>
          ${att.length ? `<div class="alist">${att.slice(0, 8).map((x) => `<div class="arow" data-act="open" data-id="${x.p.id}" role="button" tabindex="0"><span class="dot ${x.k <= 2 ? 'alert' : 'on'}"></span><b>${h(A.clientLabel(x.p))}</b><span class="ff-meta">${h(x.p.number)} · ${h(x.why)}</span><span class="mono">${h(A.headline(x.p).text)}</span></div>`).join('')}</div>` : `<div class="empty-mini">Tudo em dia. Propostas vencendo, retornos marcados e rascunhos parados aparecem aqui.</div>`}
        </div>
        <div>
          <div class="sec-head"><h3>Câmbio de hoje</h3><button class="icon-btn" data-act="rates-refresh" title="Atualizar">${ICON.refresh}</button></div>
          <div class="fxcard">
            <div><span class="ff-kicker">R$ 1</span><b class="mono">₲ ${C.fmtNum(u.BRL, 0)}</b></div>
            <div><span class="ff-kicker">US$ 1</span><b class="mono">₲ ${C.fmtNum(u.USD, 0)}</b></div>
            <div><span class="ff-kicker">R$ 1.000</span><b class="mono">${h(A.altLine(1000, fx0, ['PYG']))}</b><span class="ff-meta">${h(A.altLine(1000, fx0, ['USD']))}</span></div>
          </div>
          <span class="ff-meta">${h(r._src ? A.SOURCES[r._src].name : 'Câmbio manual')} · ${h(A.modeName(A.cfg().rateMode))}${r._at ? ' · ' + h(A.timeAgo(r._at)) : ''} · com arredondamento</span>
        </div>
      </div>
      <div class="sec-head"><h3>Recentes</h3><button class="ff-btn is-small is-quiet" data-act="go" data-view="list">Ver todos${ICON.right}</button></div>
      ${ps.length ? `<div class="plist">${ps.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 6).map(propRow).join('')}</div>` : `<div class="ff-empty"><b>Nenhum orçamento ainda</b><span>Escolha A, B ou C acima para começar. Leva poucos minutos.</span></div>`}
    </div>`;
  };

  // ---------- ORÇAMENTOS ----------
  V.list = function () {
    if (S.listMode === 'contracts' && A.contracts) return A.contracts.listView();
    const all = S.data.proposals.filter((p) => !p.isTemplate);
    const q = S.listSearch.trim().toLowerCase();
    const F = {
      open: (p) => ['draft', 'sent', 'talk'].includes(p.status),
      won: (p) => p.status === 'won',
      lost: (p) => p.status === 'lost',
      all: () => true,
    };
    if (!F[S.listFilter]) S.listFilter = 'open';
    const fl = F[S.listFilter];
    const list = all.filter(fl).filter((p) => !q || [p.number, A.clientLabel(p), p.title, p.contactName].join(' ').toLowerCase().includes(q))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const cnt = (k) => all.filter(F[k]).length;
    const nK = A.contracts ? S.data.contracts.length : 0;
    // agrupado por situação, na ordem do caminho de um orçamento
    const groups = A.STATUS.map((st) => ({ st, items: list.filter((p) => p.status === st.id) })).filter((g) => g.items.length);
    const gHead = (g) => { const tot = g.items.reduce((a, p) => a + A.toBRL(C.proposalValue(p), p), 0); return `<div class="lgroup"><span class="dot ${g.st.dot}"></span><b>${h(g.st.group)}</b><span class="ff-meta">${g.items.length}${tot ? ' · ' + A.money(tot) : ''}</span><span class="ff-meta lg-desc">${h(g.st.desc)}</span></div>`; };
    $('#view-list').innerHTML = `<div class="page">
      <div class="page-head"><h1 class="ff-h1">Orçamentos</h1>
        ${A.contracts ? `<div class="ff-seg is-small modes"><button class="on" data-act="list-mode" data-v="props">Orçamentos <span class="c">${all.length}</span></button><button data-act="list-mode" data-v="contracts">Contratos <span class="c">${nK}</span></button></div>` : ''}
        <div class="actions"><button class="ff-btn is-accent" data-act="new">${ICON.plus}Novo orçamento</button></div></div>
      <div class="toolbar">
        <div class="ff-seg is-small filters">${[['open', 'Em andamento'], ['won', 'Aprovados'], ['lost', 'Perdidos'], ['all', 'Todos']].map(([k, n]) => `<button data-act="filter" data-v="${k}" class="${S.listFilter === k ? 'on' : ''}">${n} <span class="c">${cnt(k)}</span></button>`).join('')}</div>
        <label class="search">${ICON.search}<input class="jornal-s" id="list-q" value="${h(S.listSearch)}" placeholder="Buscar por cliente, número ou título" aria-label="Buscar"></label>
      </div>
      <p class="hint lead-hint flow-hint">${A.STATUS.filter((x) => x.id !== 'lost').map((x) => `<span><span class="dot ${x.dot}"></span>${h(x.name)}</span>`).join('<i>→</i>')}<i>→</i><span>${ICON.book}Contrato</span><span class="sp"></span>Clique na situação de um orçamento para mudar.</p>
      ${groups.length ? groups.map((g) => `${gHead(g)}<div class="plist">${g.items.map(propRow).join('')}</div>`).join('') : `<div class="ff-empty"><b>${q ? 'Nada encontrado' : S.listFilter === 'open' && all.length ? 'Nada em andamento' : 'Nada por aqui'}</b><span>${q ? 'Tente outro nome ou número.' : S.listFilter === 'open' && cnt('won') ? `Os aprovados estão em <button class="linkbtn" data-act="filter" data-v="won">Aprovados (${cnt('won')})</button>.` : 'Crie um orçamento pelo botão vermelho. Os modelos ficam em Catálogo → Modelos.'}</span></div>`}
    </div>`;
    const qi = $('#list-q');
    qi.oninput = () => { S.listSearch = qi.value; const pos = qi.selectionStart; V.list(); const n = $('#list-q'); n.focus(); n.setSelectionRange(pos, pos); };
  };

  // ---------- CLIENTES ----------
  V.clients = function () {
    const d = S.data;
    const q = (S.clientQ || '').toLowerCase();
    const list = d.clients.filter((c) => !q || [c.name, c.company, c.city, c.phone, c.email].join(' ').toLowerCase().includes(q));
    if (S.sel.clients && !d.clients.find((c) => c.id === S.sel.clients)) S.sel.clients = null;
    const c = A.root('cl');
    const props = c ? d.proposals.filter((p) => p.clientId === c.id && !p.isTemplate) : [];
    const won = props.filter((p) => p.status === 'won').reduce((a, p) => a + A.toBRL(C.proposalValue(p), p), 0);
    $('#view-clients').innerHTML = `<div class="page">
      <div class="page-head"><h1 class="ff-h1">Clientes</h1><span class="ff-meta">${d.clients.length} na agenda</span><div class="actions"><button class="ff-btn is-primary" data-act="client-new">${ICON.plus}Novo cliente</button></div></div>
      <div class="master">
        <div class="mlist">
          <label class="search">${ICON.search}<input class="jornal-s" id="cl-q" value="${h(S.clientQ || '')}" placeholder="Buscar cliente" aria-label="Buscar cliente"></label>
          ${list.length ? list.map((x) => { const n = d.proposals.filter((p) => p.clientId === x.id && !p.isTemplate).length; return `<button class="mrow ${x.id === S.sel.clients ? 'on' : ''}" data-act="client-sel" data-id="${x.id}"><b ${x.id === S.sel.clients ? 'data-mirror="cl:company"' : ''}>${h(x.company || x.name || 'Sem nome')}</b><span class="ff-meta">${h([x.company ? x.name : '', x.city].filter(Boolean).join(' · ') || '—')}</span><span class="mono c">${n || ''}</span></button>`; }).join('') : `<div class="empty-mini">${q ? 'Ninguém com esse nome.' : 'Ninguém ainda. Clientes também são salvos direto de uma proposta.'}</div>`}
        </div>
        <div class="mdetail">${c ? `
          <div class="md-h"><h2 class="ff-h2" data-mirror="cl:company" data-empty="Sem nome">${h(c.company || c.name || 'Sem nome')}</h2>
            <div class="actions"><button class="ff-btn is-accent is-small" data-act="client-newprop" data-id="${c.id}">${ICON.plus}Novo orçamento</button>${c.phone ? `<button class="ff-btn is-small" data-act="client-wa">${ICON.chat}WhatsApp</button>` : ''}<button class="icon-btn is-danger" data-act="client-del" title="Excluir cliente">${ICON.trash}</button></div></div>
          <div class="grid2">
            ${A.field('Empresa', A.inp('cl', 'company', c.company, { ph: 'Nome da empresa' }))}
            ${A.field('Pessoa de contato', A.inp('cl', 'name', c.name, { ph: 'Nome' }))}
            ${A.field('WhatsApp / telefone', A.inp('cl', 'phone', c.phone, { ph: '+595 9xx xxx xxx' }), 'Com código do país, para abrir o WhatsApp.')}
            ${A.field('E-mail', A.inp('cl', 'email', c.email, { ph: 'contato@empresa.com' }))}
            ${A.field('Cidade', A.inp('cl', 'city', c.city, { ph: 'Ciudad del Este' }))}
            ${A.field('RUC / CNPJ', A.inp('cl', 'doc', c.doc, { ph: 'opcional' }))}
          </div>
          ${A.field('Anotações', A.area('cl', 'notes', c.notes, { rows: 3, ph: 'Preferências, quem decide, histórico…' }))}
          <div class="sec-head"><h3>Propostas</h3><span class="ff-meta">${props.length}${won ? ' · fechado ' + A.money(won) : ''}</span></div>
          ${props.length ? `<div class="plist compact">${props.map(propRow).join('')}</div>` : '<div class="empty-mini">Nenhuma proposta para este cliente.</div>'}
        ` : `<div class="ff-empty"><b>Escolha um cliente</b><span>ou crie um novo para guardar contato e histórico.</span></div>`}</div>
      </div></div>`;
    const qi = $('#cl-q');
    qi.oninput = () => { S.clientQ = qi.value; const pos = qi.selectionStart; V.clients(); const n = $('#cl-q'); n.focus(); n.setSelectionRange(pos, pos); };
  };

  // ---------- DEPOIMENTOS ----------
  V.testimonials = function () {
    const d = S.data;
    if (S.sel.testimonials && !d.testimonials.find((t) => t.id === S.sel.testimonials)) S.sel.testimonials = null;
    if (!S.sel.testimonials && d.testimonials[0]) S.sel.testimonials = d.testimonials[0].id;
    const t = A.root('ts');
    const photo = t && t.photo ? A.imgUrl(t.photo, () => V.testimonials()) : '';
    $('#view-testimonials').innerHTML = `<div class="page">
      <div class="page-head"><h1 class="ff-h1">Depoimentos</h1><span class="ff-meta">${d.testimonials.filter((x) => x.def).length} entram por padrão · ${d.testimonials.length} no total</span><div class="actions"><button class="ff-btn is-primary" data-act="ts-new">${ICON.plus}Novo depoimento</button></div></div>
      <p class="hint lead-hint">O que clientes disseram sobre a Viva Films. Marque “Incluir por padrão” nos que devem ir nas propostas: eles entram sozinhos em todas que seguem o padrão, inclusive as já feitas. Em cada proposta dá para escolher outros no passo 5.</p>
      <div class="master">
        <div class="mlist">${d.testimonials.map((x, i) => `<button class="mrow ${x.id === S.sel.testimonials ? 'on' : ''}" data-act="ts-sel" data-id="${x.id}"><b>${h(x.name || 'Sem nome')}${x.example ? ' <span class="tagx">exemplo</span>' : ''}</b><span class="ff-meta clip">${h(x.text || '—')}</span><span class="c">${x.def ? '<span class="dot live" title="Entra por padrão"></span>' : ''}</span></button>`).join('') || '<div class="empty-mini">Nenhum depoimento.</div>'}</div>
        <div class="mdetail">${t ? `
          <div class="md-h"><h2 class="ff-h2">${h(t.name || 'Depoimento')}</h2><div class="actions">${A.tog('ts', 'def', !!t.def, 'Incluir por padrão')}<button class="icon-btn" data-act="ts-mv" data-d="-1" title="Subir">${ICON.up}</button><button class="icon-btn" data-act="ts-mv" data-d="1" title="Descer">${ICON.down}</button><button class="icon-btn is-danger" data-act="ts-del" title="Excluir">${ICON.trash}</button></div></div>
          ${A.field('Depoimento', A.area('ts', 'text', t.text, { rows: 5, ph: 'O que o cliente disse, com as palavras dele.' }), `<span id="ts-count">${(t.text || '').length} caracteres · até uns 300 fica melhor no PDF</span>`)}
          <div class="grid3">
            ${A.field('Nome', A.inp('ts', 'name', t.name, { ph: 'Nome de quem falou' }))}
            ${A.field('Cargo', A.inp('ts', 'role', t.role, { ph: 'Ex.: Diretora' }))}
            ${A.field('Empresa', A.inp('ts', 'company', t.company, { ph: 'Empresa' }))}
          </div>
          <div class="grid2">
            ${A.field('Estrelas', A.seg('ts', 'rating', String(t.rating || 0), [['0', 'Sem'], ['3', '3'], ['4', '4'], ['5', '5']], { small: true }))}
            ${A.field('Foto', `<div class="photo-pick">${photo ? `<img src="${photo}" alt="">` : `<span class="ph">${ICON.image}</span>`}<button class="ff-btn is-small" data-act="ts-photo">${photo ? 'Trocar' : 'Escolher foto'}</button>${photo ? '<button class="ff-btn is-small is-quiet" data-act="ts-photo-del">Remover</button>' : ''}</div>`, 'Opcional. Quadrada fica melhor.')}
          </div>
          <div class="sec-head"><h3>Como aparece</h3></div>
          <div class="tprev" id="ts-prev"></div>
        ` : `<div class="ff-empty"><b>Nenhum depoimento</b><span>Adicione o primeiro pelo botão acima.</span></div>`}</div>
      </div></div>`;
    if (t) V.tsLive();
  };
  V.tsLive = function () {
    const t = A.root('ts');
    const el = $('#ts-prev');
    if (!t || !el) return;
    const photo = t.photo ? A.imgUrl(t.photo) : '';
    el.innerHTML = `<span class="qm">“</span><p>${h(t.text || '')}</p><div class="who">${photo ? `<img src="${photo}" alt="">` : ''}<div><b>${h(t.name)}</b><span class="ff-meta">${h([t.role, t.company].filter(Boolean).join(' · '))}</span></div>${+t.rating ? `<span class="stars-s">${PDF.stars(+t.rating, 'currentColor').replace(/width="10" height="10"/g, '')}</span>` : ''}</div>`;
    const c = $('#ts-count'); if (c) c.textContent = `${(t.text || '').length} caracteres · até uns 300 fica melhor no PDF`;
  };

  // ---------- CATÁLOGO ----------
  const SUGGESTED = [
    ['Planejamento mensal de conteúdo', 'Pautas e roteiros do mês', 'mês', 'Pré-produção'],
    ['Diária de fotografia', 'Fotógrafo dedicado', 'diária', 'Captação'],
    ['Hora extra de captação', 'Além do horário combinado', 'hora', 'Captação'],
    ['Teleprompter', 'Para falas e entrevistas', 'diária', 'Captação'],
    ['Locução / voz em off', 'Locutor profissional', 'vídeo', 'Pós-produção'],
    ['Trilha sonora licenciada', 'Licença de uso comercial', 'trilha', 'Pós-produção'],
    ['Versão em outro formato', 'Vertical, quadrado ou horizontal', 'versão', 'Pós-produção'],
    ['Rodada extra de ajustes', 'Além das 2 incluídas', 'rodada', 'Pós-produção'],
    ['Entrega expressa', 'Prazo reduzido', 'entrega', 'Extras'],
    ['Cachê de ator ou modelo', 'Repasse de terceiro', 'pessoa', 'Terceiros'],
    ['Locação de estúdio ou espaço', 'Repasse de terceiro', 'diária', 'Terceiros'],
  ];
  V.catalog = function () {
    const cat = S.data.catalog;
    const tab = S.sel.catalogTab || 'items';
    const tpls = S.data.proposals.filter((p) => p.isTemplate);
    let body = '';
    if (tab === 'items') {
      const cats = [...new Set(cat.items.map((x) => x.cat || ''))];
      const have = new Set(cat.items.map((x) => (x.name || '').trim().toLowerCase()));
      const missing = SUGGESTED.filter(([n]) => !have.has(n.toLowerCase()));
      body = `<p class="hint lead-hint">Seus serviços com preço e custo de referência em reais. Dentro da proposta, “Do catálogo” coloca o item já com nome, unidade, valor e custo — e dá para mudar lá sem alterar aqui. O custo vai para a margem (passo 6) e nunca aparece no PDF.</p>
        <div class="rows cat-rows">
          <div class="row r-cat head"><span>Serviço</span><span>Categoria</span><span>Unidade</span><span>Preço</span><span>Custo</span><span></span></div>
          ${cat.items.map((x, i) => `<div class="row r-cat">
            <div class="stackin">${A.inp('cat', `items.${i}.name`, x.name, { ph: 'Nome do serviço' })}${A.inp('cat', `items.${i}.desc`, x.desc, { ph: 'detalhe (opcional)', cls: 'desc-in' })}</div>
            <input class="input" list="dl-cats" data-r="cat" data-b="items.${i}.cat" value="${h(x.cat)}" placeholder="Ex.: Captação" aria-label="Categoria">
            ${A.inp('cat', `items.${i}.unit`, x.unit, { ph: 'diária, vídeo…' })}
            <div>${A.moneyInp('cat', `items.${i}.price`, x.price, { cls: !C.n0(x.price) ? 'is-empty' : '', label: 'Preço' })}<span class="hint mono" data-calc="conv:cat:items.${i}.price"></span></div>
            <div>${A.moneyInp('cat', `items.${i}.cost`, x.cost, { ph: '—', label: 'Custo' })}<span class="hint mono" data-calc="imargin:${i}"></span></div>
            ${E.rowActs('cat', 'items', i, cat.items.length)}
          </div>`).join('')}
          <datalist id="dl-cats">${cats.filter(Boolean).map((c) => `<option value="${h(c)}">`).join('')}</datalist>
        </div>
        <div class="row-btns">${E.addBtn('Serviço', 'data-act="add" data-r="cat" data-list="items" data-kind="catitem"')}${missing.length ? `<button class="add" data-act="cat-suggest">${ICON.list}Serviços sugeridos <span class="ff-meta">${missing.length}</span></button>` : ''}<span class="ff-meta">${cat.items.filter((x) => !C.n0(x.price)).length ? cat.items.filter((x) => !C.n0(x.price)).length + ' sem preço' : ''}</span></div>`;
    } else if (tab === 'packages') {
      body = `<p class="hint lead-hint">Pacotes prontos para reaproveitar. Numa proposta por pacotes, use “Pacote do catálogo”. Para salvar um pacote de uma proposta aqui, use ⋯ no pacote → Salvar no catálogo.</p>
        ${cat.packages.map((pk, i) => E.pkgEditor('cat', 'packages', pk, i, cat.packages.length, false)).join('')}
        <div class="pk-add">${E.addBtn('Novo pacote', 'data-act="add" data-r="cat" data-list="packages" data-kind="package"')}</div>`;
    } else if (tab === 'clauses' && A.contracts) {
      body = A.contracts.libraryView();
    } else {
      const readyIds = new Set(tpls.map((t) => t.readyId).filter(Boolean));
      const missingReady = A.readyTemplates(S.data).filter((t) => !readyIds.has(t.readyId)).length;
      body = `<p class="hint lead-hint">Orçamentos-base para começar rápido. Ao usar um modelo nasce um orçamento novo; o modelo fica igual. Itens sem preço puxam o preço e o custo do catálogo. Use <b>[empresa]</b> e <b>[contato]</b> nos textos — viram os nomes do cliente.</p>
        <div class="tlist">${tpls.length ? tpls.map((t) => {
          const n = t.kind === 'packages' ? `${t.packages.length} pacote${t.packages.length === 1 ? '' : 's'}` : `${t.groups.reduce((a, g) => a + g.items.length, 0)} itens`;
          const hl = A.headline(t);
          return `<div class="trow ${S.sel.tplNew === t.id ? 'is-new' : ''}">
            <button class="tn" data-act="tpl-edit" data-id="${t.id}"><b>${h(t.templateName || 'Modelo')}</b><span class="ff-meta"><span class="ktag">${t.kind === 'packages' ? 'PACOTES' : 'AVULSO'}</span> ${h(n)} · ${C.n0(hl.value) ? h(hl.text) : 'preços do catálogo'}${t.readyId ? ' · modelo pronto' : ''}</span></button>
            <div class="ta"><button class="ff-btn is-small" data-act="tpl-use" data-id="${t.id}">Usar modelo${ICON.right}</button><button class="ff-btn is-small is-quiet" data-act="tpl-edit" data-id="${t.id}">${ICON.edit}Editar</button><button class="icon-btn" data-act="tpl-more" data-id="${t.id}" title="Mais opções">${ICON.more}</button></div>
          </div>`;
        }).join('') : '<div class="empty-mini">Nenhum modelo. Crie um novo ou, em Orçamentos, use ⋯ → Criar modelo a partir deste.</div>'}</div>
        <div class="row-btns"><button class="add" data-act="tpl-new" data-kind="packages">${ICON.plus}Novo modelo por pacotes</button><button class="add" data-act="tpl-new" data-kind="project">${ICON.plus}Novo modelo avulso</button>${missingReady ? `<button class="add" data-act="tpl-ready">${ICON.layers}Repor modelos prontos <span class="ff-meta">${missingReady}</span></button>` : ''}</div>`;
      S.sel.tplNew = null;
    }
    $('#view-catalog').innerHTML = `<div class="page narrow">
      <div class="page-head"><h1 class="ff-h1">Catálogo</h1><span class="ff-meta">${cat.items.length} serviços · ${cat.packages.length} pacotes · ${tpls.length} modelos</span></div>
      <div class="ff-seg" style="margin-bottom:20px"><button data-act="cat-tab" data-v="items" class="${tab === 'items' ? 'on' : ''}">Serviços e itens</button><button data-act="cat-tab" data-v="packages" class="${tab === 'packages' ? 'on' : ''}">Pacotes prontos</button><button data-act="cat-tab" data-v="templates" class="${tab === 'templates' ? 'on' : ''}">Modelos de orçamento</button><button data-act="cat-tab" data-v="clauses" class="${tab === 'clauses' ? 'on' : ''}">Cláusulas de contrato</button></div>
      ${body}</div>`;
    $$('#view-catalog [data-calc]').forEach((x) => { x.innerHTML = E.calcFor(x.dataset.calc, {}); });
  };
  V.SUGGESTED = SUGGESTED;
  V.contract = () => A.contracts && A.contracts.render();

  // ---------- EMPRESA ----------
  const CO_SECS = [
    ['identity', 'Identidade'], ['about', 'Sobre'], ['numbers', 'Números e diferenciais'], ['works', 'Trabalhos (portfólio)'], ['served', 'Clientes atendidos'],
    ['contact', 'Contatos e links'], ['legal', 'Dados para contrato'], ['pay', 'Formas de pagamento'], ['texts', 'Textos padrão'],
  ];
  V.company = function () {
    const co = S.data.company;
    const sec = S.sel.company || 'identity';
    let body = '';
    const logo = co.logo ? A.imgUrl(co.logo, () => V.company()) : '';
    const logoD = co.logoDark ? A.imgUrl(co.logoDark, () => V.company()) : '';
    if (sec === 'identity') body = `
      ${E.blk('Nome e assinatura', '', `<div class="grid2">
        ${A.field('Nome da empresa', A.inp('co', 'name', co.name))}
        ${A.field('Frase da marca', A.inp('co', 'tagline', co.tagline, { ph: 'Ex.: Vídeo e foto estratégicos para empresas.' }))}
        ${A.field('Quem assina as propostas', A.inp('co', 'signName', co.signName, { ph: 'Seu nome' }))}
        ${A.field('Cargo', A.inp('co', 'signRole', co.signRole, { ph: 'Ex.: Diretor de produção' }))}
      </div>`)}
      ${E.blk('Logo', 'PNG com fundo transparente fica melhor', `<div class="logos-pick">
        <div class="lp"><div class="lbox light">${logo ? `<img src="${logo}" alt="">` : '<span class="ff-meta">sem logo</span>'}</div><div class="row-btns"><button class="ff-btn is-small" data-act="co-img" data-k="logo">${logo ? 'Trocar' : 'Escolher'} logo</button>${logo ? '<button class="ff-btn is-small is-quiet" data-act="co-img-del" data-k="logo">Remover</button>' : ''}</div><span class="hint">Usada nos PDFs com fundo Papel e Branco.</span></div>
        <div class="lp"><div class="lbox dark">${logoD ? `<img src="${logoD}" alt="">` : logo ? `<img src="${logo}" alt="" style="opacity:.5">` : '<span class="ff-meta">sem logo</span>'}</div><div class="row-btns"><button class="ff-btn is-small" data-act="co-img" data-k="logoDark">${logoD ? 'Trocar' : 'Escolher'} versão clara</button>${logoD ? '<button class="ff-btn is-small is-quiet" data-act="co-img-del" data-k="logoDark">Remover</button>' : ''}</div><span class="hint">Para fundo escuro: a capa (quando o documento é claro) e o PDF com fundo Noite.</span></div>
      </div><span class="hint">Sem logo, o PDF usa o nome em letras grandes com um quadradinho na cor de destaque.</span>`)}`;
    if (sec === 'about') body = `
      ${E.blk('Sobre a empresa', 'português', A.area('co', 'about', co.about, { rows: 8 }) + '<span class="hint">Linha em branco separa parágrafos.</span>')}
      ${E.blk('Sobre a empresa', 'español — usado quando o PDF está em espanhol', A.area('co', 'aboutEs', co.aboutEs, { rows: 6, ph: 'Si queda vacío, se usa el texto en portugués.' }))}
      ${E.blk('Sobre a empresa', 'english — opcional', A.area('co', 'aboutEn', co.aboutEn, { rows: 4, ph: 'Leave empty to use the Portuguese text.' }))}`;
    if (sec === 'numbers') body = `
      ${E.blk('Números', 'aparecem grandes no PDF', `<div class="rows">${co.stats.map((x, i) => `<div class="row r-stat">${A.inp('co', `stats.${i}.value`, x.value, { ph: '+120' })}${A.inp('co', `stats.${i}.label`, x.label, { ph: 'projetos entregues' })}${E.rowActs('co', 'stats', i, co.stats.length)}</div>`).join('')}</div>
        <div class="row-btns">${co.stats.length < 5 ? E.addBtn('Número', 'data-act="add" data-r="co" data-list="stats" data-kind="stat"') : ''}<span class="hint">Números sem valor não aparecem. Até 5.</span></div>`)}
      ${E.blk('Diferenciais', 'por que a Viva', `<div class="rows">${co.diffs.map((x, i) => `<div class="row r-diff"><div class="stackin">${A.inp('co', `diffs.${i}.title`, x.title, { ph: 'Título curto' })}${A.inp('co', `diffs.${i}.text`, x.text, { ph: 'Uma frase explicando', cls: 'desc-in' })}</div>${E.rowActs('co', 'diffs', i, co.diffs.length)}</div>`).join('')}</div>
        <div class="row-btns">${E.addBtn('Diferencial', 'data-act="add" data-r="co" data-list="diffs" data-kind="diff"')}</div>`)}`;
    if (sec === 'served') body = E.blk('Clientes atendidos', 'logos ou nomes', `<p class="hint" style="margin-top:0">Empresas para quem você já trabalhou. Com logo, o PDF mostra a logo em cinza; sem logo, mostra o nome.</p>
      <div class="rows">${co.served.map((x, i) => { const u = x.logo ? A.imgUrl(x.logo, () => V.company()) : ''; return `<div class="row r-served"><div class="lmini">${u ? `<img src="${u}" alt="">` : ''}</div>${A.inp('co', `served.${i}.name`, x.name, { ph: 'Nome da empresa' })}<button class="ff-btn is-small" data-act="served-logo" data-i="${i}">${u ? 'Trocar logo' : 'Logo'}</button>${E.rowActs('co', 'served', i, co.served.length)}</div>`; }).join('')}</div>
      <div class="row-btns">${E.addBtn('Cliente atendido', 'data-act="add" data-r="co" data-list="served" data-kind="served"')}</div>`);
    if (sec === 'works') body = E.blk('Trabalhos', 'aparecem no PDF com foto e QR do vídeo', `<p class="hint" style="margin-top:0">Projetos que você quer mostrar: uma foto (um frame do vídeo funciona bem, 16:9), o nome, o cliente e o link do vídeo. Os marcados como padrão entram em todas as propostas; em cada uma dá para escolher outros no passo 5.</p>
      <div class="rows">${(co.works || []).map((w, i) => { const u = w.image ? A.imgUrl(w.image, () => V.company()) : ''; return `<div class="row r-wk">
        <button class="wpick" data-act="work-img" data-i="${i}" title="${u ? 'Trocar foto' : 'Escolher foto'}">${u ? `<img src="${u}" alt="">` : `${ICON.image}<span>Foto</span>`}</button>
        <div class="wf"><div class="grid2">${A.inp('co', `works.${i}.title`, w.title, { ph: 'Nome do trabalho (ex.: Institucional Hotel Acaray)' })}${A.inp('co', `works.${i}.client`, w.client, { ph: 'Cliente / tipo (ex.: Hotelaria)' })}</div>
          <div class="grid2" style="margin-top:6px">${A.inp('co', `works.${i}.url`, w.url, { ph: 'Link do vídeo (YouTube, Instagram, Drive…)' })}${A.inp('co', `works.${i}.desc`, w.desc, { ph: 'Uma frase (opcional)' })}</div></div>
        <div class="wside">${A.tog('co', `works.${i}.def`, w.def !== false, 'Padrão')}${E.rowActs('co', 'works', i, co.works.length)}</div>
      </div>`; }).join('')}</div>
      <div class="row-btns">${E.addBtn('Trabalho', 'data-act="add" data-r="co" data-list="works" data-kind="work"')}<span class="hint">Até 4 ficam em 2 colunas; 3, 5 ou 6 ficam em 3 colunas.</span></div>`);
    if (sec === 'legal') body = `
      ${E.blk('Dados da Viva nos contratos', 'aparecem como CONTRATADA', `<p class="hint" style="margin-top:0">Use os dados exatamente como estão no RUC. Quem assina precisa ter poder para isso (dono ou representante legal).</p><div class="grid2">
        ${A.field('Razão social', A.inp('co', 'legalName', co.legalName, { ph: 'Nome no RUC' }))}
        ${A.field('RUC', A.inp('co', 'doc', co.doc, { ph: '80012345-6' }), co.doc && A.contracts && !A.contracts.validRUC(co.doc) ? '<span class="accent">O dígito verificador não bate. Confira.</span>' : 'Com o dígito verificador depois do traço.')}
        ${A.field('Endereço', A.inp('co', 'address', co.address, { ph: 'Rua, número, bairro' }))}
        ${A.field('Cidade', A.inp('co', 'city', co.city, { ph: 'Ciudad del Este' }))}
        ${A.field('Quem assina', A.inp('co', 'repName', co.repName, { ph: 'Nome completo' }))}
        ${A.field('CI de quem assina', A.inp('co', 'repDoc', co.repDoc, { ph: 'só números' }))}
        ${A.field('Cargo', A.inp('co', 'repRole', co.repRole, { ph: 'Ex.: Propietario' }))}
      </div>`)}
      ${E.blk('Textos e padrões', '', `<p class="hint" style="margin:0">As cláusulas e os valores padrão (multa, prazos, sinal…) ficam em Catálogo → Cláusulas de contrato.</p><div class="row-btns"><button class="ff-btn is-small" data-act="go-clauses">${ICON.book}Abrir cláusulas</button></div>`)}`;
    if (sec === 'contact') body = `
      ${E.blk('Contatos', 'vão no fim do PDF', `<div class="grid2">
        ${A.field('WhatsApp', A.inp('co', 'whatsapp', co.whatsapp, { ph: '+595 9xx xxx xxx' }), 'Com código do país. Gera o QR “Aprovar pelo WhatsApp”.')}
        ${A.field('E-mail', A.inp('co', 'email', co.email, { ph: 'contato@vivafilms.com' }))}
        ${A.field('Instagram', A.inp('co', 'instagram', co.instagram, { ph: '@vivafilms' }))}
        ${A.field('Site', A.inp('co', 'site', co.site, { ph: 'vivafilms.com.py' }))}
        ${A.field('Endereço', A.inp('co', 'address', co.address, { ph: 'Cidade, país' }))}
        ${A.field('RUC / CNPJ', A.inp('co', 'doc', co.doc, { ph: 'opcional' }))}
      </div>`)}
      ${E.blk('Portfólio', 'o primeiro link vira QR code', `<div class="rows">${co.portfolio.map((x, i) => `<div class="row r-link">${A.inp('co', `portfolio.${i}.label`, x.label, { ph: 'Portfólio' })}${A.inp('co', `portfolio.${i}.url`, x.url, { ph: 'https://…' })}${E.rowActs('co', 'portfolio', i, co.portfolio.length)}</div>`).join('')}</div>
        <div class="row-btns">${E.addBtn('Link', 'data-act="add" data-r="co" data-list="portfolio" data-kind="link"')}</div>`)}`;
    if (sec === 'pay') body = E.blk('Formas de pagamento', 'marcadas = entram por padrão', `<div class="rows">
      <div class="row r-pm head"><span>Padrão</span><span>Forma</span><span>Detalhe (chave Pix, banco, link…)</span><span></span></div>
      ${S.data.payMethods.map((m, i) => `<div class="row r-pm"><label class="toggle"><input type="checkbox" data-r="d" data-b="payMethods.${i}.def" ${m.def ? 'checked' : ''}><span class="sw"></span></label>${A.inp('d', `payMethods.${i}.name`, m.name, { ph: 'Ex.: Pix' })}${A.inp('d', `payMethods.${i}.detail`, m.detail, { ph: 'Ex.: Chave: email@…' })}${E.rowActs('d', 'payMethods', i, S.data.payMethods.length)}</div>`).join('')}
    </div><div class="row-btns">${E.addBtn('Forma de pagamento', 'data-act="add" data-r="d" data-list="payMethods" data-kind="paymethod"')}</div>
    <div class="sec-head" style="margin-top:28px"><h3>Condição padrão de projeto avulso</h3></div>
    <div class="rows">${S.data.defaultPayParts.map((x, i) => `<div class="row r-part"><div class="affix">${A.inp('d', `defaultPayParts.${i}.pct`, x.pct, { num: true, label: '%' })}<span class="suf">%</span></div>${A.inp('d', `defaultPayParts.${i}.label`, x.label)}<span></span>${E.rowActs('d', 'defaultPayParts', i, S.data.defaultPayParts.length)}</div>`).join('')}</div>
    <div class="row-btns">${E.addBtn('Parcela', 'data-act="add" data-r="d" data-list="defaultPayParts" data-kind="part"')}</div>`);
    if (sec === 'texts') {
      const lang = S.sel.txLang || 'pt';
      const tx = S.data.texts[lang] || {};
      body = `<div class="ff-seg is-small" style="margin-bottom:18px"><button data-act="tx-lang" data-v="pt" class="${lang === 'pt' ? 'on' : ''}">Português</button><button data-act="tx-lang" data-v="es" class="${lang === 'es' ? 'on' : ''}">Español</button></div>
        <p class="hint lead-hint">Textos que entram em toda proposta nova no idioma escolhido. Em cada proposta dá para mudar sem afetar estes. Escreva <b>[empresa]</b> e <b>[contato]</b> onde devem entrar o nome da empresa cliente e da pessoa de contato — o PDF troca sozinho.</p>
        ${E.blk('Apresentação (carta)', '', A.area('tx', `${lang}.intro`, tx.intro, { rows: 6 }))}
        ${E.blk('Condições gerais', 'uma por linha', A.area('tx', `${lang}.terms`, tx.terms, { rows: 8 }))}
        ${E.blk('Não está incluso', 'um por linha', A.area('tx', `${lang}.notIncluded`, tx.notIncluded, { rows: 3 }))}
        ${E.blk('Observação de pagamento', '', A.area('tx', `${lang}.payNote`, tx.payNote, { rows: 2 }))}
        ${E.blk('Próximos passos', 'um por linha · vazio usa o padrão', A.area('tx', `${lang}.nextSteps`, tx.nextSteps, { rows: 3, ph: PDF.L[lang].steps.join('\n') }))}`;
    }
    $('#view-company').innerHTML = `<div class="page">
      <div class="page-head"><h1 class="ff-h1">Empresa</h1><span class="ff-meta">entra em todas as propostas</span></div>
      <div class="side-layout">
        <nav class="subnav">${CO_SECS.map(([k, n]) => `<button class="${k === sec ? 'on' : ''}" data-act="co-sec" data-v="${k}">${h(n)}</button>`).join('')}</nav>
        <div class="side-body">${body}</div>
      </div></div>`;
  };

  // ---------- CÂMBIO ----------
  V.rates = function () {
    const s = A.cfg();
    const fx0 = A.fxNow();
    const u = C.perUnit(A.rates(), s.rateMode);
    const rows = Object.keys(A.SOURCES).map((k) => {
      const src = A.SOURCES[k];
      const c = S.data.rateCache[k];
      const st = S.rateStatus[k];
      const on = !s.useManual && s.rateSource === k;
      const brs = (c && c.branches) || [];
      const cell = (o) => (o ? `<span class="mono">${C.fmtNum(o.buy, 0)}</span><span class="mono muted">${C.fmtNum(o.sell || o.buy, 0)}</span>` : '<span class="muted">—</span><span></span>');
      return `<div class="hrow ${on ? 'on' : ''}">
        <button class="radio ${on ? 'on' : ''}" data-act="rates-use" data-src="${k}" title="Usar esta casa" aria-label="Usar ${h(src.name)}"></button>
        <div class="hn"><b>${h(src.name)}</b><span class="ff-meta">${st === 'loading' ? 'atualizando…' : st === 'err' ? `<span class="accent">${h(S.rateErr[k])}</span>` : c ? h(A.timeAgo(c.fetchedAt)) + (c.updated && c.updated !== 'demo' ? ' · site: ' + h(c.updated) : '') : 'ainda não lida'}</span></div>
        <div class="hb">${brs.length > 1 ? `<select class="select" data-r="s" data-b="rateBranch.${k}" aria-label="Sucursal">${brs.map((b) => `<option value="${h(b.id)}" ${String(s.rateBranch[k]) === String(b.id) ? 'selected' : ''}>${h(b.name)}</option>`).join('')}</select>` : `<span class="ff-meta">${h((c && c.branchName) || '')}</span>`}</div>
        <div class="hv">${cell(c && c.pyg && c.pyg.BRL)}</div>
        <div class="hv">${cell(c && c.pyg && c.pyg.USD)}</div>
        <div class="ha"><button class="icon-btn" data-act="rates-refresh" data-src="${k}" title="Atualizar">${st === 'loading' ? '<span class="dot spin"></span>' : ICON.refresh}</button><button class="icon-btn" data-act="ext" data-url="${h(src.url)}" title="Abrir o site">${ICON.link}</button></div>
      </div>`;
    }).join('');
    const stepOpts = { PYG: [[0, 'Sem'], [100, '₲ 100'], [500, '₲ 500'], [1000, '₲ 1.000'], [5000, '₲ 5.000'], [10000, '₲ 10.000'], [50000, '₲ 50.000'], [100000, '₲ 100.000']], USD: [[0, 'Sem'], [0.5, 'US$ 0,50'], [1, 'US$ 1'], [5, 'US$ 5'], [10, 'US$ 10'], [50, 'US$ 50']], BRL: [[0, 'Sem'], [1, 'R$ 1'], [5, 'R$ 5'], [10, 'R$ 10'], [50, 'R$ 50'], [100, 'R$ 100']] };
    const ex = 2500;
    $('#view-rates').innerHTML = `<div class="page">
      <div class="page-head"><h1 class="ff-h1">Câmbio</h1><span class="ff-meta">${h(A.rateLabel())} · ${h(A.modeName(s.rateMode))}</span><div class="actions"><button class="ff-btn" data-act="rates-refresh">${ICON.refresh}Atualizar todas</button></div></div>
      <p class="hint lead-hint">Cada proposta tem uma moeda base (escolhida no passo 1): é nela que você digita os preços. O app converte para as outras moedas com a cotação da casa escolhida, aplica a folga e arredonda. É isso que aparece no PDF e embaixo de cada preço.</p>
      <div class="houses">
        <div class="hrow head"><span></span><span>Casa</span><span>Sucursal</span><span>Real · compra / venda</span><span>Dólar · compra / venda</span><span></span></div>
        ${rows}
        <div class="hrow ${s.useManual ? 'on' : ''}">
          <button class="radio ${s.useManual ? 'on' : ''}" data-act="rates-manual" title="Usar câmbio manual"></button>
          <div class="hn"><b>Manual</b><span class="ff-meta">sem internet ou cotação combinada</span></div>
          <div class="hb"></div>
          <div class="hv"><div class="affix"><span class="pre">₲</span>${A.inp('s', 'manual.BRL', s.manual.BRL, { num: true, label: '₲ por real' })}</div></div>
          <div class="hv"><div class="affix"><span class="pre">₲</span>${A.inp('s', 'manual.USD', s.manual.USD, { num: true, label: '₲ por dólar' })}</div></div>
          <div class="ha"></div>
        </div>
      </div>
      <div class="rate-grid">
        <div>
          ${E.blk('Qual lado da cotação usar', '', `${A.seg('s', 'rateMode', s.rateMode, [['protect', 'Protegido'], ['buy', 'Compra'], ['sell', 'Venda'], ['mid', 'Média']], { small: true })}
            <p class="hint">${{ protect: '<b>Protegido (recomendado):</b> o cliente paga em ₲ ou US$ e você troca para reais. Usa a venda do real e a compra do dólar — o lado que a casa cobra de você. Assim você não perde na troca.', buy: '<b>Compra:</b> usa o valor que a casa paga pela moeda.', sell: '<b>Venda:</b> usa o valor que a casa cobra pela moeda.', mid: '<b>Média:</b> meio-termo entre compra e venda.' }[s.rateMode]}</p>`)}
          ${E.blk('Folga cambial', 'opcional', `<div class="grid2">${A.field('Somar ao converter', `<div class="affix">${A.inp('s', 'spreadPct', s.spreadPct, { num: true, ph: '0' })}<span class="suf">%</span></div>`, 'Protege de variação até o dia do pagamento. Ex.: 2%.')}${A.field('Atualizar sozinho a cada', A.sel('s', 'autoRefreshMin', s.autoRefreshMin, [[0, 'Nunca'], [15, '15 min'], [30, '30 min'], [60, '1 hora'], [180, '3 horas']]))}</div>`)}
          ${E.blk('Arredondamento', 'deixa os valores redondos', `<div class="rows">
            ${['PYG', 'USD', 'BRL'].map((c) => `<div class="row r-round"><b>${C.CUR[c].sym} ${C.CUR[c].name}</b>${A.sel('s', `rounding.${c}.step`, (s.rounding[c] || {}).step || 0, stepOpts[c], { label: 'Múltiplo' })}${A.sel('s', `rounding.${c}.dir`, (s.rounding[c] || {}).dir || 'up', [['up', 'para cima'], ['near', 'mais próximo'], ['down', 'para baixo']], { label: 'Direção' })}</div>`).join('')}
          </div><span class="hint">Vale para valores convertidos. O que você digita na moeda base da proposta fica exatamente como está.</span>`)}
        </div>
        <div>
          ${E.blk('Converter', 'com tudo aplicado', `<div class="conv">
            ${A.field('Valor em reais', `<div class="affix"><span class="pre">R$</span><input class="input num" id="cv-in" inputmode="decimal" value="${h(A.numStr(S.cvVal == null ? ex : S.cvVal))}" aria-label="Valor em reais"></div>`)}
            <div class="cv-out" id="cv-out"></div>
          </div>`)}
          ${E.blk('Hoje, por unidade', h(A.modeName(s.rateMode)), `<div class="fxcard"><div><span class="ff-kicker">R$ 1</span><b class="mono">₲ ${C.fmtNum(u.BRL, 0)}</b></div><div><span class="ff-kicker">US$ 1</span><b class="mono">₲ ${C.fmtNum(u.USD, 0)}</b></div><div><span class="ff-kicker">US$ 1 em reais</span><b class="mono">R$ ${C.fmtNum(u.USD / u.BRL, 2)}</b></div></div><span class="ff-meta">${h(fx0.label)}</span>`)}
          ${historyBlock()}
        </div>
      </div></div>`;
    const ci = $('#cv-in');
    ci.oninput = () => { S.cvVal = C.parseNum(ci.value); V.ratesLive(); };
    V.ratesLive();
  };
  V.ratesLive = function () {
    const out = $('#cv-out'); if (!out) return;
    const v = S.cvVal == null ? 2500 : S.cvVal;
    const fx0 = A.fxNow();
    out.innerHTML = ['PYG', 'USD'].map((c) => `<div><span class="ff-kicker">${C.CUR[c].name}</span><b class="mono">${Number.isFinite(v) ? h(C.fmtMoney(C.convert(v, c, fx0), c)) : '—'}</b><span class="ff-meta">sem arredondar: ${Number.isFinite(v) ? h(C.fmtMoney(C.convert(v, c, fx0, true), c, { cents: c !== 'PYG' })) : '—'}</span></div>`).join('');
  };
  function historyBlock() {
    const log = S.data.rateLog.filter((x) => x.s === A.cfg().rateSource && x.BRL).slice(-40);
    if (log.length < 2) return '';
    const vals = log.map((x) => x.BRL[1] || x.BRL[0]);
    const min = Math.min(...vals), max = Math.max(...vals);
    const W = 520, H = 90;
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${max === min ? H / 2 : H - ((v - min) / (max - min)) * (H - 10) - 5}`).join(' ');
    return E.blk('Real em guaraníes', `${A.SOURCES[A.cfg().rateSource].name} · venda · últimas leituras`, `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" y1="${H - 1}" x2="${W}" y2="${H - 1}" class="ax"/><polyline points="${pts}" class="ln"/></svg><div class="spark-l mono"><span>₲ ${C.fmtNum(min, 0)}</span><span>₲ ${C.fmtNum(vals[vals.length - 1], 0)} agora</span><span>₲ ${C.fmtNum(max, 0)}</span></div>`);
  }

  // ---------- AJUSTES ----------
  V.settings = async function () {
    const s = A.cfg();
    const ver = await A.api.version();
    $('#view-settings').innerHTML = `<div class="page narrow">
      <div class="page-head"><h1 class="ff-h1">Ajustes</h1><span class="ff-meta">Precifica Viva ${h(ver)}</span></div>
      ${document.documentElement.classList.contains('em-crm') ? '' : E.blk('Aparência do app', '', A.field('Tema', A.seg('s', 'theme', s.theme, [['system', 'Igual ao Windows'], ['light', 'Claro'], ['dark', 'Escuro']], { small: true })))}
      ${E.blk('Novas propostas', 'padrões', `<div class="grid3">
        ${A.field('Prefixo do número', A.inp('s', 'numPrefix', s.numPrefix, { ph: 'VF' }), `Próxima: ${h((s.numPrefix || 'VF') + '-' + new Date().getFullYear() + '-' + String((S.data.seq.year === new Date().getFullYear() ? S.data.seq.n : 0) + 1).padStart(3, '0'))}`)}
        ${A.field('Validade', `<div class="affix">${A.inp('s', 'validDays', s.validDays, { num: true })}<span class="suf">dias</span></div>`)}
        ${A.field('Idioma', A.seg('s', 'lang', s.lang, [['pt', 'PT'], ['es', 'ES'], ['en', 'EN']], { small: true }))}
        ${A.field('Moeda base', A.seg('s', 'baseCur', s.baseCur || 'BRL', [['BRL', 'R$'], ['PYG', '₲'], ['USD', 'US$']], { small: true }), 'Já vem escolhida em cada nova proposta. Dá para trocar no passo 1.')}
        ${A.field('Impostos (para a margem)', `<div class="affix">${A.inp('s', 'taxPct', s.taxPct, { num: true, ph: '0' })}<span class="suf">%</span></div>`)}
        ${A.field('Nome do arquivo', A.inp('s', 'fileName', s.fileName), 'Use {N}, {CLIENTE}, {TITULO}, {DATA}.')}
      </div>`)}
      ${E.blk('PDF', 'padrão para novas propostas', `<div class="grid2">
        ${A.field('Fundo', A.seg('s', 'pdfTheme', s.pdfTheme, [['paper', 'Papel'], ['white', 'Branco'], ['night', 'Noite']], { small: true }))}
        ${A.field('Cor de destaque', `<div class="swatches">${['#c2311e', '#111111', '#1f4fd1', '#1e7a43', '#d9822b', '#7a3fd1'].map((c) => `<button class="sw-c ${c === s.pdfAccent ? 'on' : ''}" data-act="set-accent" data-v="${c}" style="--c:${c}"></button>`).join('')}<label class="sw-c custom"><input type="color" id="set-accent-in" value="${h(s.pdfAccent)}"></label></div>`)}
      </div>`)}
      ${document.documentElement.classList.contains('em-crm')
        ? E.blk('Seus dados', 'guardados no CRM', `<p class="hint" style="margin-top:0">Tudo fica no banco do CRM, para toda a equipe. O CRM guarda uma cópia por dia (as últimas 30). Para trazer o que está no app de PC, use "Importar a pasta do app de PC".</p>`
          + `<div class="row-btns"><button class="ff-btn" data-act="export">${ICON.down}Exportar backup</button><button class="ff-btn" data-act="import">${ICON.up}Importar backup</button></div>`)
        : E.blk('Seus dados', 'tudo fica neste computador', `<p class="hint" style="margin-top:0">O app faz uma cópia de segurança por dia (guarda as últimas 20). Para levar para outro computador, exporte e importe o arquivo.</p>
        <div class="row-btns"><button class="ff-btn" data-act="export">${ICON.down}Exportar backup</button><button class="ff-btn" data-act="import">${ICON.up}Importar backup</button><button class="ff-btn is-quiet" data-act="data-folder">${ICON.folder}Abrir pasta dos dados</button></div>`)}
      ${document.documentElement.classList.contains('em-crm') ? '' : E.blk('Atalho', '', `<div class="row-btns"><button class="ff-btn" data-act="shortcut">${ICON.shortcut}Criar atalho na Área de Trabalho</button></div>`)}
      ${E.blk('Atalhos de teclado', '', `<div class="keys">${[['Ctrl+N', 'Novo orçamento'], ['Ctrl+P', 'Salvar PDF (no editor)'], ['Ctrl+Z / Ctrl+Y', 'Desfazer / refazer'], ['Ctrl+1…8', 'Trocar de aba'], ['Alt+← / Alt+→', 'Passo anterior / próximo'], ['Esc', 'Fechar janela ou menu']].map(([k, d]) => `<div><span class="kbd mono">${k}</span><span>${d}</span></div>`).join('')}</div>`)}
    </div>`;
    const ai = $('#set-accent-in'); if (ai) ai.onchange = () => { s.pdfAccent = ai.value; A.persist(); V.settings(); };
  };

  // ---------- ações das telas ----------
  V.act = async function (act, b) {
    const d = S.data;
    switch (act) {
      case 'client-new': { const c = { id: A.uid(), company: '', name: '', phone: '', email: '', city: '', doc: '', notes: '', createdAt: Date.now() }; d.clients.unshift(c); S.sel.clients = c.id; S.clientQ = ''; A.persist(); V.clients(); setTimeout(() => { const i = $('[data-r="cl"][data-b="company"]'); if (i) i.focus(); }, 30); return true; }
      case 'client-sel': S.sel.clients = b.dataset.id; V.clients(); return true;
      case 'client-del': { const c = A.root('cl'); if (!c) return true; const n = d.proposals.filter((p) => p.clientId === c.id).length; if (n && !(await A.confirm('Excluir cliente?', `As ${n} propostas dele continuam, só perdem o vínculo com a agenda.`, 'Excluir', true))) return true; d.clients = d.clients.filter((x) => x.id !== c.id); S.sel.clients = null; A.persist(); V.clients(); A.undoToast('Cliente excluído.'); return true; }
      case 'client-newprop': newMenu(b, b.dataset.id); return true;
      case 'client-wa': { const c = A.root('cl'); const ph = String(c.phone || '').replace(/\D/g, ''); if (ph) A.api.openExternal('https://wa.me/' + ph); return true; }
      case 'ts-new': { const t = { id: A.uid(), name: '', role: '', company: '', text: '', rating: 5, photo: '', def: true }; d.testimonials.unshift(t); S.sel.testimonials = t.id; A.persist(); V.testimonials(); setTimeout(() => { const i = $('[data-r="ts"][data-b="text"]'); if (i) i.focus(); }, 30); return true; }
      case 'ts-sel': S.sel.testimonials = b.dataset.id; V.testimonials(); return true;
      case 'ts-del': { const i = d.testimonials.findIndex((t) => t.id === S.sel.testimonials); if (i >= 0) { d.testimonials.splice(i, 1); S.sel.testimonials = null; A.persist(); V.testimonials(); A.undoToast('Depoimento excluído.'); } return true; }
      case 'ts-mv': { const i = d.testimonials.findIndex((t) => t.id === S.sel.testimonials); const j = i + +b.dataset.d; if (i < 0 || j < 0 || j >= d.testimonials.length) return true; const [x] = d.testimonials.splice(i, 1); d.testimonials.splice(j, 0, x); A.persist(); V.testimonials(); return true; }
      case 'ts-photo': { const im = await A.pickImage(); if (im) { A.root('ts').photo = im.id; A.persist(); V.testimonials(); } return true; }
      case 'ts-photo-del': A.root('ts').photo = ''; A.persist(); V.testimonials(); return true;
      case 'cat-tab': S.sel.catalogTab = b.dataset.v; V.catalog(); return true;
      case 'co-sec': S.sel.company = b.dataset.v; V.company(); $('#main').scrollTop = 0; return true;
      case 'co-img': { const im = await A.pickImage(); if (im) { d.company[b.dataset.k] = im.id; A.persist(); V.company(); } return true; }
      case 'co-img-del': d.company[b.dataset.k] = ''; A.persist(); V.company(); return true;
      case 'work-img': { const im = await A.pickImage(); if (im) { d.company.works[+b.dataset.i].image = im.id; A.persist(); V.company(); } return true; }
      case 'tpl-use': A.newProposal(null, b.dataset.id); return true;
      case 'tpl-edit': E.open(b.dataset.id, 0); return true;
      case 'tpl-new': A.newTemplate(b.dataset.kind); return true;
      case 'tpl-ready': { const have = new Set(d.proposals.map((p) => p.readyId).filter(Boolean)); const add = A.readyTemplates(d).filter((t) => !have.has(t.readyId)); add.forEach((t) => d.proposals.push(t)); A.persist(); V.catalog(); A.toast(`${add.length} modelo${add.length === 1 ? '' : 's'} pronto${add.length === 1 ? '' : 's'} de volta.`, 'ok'); return true; }
      case 'tpl-more': { const t = d.proposals.find((x) => x.id === b.dataset.id); if (!t) return true; A.menu(b, [{ label: 'Usar modelo', icon: ICON.right, run: () => A.newProposal(null, t.id) }, { label: 'Editar', icon: ICON.edit, run: () => E.open(t.id, 0) }, { label: 'Duplicar', icon: ICON.copy, run: () => A.duplicateTemplate(t.id) }, '-', { label: 'Excluir modelo', icon: ICON.trash, run: () => A.deleteProposal(t.id) }]); return true; }
      case 'cat-suggest': {
        const have = new Set(d.catalog.items.map((x) => (x.name || '').trim().toLowerCase()));
        const miss = SUGGESTED.filter(([n]) => !have.has(n.toLowerCase()));
        const r = await A.modal('Serviços sugeridos', `<p class="hint" style="margin-top:0">Serviços comuns em produtora que ainda não estão no seu catálogo. Marque os que você oferece — entram sem preço, para você preencher.</p><div class="rows chk-rows">${miss.map(([n, de, u, c], i) => `<label class="row r-chk"><input type="checkbox" data-sg="${i}" checked><b>${h(n)}</b><span class="muted">${h(de)} · ${h(c)} · por ${h(u)}</span></label>`).join('')}</div>`, [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }, { id: 'ok', label: 'Adicionar marcados', cls: 'is-primary' }], { wide: true });
        if (!r || r.id !== 'ok') return true;
        const pick = [...r.root.querySelectorAll('[data-sg]:checked')].map((x) => miss[+x.dataset.sg]);
        pick.forEach(([name, desc, unit, cat]) => d.catalog.items.push({ id: A.uid(), name, desc, unit, price: '', cost: '', cat }));
        A.persist(); V.catalog(); A.toast(`${pick.length} serviço${pick.length === 1 ? '' : 's'} adicionado${pick.length === 1 ? '' : 's'}.`, 'ok');
        return true;
      }
      case 'served-logo': { const im = await A.pickImage(); if (im) { d.company.served[+b.dataset.i].logo = im.id; A.persist(); V.company(); } return true; }
      case 'tx-lang': S.sel.txLang = b.dataset.v; V.company(); return true;
      case 'rates-manual': A.cfg().useManual = true; A.persist(); A.renderRateChip(); V.rates(); return true;
      case 'ext': A.api.openExternal(b.dataset.url); return true;
      case 'set-accent': A.cfg().pdfAccent = b.dataset.v; A.persist(); V.settings(); return true;
      case 'export': { const f = await A.api.saveFile(JSON.stringify(d, null, 1), `Precifica Viva backup ${C.isoDay(new Date())}.json`, [{ name: 'Backup', extensions: ['json'] }]); if (f) A.toast('Backup exportado.', 'ok'); return true; }
      case 'import': {
        const txt = await A.api.openFile([{ name: 'Backup', extensions: ['json'] }]);
        if (!txt) return true;
        let nd; try { nd = JSON.parse(txt); } catch (e) { A.toast('Esse arquivo não é um backup válido.', 'err'); return true; }
        if (!nd || !nd.settings || !Array.isArray(nd.proposals)) { A.toast('Esse arquivo não é um backup do Precifica Viva.', 'err'); return true; }
        if (!(await A.confirm('Substituir tudo pelo backup?', `O backup tem ${nd.proposals.length} propostas e ${(nd.clients || []).length} clientes. O que está aqui agora será trocado (dá para desfazer).`, 'Importar', true))) return true;
        A.checkpoint(); S.data = A.boot.normalize(nd); A.persist(true); A.applyTheme(); A.go('home'); A.toast('Backup importado.', 'ok'); return true;
      }
      case 'data-folder': A.api.openDataFolder(); return true;
      case 'shortcut': { const ok = await A.api.createShortcut(); A.toast(ok ? 'Atalho criado na Área de Trabalho.' : 'Não consegui criar o atalho.', ok ? 'ok' : 'err'); return true; }
    }
    return false;
  };

  // ---------- teclado ----------
  document.addEventListener('keydown', (e) => {
    const inField = e.target.matches('input,textarea,select,[contenteditable]');
    const mod = e.ctrlKey || e.metaKey;
    if ($('.backdrop')) return;
    if (mod && !e.shiftKey && e.key.toLowerCase() === 'z' && !inField) { e.preventDefault(); A.undo(); return; }
    if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')) && !inField) { e.preventDefault(); A.redo(); return; }
    if (mod && e.key.toLowerCase() === 'n') { e.preventDefault(); newMenu($('#tabs .tab') || { x: 200, y: 50 }); return; }
    if (mod && e.key.toLowerCase() === 'p' && S.view === 'edit') { e.preventDefault(); E.savePdf(false); return; }
    if (mod && /^[1-8]$/.test(e.key)) { e.preventDefault(); A.go(TABS[+e.key - 1].id); return; }
    if (e.altKey && S.view === 'edit' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const n = S.step + (e.key === 'ArrowRight' ? 1 : -1); E.goStep(n); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.prow,.arow')) { e.preventDefault(); e.target.click(); }
  });

  // ---------- início ----------
  async function start() {
    let d = null;
    try { d = await A.api.load(); } catch (e) { console.error(e); }
    S.data = A.boot.normalize(d);
    A.applyTheme();
    $('#brand').innerHTML = `<span class="mark"></span><span class="word">Viva<i>PRECIFICA</i></span>`;
    $('#ratechip').dataset.act = 'ratechip';
    $$('#winbtns [data-win]').forEach((b) => (b.onclick = () => A.api.win(b.dataset.win)));
    $('#btn-undo').onclick = A.undo; $('#btn-redo').onclick = A.redo;
    if (!A.api.isElectron) $('#winbtns').style.display = 'none';
    A.renderRateChip();
    A.go('home');
    A.checkpoint();
    A.renderHistBtns();
    const s = A.cfg();
    const c = S.data.rateCache[s.rateSource];
    if (!c || A.ageMin(c.fetchedAt) > 10) A.refreshRates();
    A.scheduleAuto();
    window.__S = S;
  }
  A.start = start;
  start();
})();
