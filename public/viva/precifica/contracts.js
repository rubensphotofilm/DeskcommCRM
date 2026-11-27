/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
/* Precifica Viva — contratos: assistente a partir do orçamento aprovado, verificação de dados, PDF e versões */
(function () {
  'use strict';
  const A = window.App;
  const C = A.C, S = A.S, h = A.h, $ = A.$, $$ = A.$$, ICON = A.ICON, E = A.editor, CT = window.ContractDoc;
  const K = (A.contracts = {});
  const V = A.views;

  const STEPS = [
    { id: 'prop', name: 'Orçamento aprovado' },
    { id: 'parts', name: 'Partes' },
    { id: 'terms', name: 'Tipo e prazos' },
    { id: 'rights', name: 'Direitos e cuidados' },
    { id: 'review', name: 'Revisar e gerar' },
  ];
  K.CFG_DEF = {
    revisions: 2, revisionPrice: '', approvalDays: 5, deliveryDays: 15, depositPct: 50, finePct: 10, interestPct: 1, suspendDays: 15,
    cancelDays: 7, cancelFeePct: 50, retentionDays: 90, noticeDays: 30, exitPct: 30, payDay: 10, payDays: 15,
    forumPY: 'Ciudad del Este', forumBR: 'Foz do Iguaçu/PR', readjust: true, rights: 'license', media: ['social', 'site', 'ads'], territory: 'country',
    licenseYears: 0, raw: 'no', portfolio: true, credit: true, people: 'client', authBy: 'client', minors: false, music: 'viva', drone: false, refund: 'none', imageForm: true,
  };

  const P = () => S.data.proposals;
  K.cur = () => S.data.contracts.find((k) => k.id === S.contractId) || null;
  K.propOf = (k) => (k ? S.data.proposals.find((p) => p.id === k.proposalId) || null : null);
  K.ofProposal = (p) => (S.data.contracts || []).filter((k) => k.proposalId === p.id).sort((a, b) => b.createdAt - a.createdAt);
  K.isLocked = () => { const k = K.cur(); return !!(k && (k.locked || k.signedAt)); };
  const fxOf = (p) => A.fxFor(p);
  const ctxOf = (k, forPdf) => {
    const p = K.propOf(k);
    const pm = (E.payIds ? E.payIds(p) : []).map((id) => S.data.payMethods.find((m) => m.id === id)).filter(Boolean);
    const img = forPdf ? null : (id) => A.imgUrl(id, () => K.preview()) || '';
    return { k, p, data: S.data, fx: fxOf(p), payMethods: pm, img };
  };

  // ---------- documentos ----------
  const digits = (s) => String(s || '').replace(/\D/g, '');
  K.validCPF = function (s) {
    const d = digits(s);
    if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    for (let t = 9; t < 11; t++) { let sum = 0; for (let i = 0; i < t; i++) sum += +d[i] * (t + 1 - i); if ((sum * 10) % 11 % 10 !== +d[t]) return false; }
    return true;
  };
  // aceita o CNPJ alfanumérico (letras nas 12 primeiras posições)
  K.validCNPJ = function (s) {
    const x = String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (x.length !== 14 || !/^[0-9A-Z]{12}\d{2}$/.test(x) || /^(\d)\1+$/.test(x)) return false;
    const val = (c) => c.charCodeAt(0) - 48;
    const dv = (n) => { const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; let t = 0; for (let i = 0; i < n; i++) t += val(x[i]) * w[i]; const r = t % 11; return r < 2 ? 0 : 11 - r; };
    return dv(12) === +x[12] && dv(13) === +x[13];
  };
  K.rucDV = function (base) { let k = 2, t = 0; for (let i = base.length - 1; i >= 0; i--) { t += +base[i] * k; k = k >= 11 ? 2 : k + 1; } const r = t % 11; return r > 1 ? 11 - r : 0; };
  K.validRUC = function (s) { const m = String(s || '').replace(/[\s.]/g, '').match(/^(\d{3,9})-?(\d)$/); return !!m && K.rucDV(m[1]) === +m[2]; };
  K.fmtDoc = function (t, s) {
    const d = digits(s);
    if (t === 'cpf' && d.length === 11) return d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
    if (t === 'cnpj') { const x = String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (x.length === 14) return x.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5'); }
    if (t === 'ruc') { const m = String(s || '').replace(/[\s.]/g, '').match(/^(\d{3,9})-?(\d)$/); if (m) return `${m[1]}-${m[2]}`; }
    return String(s || '').trim();
  };
  K.docCheck = function (t, s) {
    if (!String(s || '').trim()) return null;
    if (t === 'cpf') return K.validCPF(s) ? null : 'CPF inválido: os dígitos verificadores não batem. Confira a digitação.';
    if (t === 'cnpj') return K.validCNPJ(s) ? null : 'CNPJ inválido: os dígitos verificadores não batem. Confira a digitação.';
    if (t === 'ruc') return K.validRUC(s) ? null : 'RUC inválido: o dígito verificador (depois do traço) não bate. Confira na constância de RUC.';
    if (t === 'ci') return /^\d{5,9}$/.test(digits(s)) && digits(s) === String(s).replace(/[\s.]/g, '') ? null : 'CI deve ter só números (5 a 9 dígitos).';
    return null;
  };
  K.guessDocType = (doc, country) => { const d = digits(doc); if (/-\d$/.test(String(doc || '').trim()) || (country === 'PY' && d.length >= 6 && d.length <= 10 && /-/.test(doc))) return 'ruc'; if (d.length === 14 || /[A-Z]/i.test(String(doc || '').replace(/[^0-9A-Z]/gi, ''))) return 'cnpj'; if (d.length === 11) return 'cpf'; return country === 'BR' ? 'cnpj' : 'ruc'; };

  // ---------- nomes suspeitos ----------
  const SUFFIX = /\b(ltda|s\/?a|s\.a\.?|sa|s\.?r\.?l\.?|srl|e\.?a\.?s\.?|eas|eireli|me|epp|mei|ei|slu|s\.?a\.?e\.?c\.?a\.?|saeca|cia|companhia|compañía|sociedade|sociedad|cooperativa|associação|asociación|fundação|fundación|instituto|universidade|universidad|colégio|colegio|escola|escuela|igreja|iglesia|clube|club|condomínio|prefeitura|municipalidad|ministério|ministerio|gobernación|unipessoal)\b/i;
  const NICK = new Set('juninho junior paty gabi dani fer rafa ju lu tati nando beto chico zé ze pepe paco lalo tito bebeto guga duda bia manu malu dudu nene nenê lulu kiko quique toni tony marcão marcao gordo flaco negro chino tio tia'.split(' '));
  const NOT_NICK = new Set('benito anita rita margarita juanita marita anselmo carlito'.split(' '));
  K.nameIssues = function (name, kind, shortName) {
    const s = String(name || '').trim();
    if (!s) return [];
    const out = [];
    const words = s.split(/\s+/);
    if (/\d/.test(s) && kind === 'pf') out.push('tem números no nome');
    if (/^(dr|dra|sr|sra|srta|seu|dona|don|doña|prof|profa|lic|ing|arq)\.?\s/i.test(s)) out.push('começa com título (Dr., Sr., Lic.…) — use o nome como está no documento');
    const nick = words.find((w) => { const x = w.toLowerCase().replace(/[^a-zà-ÿ]/g, ''); return NICK.has(x) || (!NOT_NICK.has(x) && x.length >= 5 && /(zinh[oa]|inh[oa]|cit[oa])$/.test(x)); });
    if (nick) out.push(`“${nick}” parece apelido ou diminutivo`);
    if (kind === 'pf') {
      if (words.length < 2) out.push('só um nome — use o nome completo do documento');
    } else {
      if (s.length <= 5 && words.length === 1) out.push('parece sigla ou nome curto');
      if (!SUFFIX.test(s)) out.push('não tem o tipo de empresa (Ltda, S.A., S.R.L., E.A.S.…) — razão social costuma ter');
      if (shortName && s.toLowerCase() === String(shortName).trim().toLowerCase() && !SUFFIX.test(s)) out.push('é igual ao nome do orçamento, que costuma ser o nome fantasia');
    }
    return out;
  };

  // ---------- criar ----------
  function nextNumber() {
    const y = new Date().getFullYear();
    const seq = S.data.ctSeq && S.data.ctSeq.year === y ? S.data.ctSeq : { year: y, n: 0 };
    seq.n += 1; S.data.ctSeq = seq;
    return `CT-${y}-${String(seq.n).padStart(3, '0')}`;
  }
  function guessType(p, pk) {
    if (p.kind === 'packages' && pk) return C.planInfo(pk).kind;
    const txt = [p.title, p.objective, p.scope, ...(p.groups || []).flatMap((g) => [g.title, ...(g.items || []).map((i) => i.name)])].join(' ');
    return /evento|cobertura|casamento|boda|aniversário|cumpleaños|show|congresso|congreso|feira|feria|formatura|graduación|aftermovie|festa|fiesta/i.test(txt) ? 'event' : 'project';
  }
  K.forProposal = function (p) {
    const ks = K.ofProposal(p);
    if (ks.length) { K.open(ks[0].id); return ks[0]; }
    return K.create(p);
  };
  K.create = function (p) {
    const d = S.data;
    const cl = A.clientOf(p) || {};
    const pk = p.kind === 'packages' ? p.packages.find((x) => x.id === p.chosenPackageId) || p.packages.find((x) => x.featured) || p.packages[0] : null;
    const pi = pk ? C.planInfo(pk) : null;
    const doc = cl.doc || '';
    const dd = digits(doc);
    const country = dd.length === 14 || dd.length === 11 ? 'BR' : /-\d$/.test(doc.trim()) ? 'PY' : p.base === 'BRL' ? 'BR' : 'PY';
    const cfg = Object.assign({}, K.CFG_DEF, A.clone(d.contractCfg || {}));
    const parts = (p.payParts || []).filter((x) => C.n0(x.pct) > 0);
    const type = guessType(p, pk);
    const src = {};
    const client = {
      kind: cl.kind || (cl.company || p.clientName ? 'pj' : 'pf'),
      legalName: cl.legalName || cl.company || p.clientName || cl.name || '',
      docType: cl.docType || K.guessDocType(doc, country), doc,
      address: cl.address || '', city: cl.city || '', country,
      repName: cl.repName || p.contactName || (cl.company ? cl.name : '') || '', repRole: cl.repRole || '', repDoc: cl.repDoc || '', repDocType: cl.repDocType || (country === 'BR' ? 'cpf' : 'ci'),
      email: cl.email || '', phone: cl.phone || '', consumer: false,
    };
    ['legalName', 'doc', 'address', 'city', 'repName', 'repDoc'].forEach((f) => { if (client[f]) src[f] = cl.legalName && f === 'legalName' ? 'cadastro do cliente' : f === 'legalName' || f === 'repName' ? 'orçamento' : 'cadastro do cliente'; });
    const k = {
      id: A.uid(), number: nextNumber(), proposalId: p.id, proposalVer: p.approvedVer || p.ver || 1,
      createdAt: Date.now(), updatedAt: Date.now(), ver: 1, locked: false, versions: [], signedAt: null, pdfPath: '',
      lang: p.lang === 'es' ? 'es' : country === 'PY' && p.lang === 'es' ? 'es' : 'pt', country, cur: p.base || 'BRL', type,
      packageId: pk ? pk.id : null, extras: [], client, src, ok: {}, lookup: null,
      cond: Object.assign(cfg, {
        start: C.isoDay(new Date()), months: pi && pi.months ? pi.months : '', renew: pk ? pk.renew || 'auto' : 'auto',
        useParts: parts.length > 0 && Math.abs(parts.reduce((a, x) => a + C.n0(x.pct), 0) - 100) < 0.01,
        eventDate: '', eventHours: '', eventPlace: '', overtime: '', shootDates: '', endClient: '', freelaPay: 'after',
      }),
      clauses: { off: {}, edit: {}, extra: [] }, sign: 'electronic', signDate: '',
    };
    if (country === 'BR' && client.kind === 'pf') k.cond.finePct = 2;
    d.contracts.unshift(k);
    A.persist();
    K.open(k.id, 0);
    A.toast(`Contrato ${k.number} criado a partir de ${p.number}. Confira cada passo.`, 'ok');
    return k;
  };
  K.open = function (id, step) {
    S.contractId = id;
    S.ctStep = step == null ? S.ctStep || 0 : step;
    if (S.ctOpenId !== id) { S.ctStep = step == null ? 0 : step; S.ctOpenId = id; }
    A.go('contract');
  };
  K.remove = async function (id) {
    const i = S.data.contracts.findIndex((k) => k.id === id);
    if (i < 0) return;
    const k = S.data.contracts[i];
    if (!(await A.confirm(`Excluir o contrato ${k.number}?`, k.signedAt ? 'Ele está marcado como assinado. O PDF que você já salvou continua na pasta.' : 'O orçamento continua como está. Dá para desfazer com Ctrl+Z.', 'Excluir', true))) return;
    S.data.contracts.splice(i, 1);
    A.persist();
    if (S.view === 'contract') { S.listMode = 'contracts'; A.go('list'); } else A.rerender();
    A.undoToast(`Contrato ${k.number} excluído.`);
  };

  // ---------- voltar ao contrato ----------
  K.backChip = function () {
    if (!S.backTo || S.view === 'contract') return '';
    const k = S.data.contracts.find((x) => x.id === S.backTo.id);
    if (!k) { S.backTo = null; return ''; }
    return `<button class="backto" data-act="ct-backto" title="Voltar para onde você estava no contrato">${ICON.left}<span>Voltar ao contrato <b class="mono">${h(k.number)}</b></span><i data-act="ct-backto-x" title="Fechar">×</i></button>`;
  };

  // ---------- estado do contrato ----------
  K.state = (k) => (k.signedAt ? { id: 'signed', name: 'Assinado', dot: 'live' } : k.locked ? { id: 'done', name: 'Gerado', dot: 'on' } : k.versions.length ? { id: 'edit', name: `Editando v${k.ver}`, dot: 'warn' } : { id: 'draft', name: 'Rascunho', dot: '' });
  K.rowChip = function (p) {
    const ks = K.ofProposal(p);
    if (!ks.length) return '';
    const k = ks[0], st = K.state(k);
    return `<button class="ctag" data-act="ct-open" data-id="${k.id}" title="Abrir contrato"><span class="dot ${st.dot}"></span>${h(k.number)} · ${h(st.name.toLowerCase())}${k.signedAt ? ' em ' + h(C.fmtDate(k.signedAt)) : ''}</button>`;
  };
  K.headBtn = function (p) {
    const ks = K.ofProposal(p);
    return ks.length ? `<button class="ff-btn is-small" data-act="ct-open" data-id="${ks[0].id}">${ICON.book}${h(ks[0].number)}</button>` : `<button class="ff-btn is-small is-accent" data-act="ct-new" data-id="${p.id}">${ICON.book}Gerar contrato</button>`;
  };

  // ---------- verificação ----------
  const FIELD_NAMES = { legalName: 'Nome legal / razão social', doc: 'Documento', address: 'Endereço', city: 'Cidade', repName: 'Representante legal', repDoc: 'Documento do representante' };
  K.checks = function (k) {
    const out = [];
    const add = (lvl, step, msg, field, fix) => out.push({ lvl, step, msg, field, fix });
    const p = K.propOf(k);
    if (!p) { add('err', 0, 'O orçamento deste contrato foi excluído.'); return out; }
    const cl = k.client || {};
    const co = S.data.company;
    const m = CT.money(k, p);
    // 0 — orçamento
    if (!p.locked) add('err', 0, `A v${p.ver} do orçamento está em edição. Conclua os ajustes ou descarte para o contrato usar uma versão fechada.`);
    if (!k.ok.scope) add('err', 0, 'Responda se houve alguma mudança na negociação.');
    if (p.kind === 'packages' && !m.pk) add('err', 0, 'Escolha o pacote que o cliente fechou.');
    if (!m.total && !m.per) add('err', 0, 'O valor do contrato está zerado.');
    if (p.status !== 'won') add('info', 0, 'Ao gerar o contrato, o orçamento passa para Aprovado.');
    const av = (p.versions || []).find((v) => v.n === (p.approvedVer || k.proposalVer));
    if (av && p.kind === 'packages' && m.pk) {
      const opk = (av.snap.packages || []).find((x) => x.id === m.pk.id);
      if (opk && C.packagePrice(opk) !== C.packagePrice(m.pk)) add('warn', 0, `O preço de “${m.pk.name}” mudou desde a versão aprovada (v${av.n}): ${A.money(C.packagePrice(opk), p.base)} → ${A.money(C.packagePrice(m.pk), p.base)}.`);
    }
    const won = (p.statusLog || []).filter((x) => x.s === 'won').pop();
    if (won && A.validUntil) { const vu = A.validUntil(p); if (vu && C.isoDay(new Date(won.at)) > C.isoDay(vu)) add('warn', 0, `A proposta já estava vencida quando foi aprovada (validade até ${C.fmtDate(vu)}). Confira se os preços ainda valem.`); }
    if (k.cur !== (p.base || 'BRL')) add('info', 0, `Valores convertidos de ${C.CUR[p.base || 'BRL'].sym} para ${C.CUR[k.cur].sym} pelo câmbio da proposta (${(fxOf(p) || {}).label || 'hoje'}).`);
    // 1 — partes
    const need = (f, label) => { if (!String(cl[f] || '').trim()) add('err', 1, `Falta: ${label}.`, f); };
    need('legalName', cl.kind === 'pf' ? 'nome completo do contratante' : 'razão social do contratante');
    need('doc', `${CT.docLabel(cl.docType, 'pt')} do contratante`);
    need('address', 'endereço do contratante');
    if (cl.kind !== 'pf') need('repName', 'quem assina pela empresa (representante legal)');
    const dc = K.docCheck(cl.docType, cl.doc); if (dc) add('err', 1, dc, 'doc');
    if (cl.kind !== 'pf' && cl.repDoc) { const rc = K.docCheck(cl.repDocType, cl.repDoc); if (rc) add('warn', 1, 'Representante: ' + rc, 'repDoc'); }
    Object.keys(k.src || {}).forEach((f) => { if (!k.ok[f] && String(cl[f] || '').trim()) add('err', 1, `“${FIELD_NAMES[f] || f}” veio do ${k.src[f]}: confirme se está certo ou corrija.`, f); });
    K.nameIssues(cl.legalName, cl.kind, p.clientName).forEach((x) => add('warn', 1, `${cl.kind === 'pf' ? 'Nome' : 'Razão social'}: ${x}.`, 'legalName'));
    if (cl.kind !== 'pf') K.nameIssues(cl.repName, 'pf').forEach((x) => add('warn', 1, `Representante: ${x}.`, 'repName'));
    if (cl.kind !== 'pf' && !cl.repDoc) add('warn', 1, 'Falta o documento de quem assina pela empresa.', 'repDoc');
    if (cl.kind === 'pj' && cl.docType === 'cpf') add('warn', 1, 'Empresa com CPF? Para empresa o documento é CNPJ.', 'doc');
    if (cl.kind === 'pf' && cl.docType === 'cnpj') add('warn', 1, 'Pessoa física com CNPJ? Confira se não é uma empresa.', 'doc');
    if (k.country === 'BR' && (cl.docType === 'ruc' || cl.docType === 'ci')) add('info', 1, 'Cliente com documento paraguaio num contrato pelas leis do Brasil. Confira o país do contrato.');
    if (k.country === 'PY' && (cl.docType === 'cnpj' || cl.docType === 'cpf')) add('info', 1, 'Cliente com documento brasileiro num contrato pelas leis do Paraguai. Está certo se a Viva preferir o foro de Ciudad del Este.');
    if (k.lookup && k.lookup.razao && cl.legalName && k.lookup.razao.toLowerCase() !== cl.legalName.trim().toLowerCase()) add('warn', 1, `A razão social na Receita é “${k.lookup.razao}”, diferente da digitada.`, 'legalName');
    if (k.lookup && k.lookup.situacao && !/ativa/i.test(k.lookup.situacao)) add('warn', 1, `Na Receita, o CNPJ está com situação “${k.lookup.situacao}”.`, 'doc');
    const coNeed = [['legalName', 'razão social da Viva'], ['doc', 'RUC da Viva'], ['address', 'endereço da Viva'], ['repName', 'quem assina pela Viva']].filter(([f]) => !String(co[f] || '').trim());
    if (coNeed.length) add('err', 1, `Dados da Viva para contrato: falta ${coNeed.map((x) => x[1]).join(', ')}.`, 'co');
    if (co.doc && (co.docType || 'ruc') === 'ruc' && !K.validRUC(co.doc)) add('warn', 1, 'O RUC da Viva não passa na conferência do dígito verificador.', 'co');
    // 2 — tipo e prazos
    const t = k.type;
    if (t === 'event' && !k.cond.eventDate) add('err', 2, 'Falta a data do evento.');
    if (CT.isRec(t) && !k.cond.start) add('err', 2, 'Falta a data de início.');
    if (CT.isRec(t) && p.kind !== 'packages') add('warn', 2, 'Tipo de plano, mas o orçamento é avulso: confira o tipo de contrato.');
    if (m.pi && CT.isRec(t) && m.pi.kind !== t) add('warn', 2, `O pacote é “${planLabel(m.pi)}”, mas o tipo escolhido é “${CT.TYPES[t].pt}”.`);
    if (m.pi && !CT.isRec(t) && m.pi.recurring && t !== 'freela') add('warn', 2, 'O pacote é recorrente, mas o tipo escolhido é de serviço único.');
    if (k.country === 'BR' && cl.consumer && C.n0(k.cond.finePct) > 2) add('warn', 2, `Cliente consumidor no Brasil: a multa por atraso deve ser de no máximo 2% (está ${C.n0(k.cond.finePct)}%).`, null, 'ct-fix-fine');
    // 3 — direitos
    if (k.cond.minors && !k.cond.imageForm) add('warn', 3, 'Há menores na gravação: inclua o modelo de autorização (Anexo II) para os pais assinarem.');
    if (k.cond.drone && k.country === 'BR') add('info', 3, 'Drone no Brasil: antes do voo, confira cadastro no SISANT, autorização no SARPAS e seguro RETA.');
    if (k.cond.drone && k.country === 'PY') add('info', 3, 'Drone no Paraguai: confira a permissão da DINAC antes do voo.');
    if (t === 'freela' && k.cond.portfolioFreela) add('info', 3, 'Freela com uso no portfólio: só use depois da autorização por escrito do contratante.');
    if (!(k.cond.media || []).length && t !== 'freela') add('err', 3, 'Marque pelo menos um lugar onde o cliente pode usar o material.');
    return out;
  };
  const planLabel = (pi) => ({ project: 'serviço único', monthly: 'pago por mês', upfront: 'pago à vista', installments: 'parcelado' })[pi.kind] || '';
  const fieldIssues = (k, f) => K.checks(k).filter((c) => c.field === f && c.lvl !== 'info');

  // ---------- versões ----------
  const snapK = (k) => { const c = A.clone(k); delete c.versions; return c; };
  function diffK(a, b) {
    const out = [];
    if (!a) return out;
    if (a.type !== b.type) out.push(`Tipo: ${CT.TYPES[a.type].pt} → ${CT.TYPES[b.type].pt}`);
    if (a.proposalVer !== b.proposalVer) out.push(`Orçamento: v${a.proposalVer} → v${b.proposalVer}`);
    if (a.packageId !== b.packageId) out.push('Pacote trocado');
    if (JSON.stringify(a.extras) !== JSON.stringify(b.extras)) out.push('Opcionais alterados');
    if (a.cur !== b.cur) out.push(`Moeda: ${a.cur} → ${b.cur}`);
    if (a.country !== b.country) out.push(`País: ${a.country} → ${b.country}`);
    if (a.lang !== b.lang) out.push(`Idioma: ${a.lang.toUpperCase()} → ${b.lang.toUpperCase()}`);
    const cf = Object.keys(FIELD_NAMES).filter((f) => (a.client || {})[f] !== (b.client || {})[f]);
    if (cf.length) out.push(`Dados do cliente: ${cf.map((f) => FIELD_NAMES[f].toLowerCase()).join(', ')}`);
    const cc = Object.keys(Object.assign({}, a.cond, b.cond)).filter((x) => JSON.stringify(a.cond[x]) !== JSON.stringify(b.cond[x]));
    if (cc.length) out.push(`Condições: ${cc.length} mudança${cc.length === 1 ? '' : 's'}`);
    if (JSON.stringify(a.clauses) !== JSON.stringify(b.clauses)) out.push('Cláusulas alteradas');
    return out;
  }
  K.startNewVersion = function (k) {
    if (!k || !k.locked) return;
    if (k.signedAt) { A.toast('Este contrato está marcado como assinado. Desmarque para fazer uma nova versão.'); return; }
    k.locked = false; k.ver = (k.versions[k.versions.length - 1] || { n: k.ver }).n + 1; k.updatedAt = Date.now();
    A.persist(); K.rerender();
    A.toast(`Editando a v${k.ver} do contrato. A v${k.ver - 1} continua no histórico.`, 'ok');
  };
  K.lockedToast = function () {
    const k = K.cur();
    if (k && k.signedAt) A.toast('Contrato assinado: não dá para mudar. Para alterar, faça um aditivo ou desmarque “assinado”.');
    else A.toast(`A v${k.ver} do contrato já foi gerada e está travada.`, '', { label: `Criar v${k.ver + 1}`, run: () => K.startNewVersion(k) });
  };
  K.history = function (k) {
    const rows = k.versions.slice().reverse().map((v) => `<div class="hv"><div class="hv-h"><b>v${v.n}</b><span class="ff-meta">${h(new Date(v.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }))} · orçamento v${v.snap.proposalVer}</span><span class="sp"></span>${v.pdfPath ? `<button class="ff-btn is-small" data-hv="open" data-n="${v.n}">${ICON.pdf}Abrir PDF</button>` : ''}</div>${v.summary && v.summary.length ? `<ul class="hv-l">${v.summary.map((x) => `<li>${h(x)}</li>`).join('')}</ul>` : `<span class="hint">${v.n === 1 ? 'Primeira versão.' : 'Sem mudanças.'}</span>`}</div>`).join('');
    A.modal(`Histórico do contrato ${k.number}`, rows || '<p class="hint">Nenhuma versão gerada ainda.</p>', [{ id: 'ok', label: 'Fechar', cls: 'is-primary' }], {
      wide: true,
      onOpen: (bd) => bd.addEventListener('click', (e) => { const b = e.target.closest('[data-hv]'); if (!b) return; const v = k.versions.find((x) => x.n === +b.dataset.n); if (v) A.api.openPath(v.pdfPath).then((ok) => { if (!ok) A.toast('Não encontrei o PDF dessa versão (foi movido?).', 'err'); }); }),
    });
  };

  // ---------- ajustes no orçamento (nova versão) ----------
  K.adjust = function (k) {
    const p = K.propOf(k);
    if (!p) return;
    S.adjust = { contractId: k.id, proposalId: p.id };
    E.open(p.id, 1);
    if (p.locked) A.startNewVersion(p);
  };
  K.adjustBanner = function (p) {
    if (!S.adjust || S.adjust.proposalId !== p.id) return '';
    const k = S.data.contracts.find((x) => x.id === S.adjust.contractId);
    if (!k) { S.adjust = null; return ''; }
    return `<div class="adjbar"><span class="dot warn"></span><div><b>Ajustando o orçamento para o contrato ${h(k.number)}</b><span>Mude aqui o que foi negociado (itens, quantidades, preços, pacote). Ao concluir, as mudanças viram a v${p.ver} e o contrato passa a usar ela.</span></div><button class="ff-btn is-small is-quiet" data-act="ct-adj-cancel">Cancelar ajustes</button><button class="ff-btn is-small is-accent" data-act="ct-adj-done">${ICON.check}Concluir e voltar ao contrato</button></div>`;
  };
  async function adjustDone() {
    const k = S.data.contracts.find((x) => x.id === (S.adjust || {}).contractId);
    const p = k && K.propOf(k);
    if (!k || !p) { S.adjust = null; return; }
    if (!p.locked) A.recordVersion(p, '');
    const v = p.versions[p.versions.length - 1];
    p.approvedVer = p.ver;
    if (p.status === 'won') (p.statusLog || (p.statusLog = [])).push({ s: 'won', at: Date.now(), ver: p.ver });
    k.proposalVer = p.ver; k.ok.scope = true; k.adjNote = v && v.summary ? v.summary : [];
    if (p.kind === 'packages' && !p.packages.some((x) => x.id === k.packageId)) k.packageId = (p.packages[0] || {}).id || null;
    k.extras = (k.extras || []).filter((id) => p.extras.some((x) => x.id === id));
    S.adjust = null;
    A.persist();
    K.open(k.id, 0);
    A.toast(`Ajustes guardados como v${p.ver} do orçamento. O contrato agora usa a v${p.ver}.`, 'ok');
  }
  async function adjustCancel() {
    const k = S.data.contracts.find((x) => x.id === (S.adjust || {}).contractId);
    const p = k && K.propOf(k);
    if (p && !p.locked && p.versions.length) { await A.discardVersion(p); if (!p.locked) return; }
    S.adjust = null;
    if (k) K.open(k.id, 0); else A.go('list');
  }

  // ---------- render ----------
  K.render = function () {
    const k = K.cur();
    if (!k) { A.go('list'); return; }
    const p = K.propOf(k);
    const root = $('#view-contract');
    const open = A.cfg().previewOpen !== false;
    if (!root.querySelector('.ed') || root.dataset.kid !== k.id) {
      root.dataset.kid = k.id;
      root.innerHTML = `<div class="ed ${open ? '' : 'no-prev'}">
        <div class="ed-head" id="ct-head"></div>
        <nav class="ed-steps" id="ct-steps" role="tablist"></nav>
        <div class="ed-body">
          <div class="ed-form" id="ct-form"></div>
          <aside class="ed-prev" id="ct-prev">
            <div class="pv-bar"><span class="ff-kicker">Prévia do contrato</span><span class="ff-meta" id="ct-pvmeta"></span><span class="sp"></span><button class="icon-btn" data-act="ct-pv" title="Esconder prévia">${ICON.x}</button></div>
            <div class="pv-wrap" id="ct-wrap"><iframe id="ct-frame" title="Prévia do contrato" tabindex="-1"></iframe></div>
          </aside>
        </div>
        <div class="ff-band ed-band" id="ct-band"></div>
      </div>`;
      const wrap = $('#ct-wrap'), fr = $('#ct-frame');
      const fit = () => { if (!wrap.clientWidth) return; const sc = Math.min(1.2, (wrap.clientWidth - 8) / 860); fr.style.transform = `scale(${sc})`; fr.style.height = Math.ceil(wrap.clientHeight / sc) + 'px'; };
      new ResizeObserver(fit).observe(wrap); fit();
      fr.addEventListener('load', () => { if (K._pvY != null) { try { fr.contentWindow.scrollTo(0, K._pvY); } catch (e) { /* */ } } });
    }
    root.querySelector('.ed').classList.toggle('no-prev', !open);
    if (!p) { $('#ct-form').innerHTML = '<div class="ed-inner"><div class="ff-empty"><b>O orçamento deste contrato foi excluído.</b><span>Dá para excluir o contrato pelo menu ⋯.</span></div></div>'; }
    renderAll();
    K.preview(true);
  };
  function renderAll() { renderHead(); renderSteps(); renderForm(); renderBand(); }
  K.rerender = function () { const f = $('#ct-form'); const sc = f ? f.scrollTop : 0; renderAll(); if ($('#ct-form')) $('#ct-form').scrollTop = sc; K.preview(); };

  function renderHead() {
    const k = K.cur(), p = K.propOf(k);
    const st = K.state(k);
    $('#ct-head').innerHTML = `<button class="ff-btn is-quiet is-small" data-act="ct-back">${ICON.left}Orçamentos</button>
      <span class="ed-num mono">${h(k.number)}</span>${k.versions.length || k.locked ? `<button class="vtag ${k.locked ? '' : 'draft'}" data-act="ct-hist" title="Histórico">v${k.ver}${k.locked ? '' : ' · editando'}</button>` : ''}
      <span class="ed-who">${h(k.client.legalName || (p ? A.clientLabel(p) : ''))}<span class="muted"> · ${p ? `<button class="linkbtn" data-act="ct-prop">${h(p.number)} v${k.proposalVer}</button>` : 'sem orçamento'} · ${h(CT.TYPES[k.type].pt)}</span></span>
      <span class="sp"></span>
      <button class="status-btn" data-act="ct-state" title="Situação do contrato"><span class="dot ${st.dot}"></span><span>${h(st.name)}</span><svg class="chev" viewBox="0 0 10 6" width="10" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
      <button class="ff-btn is-small ${A.cfg().previewOpen !== false ? 'is-on' : ''}" data-act="ct-pv" title="Mostrar ou esconder a prévia">${ICON.eye}Prévia</button>
      <button class="icon-btn" data-act="ct-more" title="Mais opções">${ICON.more}</button>`;
  }
  function stepMeta(i, k) {
    const ch = K.checks(k).filter((c) => c.step === i);
    const e = ch.filter((c) => c.lvl === 'err').length, w = ch.filter((c) => c.lvl === 'warn').length;
    if (i === 4) { const all = K.checks(k); const ea = all.filter((c) => c.lvl === 'err').length; return ea ? `${ea} pendência${ea === 1 ? '' : 's'}` : 'pronto'; }
    if (e) return `${e} pendência${e === 1 ? '' : 's'}`;
    if (w) return `${w} para conferir`;
    return 'ok';
  }
  function renderSteps() {
    const k = K.cur();
    $('#ct-steps').innerHTML = STEPS.map((s, i) => { const m = stepMeta(i, k); return `<button class="st ${i === S.ctStep ? 'on' : ''}" data-act="ct-step" data-i="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${h(s.name)}</span><span class="m ${/pend/.test(m) ? 'warn' : m === 'ok' || m === 'pronto' ? 'okm' : ''}" data-ctmeta="${i}">${h(m)}</span></button>`; }).join('');
  }
  function renderForm() {
    const k = K.cur(), p = K.propOf(k);
    if (!p) return;
    const fn = [stepProp, stepParts, stepTerms, stepRights, stepReview][S.ctStep] || stepProp;
    const next = STEPS[S.ctStep + 1], prev = STEPS[S.ctStep - 1];
    $('#ct-form').innerHTML = `<div class="ed-inner">${lockBanner(k)}${fn(k, p)}
      <div class="step-nav">${prev ? `<button class="ff-btn is-quiet" data-act="ct-step" data-i="${S.ctStep - 1}">${ICON.left}${h(prev.name)}</button>` : '<span></span>'}
      ${next ? `<button class="ff-btn is-primary" data-act="ct-step" data-i="${S.ctStep + 1}">Próximo: ${h(next.name)}${ICON.right}</button>` : `<button class="ff-btn is-accent" data-act="ct-gen">${ICON.pdf}Gerar contrato</button>`}</div></div>`;
    if (K.isLocked()) {
      $$('#ct-form input, #ct-form select, #ct-form textarea').forEach((x) => { x.disabled = true; });
      $$('#ct-form button').forEach((x) => { if (!LOCK_OK.has(x.dataset.act)) x.disabled = true; });
    }
    $('#ct-form').classList.toggle('is-locked', K.isLocked());
  }
  const LOCK_OK = new Set(['ct-step', 'ct-gen-view', 'ct-new-ver', 'ct-hist', 'ct-sign', 'ct-unsign', 'ct-prop', 'ct-goto', 'ct-co', 'ct-open-pdf', 'ct-folder']);
  function lockBanner(k) {
    if (k.signedAt) return `<div class="vbanner"><span class="dot live"></span><div><b>Contrato assinado em ${h(C.fmtDate(k.signedAt))}</b><span>Nada mais muda aqui. Para alterar algo depois da assinatura, o certo é um aditivo.</span></div><button class="ff-btn is-small is-quiet" data-act="ct-unsign">Desmarcar assinado</button></div>`;
    if (k.locked) return `<div class="vbanner"><span class="dot on"></span><div><b>v${k.ver} gerada em ${h(C.fmtDate((k.versions[k.versions.length - 1] || {}).at))} e travada</b><span>Mandou para o cliente? Quando ele assinar, marque como assinado. Para mudar algo antes disso, crie uma nova versão.</span></div>${k.pdfPath ? `<button class="ff-btn is-small" data-act="ct-open-pdf">${ICON.pdf}Abrir PDF</button>` : ''}<button class="ff-btn is-small" data-act="ct-new-ver">${ICON.edit}Criar v${k.ver + 1}</button><button class="ff-btn is-small is-accent" data-act="ct-sign">${ICON.check}Marcar assinado</button></div>`;
    return '';
  }
  const blk = E.blk;
  const stepH = (i, title, hint) => `<div class="step-h"><span class="ff-kicker">Passo ${i + 1} de ${STEPS.length}</span><h2 class="ff-h2">${title}</h2><p class="hint">${hint}</p></div>`;
  const checkList = (k, step) => {
    const ch = K.checks(k).filter((c) => c.step === step && !c.field);
    return ch.length ? `<div class="cklist">${ch.map(ckRow).join('')}</div>` : '';
  };
  const ckRow = (c) => `<div class="ck ck-${c.lvl}"><span class="dot ${c.lvl === 'err' ? 'alert' : c.lvl === 'warn' ? 'warn' : 'on'}"></span><span>${h(c.msg)}</span>${c.fix ? `<button class="linkbtn" data-act="${c.fix}">Corrigir</button>` : ''}${c.step != null && S.ctStep === 4 ? `<button class="linkbtn" data-act="ct-step" data-i="${c.step}">Ir para ${h(STEPS[c.step].name.toLowerCase())}</button>` : ''}</div>`;

  // 01 — orçamento
  function stepProp(k, p) {
    const m = CT.money(k, p);
    const fx = fxOf(p);
    const M = (v) => A.money(v, p.base);
    const vs = p.versions || [];
    const cur = vs.find((v) => v.n === k.proposalVer);
    let pk = '';
    if (p.kind === 'packages') {
      pk = blk('Pacote que o cliente fechou', `${p.packages.length}`, `<div class="pkpick">${p.packages.map((x) => `<label class="pkopt ${x.id === (m.pk || {}).id ? 'on' : ''}"><input type="radio" name="ct-pk" data-act="ct-pk" data-v="${x.id}" ${x.id === (m.pk || {}).id ? 'checked' : ''}><span class="pk-n"><b>${h(x.name || 'Pacote')}</b>${x.featured ? '<span class="tagx">mais escolhido</span>' : ''}</span><span class="pk-s">${E.planSentence(x, p.base)}</span></label>`).join('')}</div>`);
    }
    const ex = p.extras.filter((x) => x.name);
    const extras = ex.length ? blk('Opcionais que o cliente aceitou', 'entram no valor e no anexo', `<div class="rows chk-rows">${ex.map((x) => `<label class="row r-chk"><input type="checkbox" data-act="ct-extra" data-v="${x.id}" ${(k.extras || []).includes(x.id) ? 'checked' : ''}><b>${h(x.name)}</b><span class="mono muted">${M(C.n0(x.price))}${x.period && x.period !== 'once' ? h(C.PERIODS[x.period].short.pt) : ''}</span></label>`).join('')}</div>`) : '';
    const curOpts = [...new Set([p.base || 'BRL'].concat((p.currencies && p.currencies.show) || []))].filter((c) => C.CUR[c]);
    const sameAsk = k.ok.scope
      ? `<div class="okline"><span class="dot live"></span><span>${k.adjNote && k.adjNote.length ? `Ajustado na negociação: <b>v${k.proposalVer}</b> — ${h(A.summaryLine(k.adjNote, 4))}` : `Confirmado: o contrato segue a <b>v${k.proposalVer}</b> do orçamento, sem mudanças.`}</span><button class="linkbtn" data-act="ct-scope-reset">Mudar resposta</button></div>`
      : `<div class="ask"><b>Houve alguma mudança na negociação?</b><span class="hint">Desconto, item a mais ou a menos, troca de pacote, prazo… Se houve, o orçamento ganha uma nova versão com os ajustes e o contrato usa ela.</span><div class="row-btns"><button class="ff-btn" data-act="ct-scope-same">${ICON.check}Não, ficou igual ao orçamento</button><button class="ff-btn is-accent" data-act="ct-adjust">${ICON.edit}Sim, ajustar o orçamento</button></div></div>`;
    return `${stepH(0, 'Orçamento aprovado', 'O contrato nasce do orçamento: escopo, valores e prazos vêm dele. Aqui você confirma o que foi fechado.')}
      ${checkList(k, 0)}
      ${blk('Orçamento', '', `<div class="propcard"><div><span class="ff-kicker">${h(p.number)} · v${k.proposalVer}${p.approvedVer === k.proposalVer ? ' · aprovada' : ''}</span><b>${h(A.clientLabel(p))}${p.title ? ` · ${h(p.title)}` : ''}</b><span class="ff-meta">${h(A.statusOf(p.status).name)}${cur ? ' · guardada em ' + h(C.fmtDate(cur.at)) : ''}</span></div><button class="ff-btn is-small" data-act="ct-prop">${ICON.edit}Abrir orçamento</button></div>
        ${!p.locked ? `<div class="tagwarn"><span class="dot alert"></span><div><b>A v${p.ver} do orçamento está em edição.</b><span>Para o contrato usar uma versão fechada, conclua essas mudanças (viram a v${p.ver}) ou descarte.</span></div><button class="ff-btn is-small" data-act="ct-prop-done">Concluir v${p.ver}</button></div>` : ''}`)}
      ${pk}${extras}
      ${blk('Mudanças na negociação', '', sameAsk)}
      ${blk('Moeda do contrato', '', `${A.seg('ct', 'cur', k.cur, curOpts.map((c) => [c, `${C.CUR[c].sym} ${C.CUR[c].name}`]), { small: true })}<span class="hint">${k.cur !== (p.base || 'BRL') ? `Convertido pelo câmbio da proposta: ${h((fx || {}).label || '')}.` : 'A mesma moeda em que o orçamento foi feito. Valores exatos, sem conversão.'}</span>`)}
      ${blk('Valor do contrato', '', `<div class="ctval" data-ctcalc="val">${valHtml(k, p)}</div>`)}`;
  }
  function valHtml(k, p) {
    const m = CT.money(k, p);
    const fx = fxOf(p);
    const M = (v) => C.fmtMoney(C.conv(v, p.base || 'BRL', k.cur, fx), k.cur);
    const v = CT.vars(ctxOf(k));
    const lines = v.pagamento.split('\n');
    return `<div class="cv-main"><b class="mono">${m.fixed ? M(m.total) : M(m.per) + '/mês'}</b><span>${h(v.valor_fechado ? v.valor_total_extenso : v.valor_periodo_extenso)}</span></div><ul class="cv-l">${lines.map((x) => `<li>${h(x)}</li>`).join('')}</ul>`;
  }

  // 02 — partes
  function vfield(k, f, label, inner, hint) {
    const issues = fieldIssues(k, f);
    const src = (k.src || {})[f];
    const val = String((k.client || {})[f] || '').trim();
    const pend = src && !k.ok[f] && val;
    const err = issues.some((c) => c.lvl === 'err' && !/veio do/.test(c.msg));
    const pill = pend ? `<span class="vpill pend">Veio do ${h(src)}: confira. <button class="linkbtn" data-act="ct-ok" data-f="${f}">Está certo</button></span>` : src && k.ok[f] ? '<span class="vpill ok">confirmado</span>' : '';
    const list = issues.filter((c) => !/veio do/.test(c.msg)).map((c) => `<span class="vissue ${c.lvl}">${h(c.msg.replace(/^(Razão social|Nome|Representante): /, ''))}</span>`).join('');
    return `<div class="field vf ${pend ? 'is-pend' : ''} ${err ? 'is-err' : ''}" data-vf="${f}"><label>${label}</label>${inner}${pill || list ? `<div class="vissues">${pill}${list}</div>` : ''}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  }
  function stepParts(k, p) {
    const cl = k.client;
    const co = S.data.company;
    const isPJ = cl.kind !== 'pf';
    const docOpts = [['cnpj', 'CNPJ'], ['cpf', 'CPF'], ['ruc', 'RUC'], ['ci', 'CI'], ['passport', 'Passaporte']];
    const lk = k.lookup;
    const lookupBox = lk ? `<div class="lookup"><div class="lk-h"><span class="ff-kicker">Receita Federal · ${h(lk.src)} · ${h(A.timeAgo ? A.timeAgo(lk.at) : '')}</span>${lk.situacao ? `<span class="vpill ${/ativa/i.test(lk.situacao) ? 'ok' : 'pend'}">${h(lk.situacao.toLowerCase())}</span>` : ''}</div>
      <div class="lk-r"><span>Razão social</span><b>${h(lk.razao)}</b>${lk.razao && lk.razao !== cl.legalName ? `<button class="ff-btn is-small" data-act="ct-lk" data-k="razao">Usar</button>` : '<span class="vpill ok">igual</span>'}</div>
      ${lk.fantasia ? `<div class="lk-r"><span>Nome fantasia</span><span>${h(lk.fantasia)}</span><span></span></div>` : ''}
      <div class="lk-r"><span>Endereço</span><span>${h(lk.endereco)}${lk.cidade ? ` — ${h(lk.cidade)}` : ''}</span>${lk.endereco && lk.endereco !== cl.address ? `<button class="ff-btn is-small" data-act="ct-lk" data-k="end">Usar</button>` : '<span class="vpill ok">igual</span>'}</div>
      ${lk.socios.length ? `<div class="lk-r"><span>Sócios</span><span class="lk-s">${lk.socios.slice(0, 6).map((s, i) => `<button class="chip" data-act="ct-lk" data-k="socio" data-i="${i}" title="Usar como representante">${h(s.nome)}<i>${h(s.qual)}</i></button>`).join('')}</span><span></span></div>` : ''}</div>` : '';
    const docBtn = cl.docType === 'cnpj' ? `<button class="ff-btn is-small" data-act="ct-cnpj">${ICON.search}Consultar na Receita</button>` : cl.docType === 'ruc' ? `<button class="ff-btn is-small" data-act="ct-dnit">${ICON.link}Ver na DNIT</button>` : '';
    return `${stepH(1, 'Partes', 'Quem contrata e quem é contratado, com os dados do documento. Nome do orçamento pode ser apelido ou nome fantasia: o contrato precisa do nome legal.')}
      ${checkList(k, 1)}
      ${blk('País e idioma do contrato', '', `<div class="grid2">
        ${A.field('Leis de qual país', A.seg('ct', 'country', k.country, [['PY', 'Paraguai'], ['BR', 'Brasil']], { small: true }), 'Decide a lei de direito autoral e de dados, o foro e as regras de moeda e consumidor.')}
        ${A.field('Idioma', A.seg('ct', 'lang', k.lang, [['pt', 'Português'], ['es', 'Español']], { small: true }))}
      </div>`)}
      ${blk('Contratante', `no orçamento: ${h(A.clientLabel(p))}${p.contactName ? ' · ' + h(p.contactName) : ''}`, `
        <div class="grid2">${A.field('É', A.seg('ct', 'client.kind', cl.kind, [['pj', 'Empresa'], ['pf', 'Pessoa física']], { small: true }))}
        ${!isPJ ? A.field('Uso', A.tog('ct', 'client.consumer', !!cl.consumer, 'Contrata para uso próprio (consumidor final)'), k.country === 'BR' ? 'No Brasil, vale o Código de Defesa do Consumidor: multa de no máximo 2% e foro na cidade do cliente.' : '') : '<span></span>'}</div>
        ${vfield(k, 'legalName', isPJ ? 'Razão social (como no registro)' : 'Nome completo (como no documento)', A.inp('ct', 'client.legalName', cl.legalName, { ph: isPJ ? 'Ex.: Edupar Uniformes S.R.L.' : 'Nome e sobrenomes' }), isPJ ? 'Não é o nome da marca: é o nome que aparece no CNPJ ou RUC.' : '')}
        <div class="grid-doc">
          ${A.field('Documento', A.sel('ct', 'client.docType', cl.docType, docOpts, { label: 'Tipo de documento' }))}
          ${vfield(k, 'doc', 'Número', `<div class="docin">${A.inp('ct', 'client.doc', cl.doc, { ph: cl.docType === 'ruc' ? '80012345-6' : cl.docType === 'cnpj' ? '00.000.000/0000-00' : cl.docType === 'cpf' ? '000.000.000-00' : '' })}${docBtn}</div>`)}
        </div>
        ${lookupBox}
        <div class="grid2">
          ${vfield(k, 'address', isPJ ? 'Endereço da sede' : 'Endereço', A.inp('ct', 'client.address', cl.address, { ph: 'Rua, número, bairro' }))}
          ${vfield(k, 'city', 'Cidade', A.inp('ct', 'client.city', cl.city, { ph: k.country === 'BR' ? 'Foz do Iguaçu/PR' : 'Ciudad del Este' }))}
        </div>
        ${isPJ ? `<div class="grid3">
          ${vfield(k, 'repName', 'Quem assina pela empresa', A.inp('ct', 'client.repName', cl.repName, { ph: 'Nome completo' }), 'Sócio, diretor ou procurador com poder para assinar.')}
          ${A.field('Cargo', A.inp('ct', 'client.repRole', cl.repRole, { ph: 'Ex.: Sócio-gerente' }))}
          ${vfield(k, 'repDoc', `${CT.docLabel(cl.repDocType, 'pt')} de quem assina`, `<div class="affix">${A.sel('ct', 'client.repDocType', cl.repDocType, [['ci', 'CI'], ['cpf', 'CPF'], ['passport', 'Pass.']], { cls: 'cur', label: 'Tipo' })}${A.inp('ct', 'client.repDoc', cl.repDoc, { ph: '' })}</div>`)}
        </div>` : ''}
        <div class="grid2">${A.field('E-mail', A.inp('ct', 'client.email', cl.email, { ph: 'para avisos do contrato' }))}${A.field('WhatsApp', A.inp('ct', 'client.phone', cl.phone, { ph: '+595…' }))}</div>
        <div class="row-btns"><button class="ff-btn is-small is-quiet" data-act="ct-save-client">${ICON.save}Guardar estes dados no cadastro do cliente</button></div>`)}
      ${blk('Contratada (Viva Films)', 'fica salvo em Empresa', `
        <div class="grid2">
          ${A.field('Razão social', A.inp('co', 'legalName', co.legalName, { ph: 'Nome no RUC' }))}
          ${A.field('RUC', A.inp('co', 'doc', co.doc, { ph: '80012345-6' }), co.doc && !K.validRUC(co.doc) ? '<span class="accent">Dígito verificador não bate.</span>' : '')}
          ${A.field('Endereço', A.inp('co', 'address', co.address, { ph: 'Rua, número, bairro' }))}
          ${A.field('Cidade', A.inp('co', 'city', co.city, { ph: 'Ciudad del Este' }))}
          ${A.field('Quem assina', A.inp('co', 'repName', co.repName || co.signName, { ph: 'Nome completo' }))}
          ${A.field('CI de quem assina', A.inp('co', 'repDoc', co.repDoc, { ph: 'só números' }))}
        </div>`)}`;
  }

  // 03 — tipo e prazos
  function stepTerms(k, p) {
    const c = k.cond;
    const m = CT.money(k, p);
    const sug = m.pi ? m.pi.kind : guessType(p, null);
    const types = Object.keys(CT.TYPES).map((t) => `<button class="tcard ${k.type === t ? 'on' : ''}" data-act="ct-type" data-v="${t}"><b>${h(CT.TYPES[t].pt)}</b><span>${h(CT.TYPES[t].d)}</span>${t === sug ? '<i>sugerido pelo orçamento</i>' : ''}</button>`).join('');
    const num = (f, label, suf, hint, ph) => A.field(label, `<div class="affix">${A.inp('ct', 'cond.' + f, c[f], { num: true, ph: ph || '0', label })}${suf ? `<span class="suf">${h(suf)}</span>` : ''}</div>`, hint);
    const money = (f, label, hint) => A.field(label, A.moneyInp('ct', 'cond.' + f, c[f], { cur: k.cur, ph: '—' }), hint);
    const date = (f, label, hint) => A.field(label, A.inp('ct', 'cond.' + f, c[f], { attrs: 'type="date"', label }), hint);
    const parts = (p.payParts || []).filter((x) => C.n0(x.pct) > 0);
    const partsOk = parts.length && Math.abs(parts.reduce((a, x) => a + C.n0(x.pct), 0) - 100) < 0.01;
    const partsTog = partsOk ? A.tog('ct', 'cond.useParts', !!c.useParts, `Usar as parcelas do orçamento: ${parts.map((x) => `${C.n0(x.pct)}% ${x.label}`).join(' · ')}`) : '';
    let specific = '';
    const t = k.type;
    if (t === 'project') specific = blk('Prazos e pagamento', '', `<div class="grid3">${A.field('Datas de captação', A.inp('ct', 'cond.shootDates', c.shootDates, { ph: 'Ex.: 12 e 13 de março' }), 'Opcional.')}${num('deliveryDays', 'Entrega da 1ª versão', 'dias úteis')}${num('depositPct', 'Sinal na assinatura', '%', 'O resto na entrega.')}</div>${partsTog}<div class="grid3">${num('cancelDays', 'Aviso para cancelar/remarcar', 'dias')}${num('cancelFeePct', 'Taxa de cancelamento tardio', '%')}</div>`);
    if (t === 'event') specific = blk('Evento', '', `<div class="grid3">${date('eventDate', 'Data do evento')}${A.field('Horário', A.inp('ct', 'cond.eventHours', c.eventHours, { ph: 'Ex.: 19h às 23h' }))}${A.field('Local', A.inp('ct', 'cond.eventPlace', c.eventPlace, { ph: 'Salão, cidade' }))}</div><div class="grid3">${money('overtime', 'Hora extra', 'por hora ou fração')}${num('deliveryDays', 'Entrega da 1ª versão', 'dias úteis')}${num('depositPct', 'Sinal (reserva a data)', '%', 'Não é devolvido se o cliente cancelar.')}</div>${partsTog}<div class="grid3">${num('cancelDays', 'Aviso para cancelar/remarcar', 'dias')}${num('cancelFeePct', 'Taxa de cancelamento tardio', '%')}</div>`);
    if (CT.isRec(t)) {
      const pi = m.pi;
      specific = blk('Vigência', pi ? h(planLabel(pi)) : '', `${pi ? `<p class="plan-sum" style="margin-top:0;border:0;padding:0">${E.planSentence(m.pk, p.base)}</p>` : ''}
        <div class="grid3">${date('start', 'Início')}${num('months', 'Duração', 'meses', pi && pi.months ? `No pacote: ${pi.months} meses.` : 'Vazio = sem prazo mínimo.')}${A.field('No fim', A.seg('ct', 'cond.renew', c.renew || 'auto', [['auto', 'Renova sozinho'], ['end', 'Termina']], { small: true }))}</div>
        <div class="grid3">${t === 'monthly' ? num('payDay', 'Vencimento', 'todo dia', '', '10') : '<span></span>'}${num('noticeDays', 'Aviso prévio', 'dias')}${t === 'upfront' ? A.field('Se o cliente sair antes', A.seg('ct', 'cond.refund', c.refund || 'none', [['none', 'Sem devolução'], ['prop', 'Devolve o proporcional']], { small: true })) : num('exitPct', t === 'monthly' ? 'Multa por sair antes do mínimo' : 'Multa sobre parcelas restantes', '%', t === 'monthly' ? 'Sobre as mensalidades que faltariam.' : '')}</div>
        ${t === 'upfront' && c.refund === 'prop' ? `<div class="grid3">${num('exitPct', 'Desconto na devolução', '%')}</div>` : ''}
        ${A.tog('ct', 'cond.readjust', !!c.readjust, 'Reajuste anual na renovação (' + (k.country === 'BR' ? 'IPCA' : 'IPC do BCP') + ')')}`);
    }
    if (t === 'freela') specific = blk('Freela', '', `<div class="grid3">${A.field('Cliente final', A.inp('ct', 'cond.endClient', c.endClient, { ph: 'Opcional' }), 'Para quem é o trabalho. Fica em sigilo.')}${A.field('Datas de captação', A.inp('ct', 'cond.shootDates', c.shootDates, { ph: 'Ex.: 12 de março' }))}${num('deliveryDays', 'Entrega', 'dias úteis')}</div>
      <div class="grid3">${A.field('Pagamento', A.seg('ct', 'cond.freelaPay', c.freelaPay || 'after', [['after', 'Depois da entrega'], ['parts', 'Sinal + saldo']], { small: true }))}${c.freelaPay === 'parts' ? num('depositPct', 'Sinal', '%') : num('payDays', 'Pago em até', 'dias após a entrega')}${num('cancelDays', 'Aviso para cancelar', 'dias')}</div>`);
    return `${stepH(2, 'Tipo e prazos', 'O tipo decide quais cláusulas entram. Ele vem sugerido pelo orçamento — confira se bate com o que foi fechado.')}
      ${checkList(k, 2)}
      ${blk('Tipo de contrato', '', `<div class="tcards">${types}</div>`)}
      ${specific}
      ${blk('Revisões e aprovação', '', `<div class="grid3">${num('revisions', 'Rodadas de ajuste incluídas', 'por peça')}${money('revisionPrice', 'Rodada extra', 'vazio = orçada à parte')}${num('approvalDays', 'Prazo para aprovar', 'dias úteis', 'Sem resposta = aprovado.')}</div>`)}
      ${blk('Atraso no pagamento', '', `<div class="grid3">${num('finePct', 'Multa', '%', k.country === 'BR' && k.client.consumer ? 'Consumidor no Brasil: até 2%.' : '')}${num('interestPct', 'Juros', '% ao mês')}${num('suspendDays', 'Suspende o serviço após', 'dias')}</div>`)}`;
  }

  // 04 — direitos
  function stepRights(k) {
    const c = k.cond;
    const t = k.type;
    const media = Object.keys(CT.MEDIA).map((x) => `<button class="chip ${(c.media || []).includes(x) ? 'on' : ''}" data-act="ct-media" data-v="${x}">${h(CT.MEDIA[x].pt)}</button>`).join('');
    return `${stepH(3, 'Direitos e cuidados', 'Quem pode usar o vídeo, onde e por quanto tempo — e as responsabilidades com imagem, música e drone.')}
      ${checkList(k, 3)}
      ${t === 'freela' ? blk('Direitos', '', '<p class="hint" style="margin:0">Em freela, os direitos sobre o material passam para quem contratou, depois do pagamento. A Viva continua sendo reconhecida como autora.</p>' + A.tog('ct', 'cond.portfolioFreela', !!c.portfolioFreela, 'Pode usar no portfólio (com autorização por escrito)')) : blk('Uso do material', '', `
        ${A.field('Como o cliente recebe os direitos', A.seg('ct', 'cond.rights', c.rights || 'license', [['license', 'Licença de uso (recomendado)'], ['cessao', 'Cessão total']], { small: true }), c.rights === 'cessao' ? 'Cessão total: os direitos passam ao cliente. Cobre mais por isso.' : 'A Viva continua dona do material e autoriza o uso combinado. É o padrão do mercado.')}
        ${A.field('Onde pode usar', `<div class="chips">${media}</div>`)}
        <div class="grid2">${A.field('Território', A.seg('ct', 'cond.territory', c.territory || 'country', [['country', 'País do cliente'], ['mercosul', 'Mercosul'], ['world', 'Mundo']], { small: true }))}
        ${A.field('Por quanto tempo', A.seg('ct', 'cond.licenseYears', String(c.licenseYears == null ? 0 : c.licenseYears), [['1', '1 ano'], ['2', '2 anos'], ['5', '5 anos'], ['0', 'Sem limite']], { small: true }))}</div>
        <div class="opts">${A.tog('ct', 'cond.portfolio', c.portfolio !== false, 'A Viva pode mostrar no portfólio')}${A.tog('ct', 'cond.credit', c.credit !== false, 'Crédito “Produção: Viva Films” quando possível')}</div>`)}
      ${blk('Material bruto e arquivos', '', `<div class="grid2">${A.field('Material bruto', A.seg('ct', 'cond.raw', c.raw || 'no', [['no', 'Não é entregue'], ['paid', 'Só pagando à parte'], ['included', 'Incluído']], { small: true }))}
        ${A.field('Backup depois da entrega', `<div class="affix">${A.inp('ct', 'cond.retentionDays', c.retentionDays, { num: true, ph: '90' })}<span class="suf">dias</span></div>`)}</div>`)}
      ${blk('Pessoas na gravação', '', `${A.field('Quem aparece', A.seg('ct', 'cond.people', c.people || 'client', [['none', 'Ninguém (só produto/lugar)'], ['client', 'Equipe e clientes do contratante'], ['cast', 'Atores ou modelos contratados']], { small: true }))}
        ${c.people !== 'none' ? `<div class="grid2">${A.field('Quem pega as autorizações de imagem', A.seg('ct', 'cond.authBy', c.authBy || 'client', [['client', 'O cliente'], ['viva', 'A Viva']], { small: true }))}<div class="opts" style="padding-top:22px">${A.tog('ct', 'cond.minors', !!c.minors, 'Aparecem menores de idade')}</div></div>${A.tog('ct', 'cond.imageForm', !!c.imageForm, 'Incluir modelo de autorização de imagem (Anexo II)')}` : ''}`)}
      ${blk('Música, drone e sigilo', '', `${A.field('Música', A.seg('ct', 'cond.music', c.music || 'viva', [['viva', 'Licenciada pela Viva'], ['client', 'Fornecida pelo cliente'], ['none', 'Sem música']], { small: true }))}
        <div class="opts">${A.tog('ct', 'cond.drone', !!c.drone, 'Vai ter drone')}</div>`)}`;
  }

  // 05 — revisar
  function stepReview(k, p) {
    const ch = K.checks(k);
    const err = ch.filter((c) => c.lvl === 'err'), warn = ch.filter((c) => c.lvl === 'warn'), info = ch.filter((c) => c.lvl === 'info');
    const ctx = ctxOf(k);
    const v = CT.vars(ctx);
    const list = CT.clauseList(ctx, v);
    const on = list.filter((c) => c.applies), na = list.filter((c) => !c.applies);
    let n = 0;
    const own = { contract: 'editada neste contrato', library: 'sua versão padrão', extra: 'cláusula sua', default: '' };
    const row = (c) => { if (c.on) n++; return `<div class="clrow ${c.on ? '' : 'off'}"><span class="n mono">${c.on ? n : '—'}</span><button class="clt" data-act="ct-cl-edit" data-id="${c.id}"><b>${h(c.t)}</b><span class="ff-meta">${h(c.items[0] || '')}</span></button>${own[c.own] ? `<span class="tagx">${h(own[c.own])}</span>` : '<span></span>'}<label class="toggle small" title="Incluir no contrato"><input type="checkbox" data-act="ct-cl-tog" data-id="${c.id}" ${c.on ? 'checked' : ''}><span class="sw"></span></label><button class="icon-btn" data-act="ct-cl-edit" data-id="${c.id}" title="Ver e editar">${ICON.edit}</button></div>`; };
    return `${stepH(4, 'Revisar e gerar', 'Confira as pendências, as cláusulas que entraram e como vai ser a assinatura. Vermelho impede de gerar.')}
      ${blk('Conferência', err.length ? `${err.length} para resolver` : 'tudo certo', err.length + warn.length + info.length ? `<div class="cklist">${err.concat(warn, info).map(ckRow).join('')}</div>` : '<div class="okline"><span class="dot live"></span><span>Nenhuma pendência. Dados conferidos.</span></div>')}
      ${blk('Cláusulas', `${list.filter((c) => c.on).length} no contrato`, `<div class="cllist">${on.map(row).join('')}</div>
        ${na.length ? `<details class="more"><summary>${na.length} que não se aplicam a este tipo</summary><div class="cllist">${na.map(row).join('')}</div></details>` : ''}
        <div class="row-btns">${E.addBtn('Cláusula própria', 'data-act="ct-cl-add"')}<button class="add" data-act="ct-lib">${ICON.book}Editar os textos padrão</button></div>`)}
      ${blk('Assinatura', '', `<div class="grid2">${A.field('Como vão assinar', A.seg('ct', 'sign', k.sign || 'electronic', [['electronic', 'Eletrônica'], ['paper', 'Em papel']], { small: true }), k.sign === 'paper' ? (k.country === 'BR' ? 'No Brasil, em papel, o contrato sai com duas testemunhas (vale como título executivo).' : 'Imprima duas vias e rubrique todas as páginas.') : 'Use uma plataforma como Autentique, ZapSign ou DocuSign. ' + (k.country === 'BR' ? 'No Brasil, assinatura por plataforma dispensa testemunhas (Lei 14.620/2023).' : 'No Paraguai, a assinatura eletrônica qualificada equivale à manuscrita.'))}
        ${A.field('Data no contrato', A.inp('ct', 'signDate', k.signDate, { attrs: 'type="date"', label: 'Data' }), 'Vazio = linha para preencher à mão.')}</div>`)}
      <div class="gen-box">${err.length ? `<span class="accent">Resolva ${err.length} pendência${err.length === 1 ? '' : 's'} em vermelho para gerar.</span>` : '<span>Pronto para gerar. O PDF fica travado como v' + k.ver + '.</span>'}<span class="sp"></span><button class="ff-btn" data-act="ct-gen-view">${ICON.eye}Ver rascunho em PDF</button><button class="ff-btn is-accent" data-act="ct-gen" ${err.length ? 'disabled' : ''}>${ICON.pdf}Gerar contrato</button></div>`;
  }

  function renderBand() {
    const k = K.cur(), p = K.propOf(k);
    const el = $('#ct-band');
    if (!el || !p) { if (el) el.innerHTML = ''; return; }
    const m = CT.money(k, p);
    const fx = fxOf(p);
    const M = (v) => C.fmtMoney(C.conv(v, p.base || 'BRL', k.cur, fx), k.cur);
    const ch = K.checks(k);
    const err = ch.filter((c) => c.lvl === 'err').length, warn = ch.filter((c) => c.lvl === 'warn').length;
    el.innerHTML = `<div class="bl"><span class="ff-kicker">${h(CT.TYPES[k.type].pt)}</span><div class="bv"><span class="bp single">${m.fixed ? M(m.total) : M(m.per) + '/mês'}</span></div><span class="bsub mono">${m.pk ? h(m.pk.name) + ' · ' : ''}${k.country === 'BR' ? 'leis do Brasil' : 'leis do Paraguai'} · ${k.lang.toUpperCase()}</span></div>
      <button class="bmargin" data-act="ct-step" data-i="4">${err ? `<b>${err}</b> pendência${err === 1 ? '' : 's'}` : warn ? `<b>${warn}</b> para conferir` : '<b>ok</b> conferido'}</button>
      <span class="sp"></span>
      <button class="ff-btn band-btn" data-act="ct-gen-view">${ICON.eye}<span class="lbl">Ver PDF</span></button>
      <button class="ff-btn is-accent" data-act="ct-gen" ${err || K.isLocked() ? 'disabled' : ''}>${ICON.pdf}Gerar contrato</button>`;
  }

  // ---------- prévia ----------
  let pvT = null;
  K.preview = function (now) {
    clearTimeout(pvT);
    const run = () => {
      const k = K.cur(), fr = $('#ct-frame');
      if (!k || !fr || S.view !== 'contract' || A.cfg().previewOpen === false || !K.propOf(k)) return;
      try { K._pvY = fr.contentWindow ? fr.contentWindow.scrollY : null; } catch (e) { K._pvY = null; }
      const out = CT.build(ctxOf(k));
      fr.srcdoc = out.html;
      const mt = $('#ct-pvmeta'); if (mt) mt.textContent = `${out.clauses} cláusulas`;
    };
    if (now) run(); else pvT = setTimeout(run, 380);
  };
  K.live = function () {
    const k = K.cur();
    if (!k || S.view !== 'contract') return;
    $$('[data-ctmeta]').forEach((el) => { const i = +el.dataset.ctmeta; const m = stepMeta(i, k); el.textContent = m; el.classList.toggle('warn', /pend/.test(m)); el.classList.toggle('okm', m === 'ok' || m === 'pronto'); });
    const p = K.propOf(k);
    $$('[data-ctcalc="val"]').forEach((el) => { el.innerHTML = valHtml(k, p); });
    renderBand();
    K.preview();
  };
  // depois de digitar: atualiza os avisos do campo sem perder o foco
  let vfT = null;
  function refreshFieldPills() {
    clearTimeout(vfT);
    vfT = setTimeout(() => {
      const k = K.cur(); if (!k || S.view !== 'contract' || S.ctStep !== 1) return;
      const act = document.activeElement;
      const b = act && act.dataset && act.dataset.b, pos = act && act.selectionStart;
      K.rerender();
      if (b) { const n = $(`#ct-form [data-b="${b}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* */ } } }
    }, 700);
  }

  K.changed = function (r, path, el, typing) {
    const k = K.cur();
    if (!k) return;
    k.updatedAt = Date.now();
    if (r === 'ct') {
      const m = path.match(/^client\.(\w+)$/);
      if (m && k.src && k.src[m[1]]) k.ok[m[1]] = true;
      if (path === 'client.doc' || path === 'client.docType') k.lookup = k.lookup && path === 'client.doc' ? null : k.lookup;
      if (path === 'country' && !typing) { k.client.country = k.country; if (k.country === 'BR' && k.client.kind === 'pf' && k.client.consumer) k.cond.finePct = Math.min(C.n0(k.cond.finePct), 2); if (k.client.repDocType === 'ci' && k.country === 'BR') k.client.repDocType = 'cpf'; }
      if (path === 'client.consumer' && k.client.consumer && k.country === 'BR' && C.n0(k.cond.finePct) > 2) { k.cond.finePct = 2; A.toast('Multa ajustada para 2% (consumidor no Brasil).'); }
    }
    A.persist();
    if (typing) { K.live(); if (S.ctStep === 1) refreshFieldPills(); return; }
    K.rerender();
  };

  // ---------- gerar ----------
  const fileName = (k) => `Contrato ${k.number} - ${(k.client.legalName || 'cliente').replace(/[\\/:*?"<>|]/g, '').replace(/[.\s]+$/, '')}.pdf`;
  K.generate = async function (preview) {
    const k = K.cur(), p = K.propOf(k);
    if (!k || !p) return;
    const err = K.checks(k).filter((c) => c.lvl === 'err');
    if (!preview && err.length) { S.ctStep = 4; K.rerender(); A.toast(`Ainda ${err.length === 1 ? 'há 1 pendência' : `há ${err.length} pendências`} em vermelho.`, 'err'); return; }
    if (!preview && K.isLocked()) { K.lockedToast(); return; }
    const out = CT.build(ctxOf(k, true));
    let html = out.html;
    if (preview && err.length) html = html.replace('<div class="doc">', '<div class="doc"><div style="font-family:IBM Plex Mono,monospace;font-size:8pt;color:#c2311e;border:1px solid #c2311e;padding:6px 8px;margin-bottom:10px">RASCUNHO — ' + err.length + ' pendência(s) ainda abertas</div>');
    A.toast(preview ? 'Gerando a prévia…' : 'Gerando o contrato…');
    try {
      const r = await A.api.pdf(html, fileName(k), { preview, folder: A.cfg().pdfFolder, footer: out.footer });
      if (!r) return;
      if (preview) return;
      if (r.folder) A.cfg().pdfFolder = r.folder;
      const last = k.versions[k.versions.length - 1];
      const snap = snapK(k);
      k.versions.push({ n: k.ver, at: Date.now(), pdfPath: r.path, snap, summary: last ? diffK(last.snap, snap) : null });
      k.locked = true; k.pdfPath = r.path; k.updatedAt = Date.now();
      if (p.status !== 'won') { const prev = p.status; p.status = 'won'; p.statusAt = Date.now(); p.approvedVer = k.proposalVer; (p.statusLog || (p.statusLog = [])).push({ s: 'won', at: Date.now(), ver: p.ver }); if (prev === 'draft') p.sentAt = p.sentAt || Date.now(); }
      A.persist(true);
      K.rerender();
      A.toast(`Contrato ${k.number} v${k.ver} salvo (${r.pages} página${r.pages === 1 ? '' : 's'}). Quando o cliente assinar, marque como assinado.`, 'ok', { label: 'Mostrar na pasta', run: () => A.api.showFile(r.path) });
    } catch (e) { A.toast('Não consegui gerar o PDF: ' + e.message, 'err'); }
  };

  // ---------- editor de cláusula ----------
  async function editClause(k, id) {
    const lang = k.lang;
    const base = CT.byId(id);
    const tx = CT.textOf(id, lang, S.data, k);
    const extra = !base;
    const varsHelp = Object.keys(CT.VARS).map((x) => `<button class="chip" data-ins="{{${x}}}" title="${h(CT.VARS[x])}">${x}</button>`).join('');
    const r = await A.modal(extra ? 'Cláusula própria' : `Cláusula: ${tx.t}`, `
      <div class="field"><label>Título</label><input class="input" id="cl-t" value="${h(tx.t)}"></div>
      <div class="field"><label>Texto · uma linha por item</label><textarea class="input mono-ta" id="cl-x" rows="12">${h(tx.x)}</textarea>
      <span class="hint">{{nome}} vira o dado do contrato. [[flag|texto]] só aparece quando a flag vale; [[!flag|texto]] quando não vale. Idioma: ${lang === 'es' ? 'espanhol' : 'português'}.</span></div>
      <details class="more"><summary>Variáveis (clique para inserir)</summary><div class="chips vars">${varsHelp}</div><p class="hint">Flags: ${h(CT.FLAGS.join(', '))}</p></details>`,
    [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }].concat(extra ? [{ id: 'del', label: 'Excluir cláusula', cls: 'is-quiet' }] : [{ id: 'reset', label: 'Voltar ao padrão', cls: 'is-quiet' }, { id: 'lib', label: 'Salvar como padrão de todos' }]).concat([{ id: 'ok', label: extra ? 'Salvar' : 'Só neste contrato', cls: 'is-primary' }]), {
      wide: true,
      onOpen: (bd) => bd.addEventListener('click', (e) => { const b = e.target.closest('[data-ins]'); if (!b) return; const ta = bd.querySelector('#cl-x'); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + b.dataset.ins + ta.value.slice(ta.selectionEnd); ta.focus(); ta.selectionStart = ta.selectionEnd = s + b.dataset.ins.length; }),
    });
    if (!r || r.id === 'no') return;
    const t = r.root.querySelector('#cl-t').value.trim(), x = r.root.querySelector('#cl-x').value;
    if (extra) {
      const i = k.clauses.extra.findIndex((e) => e.id === id);
      if (r.id === 'del') { k.clauses.extra.splice(i, 1); A.undoToast('Cláusula excluída.'); }
      else if (i >= 0) Object.assign(k.clauses.extra[i], { t, x });
    } else if (r.id === 'reset') { delete k.clauses.edit[id]; A.toast('Cláusula voltou ao texto padrão.'); }
    else if (r.id === 'lib') {
      S.data.contractTexts[id] = S.data.contractTexts[id] || {};
      S.data.contractTexts[id][lang] = { t, x };
      delete k.clauses.edit[id];
      A.toast('Salvo como padrão: vale para os próximos contratos.', 'ok');
    } else k.clauses.edit[id] = { lang, t, x };
    A.persist(); K.rerender();
  }

  // ---------- menus ----------
  function stateMenu(b, k) {
    const items = [{ kicker: `Agora: ${K.state(k).name.toLowerCase()}` }];
    if (!k.locked) items.push({ label: 'Gerar contrato (PDF)', icon: ICON.pdf, run: () => K.generate(false) });
    if (k.locked && !k.signedAt) items.push({ label: 'Marcar como assinado', icon: ICON.check, run: () => sign(k) }, { label: `Criar v${k.ver + 1} (mudar algo)`, icon: ICON.edit, run: () => K.startNewVersion(k) });
    if (k.signedAt) items.push({ label: 'Desmarcar assinado', icon: ICON.x, run: () => { k.signedAt = null; A.persist(); K.rerender(); } });
    items.push('-', { label: 'Histórico de versões', icon: ICON.list, run: () => K.history(k) });
    A.menu(b, items);
  }
  async function sign(k) {
    const r = await A.modal('Contrato assinado', `<div class="field"><label>Data da assinatura</label><input class="input" type="date" id="sg-d" value="${C.isoDay(new Date())}"></div><p class="hint">O contrato fica travado. Se depois precisar mudar algo, o certo é fazer um aditivo.</p>`, [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }, { id: 'ok', label: 'Marcar assinado', cls: 'is-primary' }]);
    if (!r || r.id !== 'ok') return;
    const d = r.root.querySelector('#sg-d').value || C.isoDay(new Date());
    k.signedAt = new Date(d + 'T12:00:00').getTime();
    A.persist(); K.rerender();
    A.toast(`Contrato ${k.number} assinado em ${C.fmtDate(k.signedAt)}.`, 'ok');
  }
  function moreMenu(b, k) {
    const p = K.propOf(k);
    A.menu(b, [
      p ? { label: `Abrir orçamento ${p.number}`, icon: ICON.edit, run: () => E.open(p.id, 0) } : null,
      { label: 'Histórico de versões', icon: ICON.list, run: () => K.history(k) },
      { label: 'Mostrar PDF na pasta', icon: ICON.folder, disabled: !k.pdfPath, run: () => A.api.showFile(k.pdfPath) },
      { label: 'Textos padrão das cláusulas', icon: ICON.book, run: () => { S.sel.catalogTab = 'clauses'; A.go('catalog'); } },
      '-',
      { label: 'Excluir contrato', icon: ICON.trash, run: () => K.remove(k.id) },
    ].filter(Boolean));
  }

  // ---------- ações ----------
  K.act = async function (act, b) {
    const k = K.cur();
    switch (act) {
      case 'ct-open': K.open(b.dataset.id); return true;
      case 'ct-new': { const p = S.data.proposals.find((x) => x.id === b.dataset.id); if (p) K.forProposal(p); return true; }
      case 'ct-adj-done': adjustDone(); return true;
      case 'ct-backto': if (S.backTo) K.open(S.backTo.id, S.backTo.step); return true;
      case 'ct-backto-x': S.backTo = null; A.renderTabs(); return true;
      case 'ct-adj-cancel': adjustCancel(); return true;
      case 'ct-row-more': {
        const x = S.data.contracts.find((y) => y.id === b.dataset.id); if (!x) return true;
        const p = K.propOf(x);
        A.menu(b, [{ label: 'Abrir contrato', icon: ICON.edit, run: () => K.open(x.id) }, p ? { label: `Abrir orçamento ${p.number}`, icon: ICON.book, run: () => E.open(p.id, 0) } : null, { label: 'Mostrar PDF na pasta', icon: ICON.folder, disabled: !x.pdfPath, run: () => A.api.showFile(x.pdfPath) }, '-', { label: 'Excluir', icon: ICON.trash, run: () => K.remove(x.id) }].filter(Boolean));
        return true;
      }
    }
    if (!k) return false;
    if (K.isLocked() && !LOCK_OK.has(act) && !['ct-back', 'ct-pv', 'ct-more', 'ct-state', 'ct-lib'].includes(act) && b.closest('#view-contract')) { K.lockedToast(); return true; }
    const p = K.propOf(k);
    switch (act) {
      case 'ct-back': S.listMode = S.listMode || 'props'; A.go('list', { noBack: true }); return true;
      case 'ct-step': S.ctStep = +b.dataset.i; K.rerender(); $('#ct-form').scrollTop = 0; return true;
      case 'ct-pv': A.cfg().previewOpen = A.cfg().previewOpen === false; A.persist(); K.render(); return true;
      case 'ct-more': moreMenu(b, k); return true;
      case 'ct-state': stateMenu(b, k); return true;
      case 'ct-hist': K.history(k); return true;
      case 'ct-prop': if (p) E.open(p.id, 0); return true;
      case 'ct-prop-done': if (p && !p.locked) { A.recordVersion(p, ''); k.proposalVer = p.ver; if (p.status === 'won') p.approvedVer = p.ver; A.persist(); K.rerender(); A.toast(`v${p.ver} do orçamento guardada. O contrato usa ela.`, 'ok'); } return true;
      case 'ct-pk': k.packageId = b.dataset.v; { const pk = p.packages.find((x) => x.id === k.packageId); if (pk) { const pi = C.planInfo(pk); k.type = k.type === 'freela' ? 'freela' : pi.kind; k.cond.months = pi.months || ''; k.cond.renew = pk.renew || 'auto'; p.chosenPackageId = pk.id; } } A.persist(); K.rerender(); return true;
      case 'ct-extra': { const s = new Set(k.extras || []); if (b.checked) s.add(b.dataset.v); else s.delete(b.dataset.v); k.extras = [...s]; A.persist(); K.live(); renderSteps(); return true; }
      case 'ct-scope-same': if (!p.locked) { A.toast(`Antes, conclua ou descarte a v${p.ver} que está em edição.`, 'err'); return true; } k.ok.scope = true; k.adjNote = null; k.proposalVer = p.ver; A.persist(); K.rerender(); return true;
      case 'ct-scope-reset': k.ok.scope = false; A.persist(); K.rerender(); return true;
      case 'ct-adjust': K.adjust(k); return true;
      case 'ct-ok': k.ok[b.dataset.f] = true; A.persist(); K.rerender(); return true;
      case 'ct-type': k.type = b.dataset.v; if (CT.isRec(k.type) && !k.cond.months) { const m = CT.money(k, p); if (m.pi) k.cond.months = m.pi.months || ''; } A.persist(); K.rerender(); return true;
      case 'ct-media': { const s = new Set(k.cond.media || []); if (s.has(b.dataset.v)) s.delete(b.dataset.v); else s.add(b.dataset.v); k.cond.media = Object.keys(CT.MEDIA).filter((x) => s.has(x)); A.persist(); K.rerender(); return true; }
      case 'ct-fix-fine': k.cond.finePct = 2; A.persist(); K.rerender(); A.toast('Multa ajustada para 2%.'); return true;
      case 'ct-cnpj': {
        if (!K.validCNPJ(k.client.doc)) { A.toast('Digite um CNPJ válido primeiro.', 'err'); return true; }
        if (!A.api.cnpj) { A.toast('A consulta só funciona no aplicativo instalado.'); return true; }
        b.disabled = true; A.toast('Consultando a Receita…');
        try { k.lookup = await A.api.cnpj(k.client.doc); k.client.doc = K.fmtDoc('cnpj', k.client.doc); A.persist(); K.rerender(); A.toast('Dados da Receita carregados. Compare com o que está no contrato.', 'ok'); }
        catch (e) { A.toast('Não consegui consultar: ' + e.message, 'err'); b.disabled = false; }
        return true;
      }
      case 'ct-dnit': A.api.openExternal('https://www.dnit.gov.py/web/portal-institucional/listado-de-ruc-con-sus-equivalencias'); A.toast(K.validRUC(k.client.doc) ? 'O dígito verificador do RUC está certo. Na DNIT dá para conferir o nome.' : 'Confira o RUC na constância ou na lista da DNIT.'); return true;
      case 'ct-lk': {
        const lk = k.lookup; if (!lk) return true;
        if (b.dataset.k === 'razao') { k.client.legalName = lk.razao; k.ok.legalName = true; }
        if (b.dataset.k === 'end') { k.client.address = lk.endereco; if (lk.cidade) k.client.city = lk.cidade; k.ok.address = true; k.ok.city = true; }
        if (b.dataset.k === 'socio') { const s = lk.socios[+b.dataset.i]; if (s) { k.client.repName = s.nome.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase()); k.client.repRole = s.qual.replace(/^\d+-/, ''); k.ok.repName = true; } }
        A.persist(); K.rerender(); return true;
      }
      case 'ct-save-client': {
        let cl = A.clientOf(p);
        if (!cl) { cl = { id: A.uid(), name: p.contactName || '', company: p.clientName || '', phone: '', email: '', city: '', doc: '', notes: '' }; S.data.clients.unshift(cl); p.clientId = cl.id; }
        const x = k.client;
        Object.assign(cl, { legalName: x.legalName, kind: x.kind, doc: x.doc, docType: x.docType, address: x.address, city: x.city || cl.city, repName: x.repName, repRole: x.repRole, repDoc: x.repDoc, repDocType: x.repDocType, email: x.email || cl.email, phone: x.phone || cl.phone });
        A.persist(); A.toast('Dados guardados no cadastro do cliente: o próximo contrato já vem preenchido.', 'ok'); return true;
      }
      case 'ct-cl-tog': {
        const id = b.dataset.id;
        const ctx = ctxOf(k); const v = CT.vars(ctx);
        const c = CT.clauseList(ctx, v).find((x) => x.id === id);
        if (c && !c.applies && b.checked) { A.toast('Essa cláusula não se aplica a este tipo de contrato.'); b.checked = false; return true; }
        if (b.checked) delete k.clauses.off[id]; else k.clauses.off[id] = true;
        if (b.checked && S.data.contractOff[id]) k.clauses.off[id] = false;
        A.persist(); K.rerender(); return true;
      }
      case 'ct-cl-edit': editClause(k, b.dataset.id); return true;
      case 'ct-cl-add': { const id = 'x' + A.uid(); k.clauses.extra.push({ id, t: 'Nova cláusula', x: '' }); A.persist(); editClause(k, id); return true; }
      case 'ct-lib': S.sel.catalogTab = 'clauses'; A.go('catalog'); return true;
      case 'ct-gen': K.generate(false); return true;
      case 'ct-gen-view': K.generate(true); return true;
      case 'ct-new-ver': K.startNewVersion(k); return true;
      case 'ct-sign': sign(k); return true;
      case 'ct-unsign': k.signedAt = null; A.persist(); K.rerender(); return true;
      case 'ct-open-pdf': A.api.openPath(k.pdfPath).then((ok) => { if (!ok) A.toast('Não encontrei o PDF (foi movido?).', 'err'); }); return true;
    }
    return false;
  };

  // ---------- lista de contratos ----------
  K.listView = function () {
    const q = S.listSearch.trim().toLowerCase();
    const all = S.data.contracts;
    const list = all.filter((k) => { const p = K.propOf(k); return !q || [k.number, k.client.legalName, p && p.number, p && A.clientLabel(p)].join(' ').toLowerCase().includes(q); });
    const nP = S.data.proposals.filter((p) => !p.isTemplate).length;
    const rowK = (k) => {
      const p = K.propOf(k), st = K.state(k);
      const m = p ? CT.money(k, p) : null;
      const fx = p ? fxOf(p) : null;
      const val = m ? C.fmtMoney(C.conv(m.fixed ? m.total : m.per, p.base || 'BRL', k.cur, fx), k.cur) + (m.fixed ? '' : '/mês') : '—';
      return `<div class="prow" data-act="ct-open" data-id="${k.id}" tabindex="0" role="button">
        <span class="no mono">${h(k.number)}<i class="vno">v${k.ver}${k.locked || k.signedAt ? '' : '*'}</i></span>
        <span class="who"><b>${h(k.client.legalName || (p ? A.clientLabel(p) : '—'))}</b><span class="ff-meta">${h(CT.TYPES[k.type].pt)} · ${p ? h(p.number) + ' v' + k.proposalVer : 'orçamento excluído'} · ${k.country === 'BR' ? 'Brasil' : 'Paraguai'}</span></span>
        <span class="ktag">${k.lang.toUpperCase()}</span>
        <span class="stag"><span class="dot ${st.dot}"></span><span class="sn">${h(st.name)}<i>${k.signedAt ? h(C.fmtDate(k.signedAt)) : h(C.fmtDate(k.updatedAt))}</i></span></span>
        <span class="val"><b class="mono">${h(val)}</b></span>
        <span class="ra"><button class="icon-btn" data-act="ct-row-more" data-id="${k.id}" title="Mais opções">${ICON.more}</button></span></div>`;
    };
    const won = S.data.proposals.filter((p) => !p.isTemplate && p.status === 'won' && !K.ofProposal(p).length);
    $('#view-list').innerHTML = `<div class="page">
      <div class="page-head"><h1 class="ff-h1">Orçamentos</h1>
        <div class="ff-seg is-small modes"><button data-act="list-mode" data-v="props">Orçamentos <span class="c">${nP}</span></button><button class="on" data-act="list-mode" data-v="contracts">Contratos <span class="c">${all.length}</span></button></div>
        <div class="actions"></div></div>
      <div class="toolbar"><label class="search">${ICON.search}<input class="jornal-s" id="list-q" value="${h(S.listSearch)}" placeholder="Buscar por cliente ou número" aria-label="Buscar"></label></div>
      ${won.length ? `<div class="lgroup"><span class="dot live"></span><b>Aprovados sem contrato</b><span class="ff-meta">${won.length}</span></div><div class="alist">${won.map((p) => `<div class="arow" data-act="ct-new" data-id="${p.id}" role="button" tabindex="0"><span class="dot live"></span><b>${h(A.clientLabel(p))}</b><span class="ff-meta">${h(p.number)}${p.title ? ' · ' + h(p.title) : ''}</span><span class="ff-btn is-small is-accent">${ICON.book}Gerar contrato</span></div>`).join('')}</div>` : ''}
      ${list.length ? `<div class="lgroup"><b>Contratos</b><span class="ff-meta">${list.length}</span></div><div class="plist">${list.map(rowK).join('')}</div>` : `<div class="ff-empty"><b>${q ? 'Nada encontrado' : 'Nenhum contrato ainda'}</b><span>Marque um orçamento como Aprovado e use “Gerar contrato”. Os dados, valores e prazos vêm dele.</span></div>`}
    </div>`;
    const qi = $('#list-q');
    qi.oninput = () => { S.listSearch = qi.value; const pos = qi.selectionStart; K.listView(); const n = $('#list-q'); n.focus(); n.setSelectionRange(pos, pos); };
  };

  // ---------- biblioteca de cláusulas (Catálogo) ----------
  const WHEN = { '': 'em todo contrato', recorrente: 'só nos planos (mensal, à vista, parcelado)', '!recorrente': 'serviço único, evento e freela', pessoas: 'quando aparecem pessoas', drone: 'quando tem drone' };
  K.libraryView = function () {
    const lang = S.sel.clLang || 'pt';
    const d = S.data;
    const cfg = d.contractCfg;
    const num = (f, label, suf) => A.field(label, `<div class="affix">${A.inp('kc', f, cfg[f], { num: true, ph: '0', label })}${suf ? `<span class="suf">${h(suf)}</span>` : ''}</div>`);
    const rows = CT.CLAUSES.map((c, i) => {
      const sv = d.contractTexts[c.id] && d.contractTexts[c.id][lang];
      const tx = sv || c[lang];
      return `<div class="clrow ${d.contractOff[c.id] ? 'off' : ''}"><span class="n mono">${String(i + 1).padStart(2, '0')}</span><button class="clt" data-act="kl-edit" data-id="${c.id}"><b>${h(tx.t)}</b><span class="ff-meta">${h(WHEN[c.when.join(' ')] || (c.when.length ? c.when.join(', ') : 'em todo contrato'))}</span></button>${sv ? '<span class="tagx">sua versão</span>' : '<span></span>'}<label class="toggle small" title="Entra por padrão"><input type="checkbox" data-act="kl-tog" data-id="${c.id}" ${d.contractOff[c.id] ? '' : 'checked'}><span class="sw"></span></label><button class="icon-btn" data-act="kl-edit" data-id="${c.id}" title="Editar">${ICON.edit}</button></div>`;
    }).join('');
    return `<p class="hint lead-hint">Os textos que entram nos contratos. Cada contrato liga só as cláusulas que fazem sentido para o tipo (evento, plano mensal, freela…). Mudanças aqui valem para os próximos contratos; os já gerados ficam como estão. <b>Peça para um advogado revisar estes textos uma vez</b> — depois disso, todo contrato sai certo.</p>
      ${E.blk('Padrões das condições', 'cada contrato começa com estes valores', `<div class="grid3">${num('revisions', 'Rodadas de ajuste', 'por peça')}${num('approvalDays', 'Prazo para aprovar', 'dias úteis')}${num('deliveryDays', 'Entrega da 1ª versão', 'dias úteis')}${num('depositPct', 'Sinal', '%')}${num('finePct', 'Multa por atraso', '%')}${num('interestPct', 'Juros', '% ao mês')}${num('suspendDays', 'Suspende após', 'dias')}${num('cancelDays', 'Aviso para cancelar', 'dias')}${num('cancelFeePct', 'Taxa de cancelamento', '%')}${num('noticeDays', 'Aviso prévio (planos)', 'dias')}${num('exitPct', 'Multa por sair antes', '%')}${num('retentionDays', 'Backup', 'dias')}</div>
        <div class="grid2">${A.field('Foro no Paraguai', A.inp('kc', 'forumPY', cfg.forumPY))}${A.field('Foro no Brasil', A.inp('kc', 'forumBR', cfg.forumBR))}</div>`)}
      ${E.blk('Cláusulas', `${CT.CLAUSES.length}`, `<div class="ff-seg is-small" style="margin-bottom:10px"><button data-act="kl-lang" data-v="pt" class="${lang === 'pt' ? 'on' : ''}">Português</button><button data-act="kl-lang" data-v="es" class="${lang === 'es' ? 'on' : ''}">Español</button></div><div class="cllist">${rows}</div>`)}`;
  };
  K.libAct = async function (act, b) {
    const d = S.data;
    if (act === 'kl-lang') { S.sel.clLang = b.dataset.v; V.catalog(); return true; }
    if (act === 'kl-tog') { if (b.checked) delete d.contractOff[b.dataset.id]; else d.contractOff[b.dataset.id] = true; A.persist(); V.catalog(); return true; }
    if (act === 'kl-edit') {
      const id = b.dataset.id, lang = S.sel.clLang || 'pt';
      const c = CT.byId(id);
      const sv = d.contractTexts[id] && d.contractTexts[id][lang];
      const tx = sv || c[lang];
      const r = await A.modal(`Cláusula padrão (${lang.toUpperCase()})`, `<div class="field"><label>Título</label><input class="input" id="cl-t" value="${h(tx.t)}"></div><div class="field"><label>Texto · uma linha por item</label><textarea class="input mono-ta" id="cl-x" rows="14">${h(tx.x)}</textarea><span class="hint">{{nome}} vira o dado do contrato; [[flag|texto]] só aparece quando a flag vale. Variáveis: ${h(Object.keys(CT.VARS).join(', '))}.</span></div>`,
        [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }].concat(sv ? [{ id: 'reset', label: 'Voltar ao texto do app', cls: 'is-quiet' }] : []).concat([{ id: 'ok', label: 'Salvar', cls: 'is-primary' }]), { wide: true });
      if (!r || r.id === 'no') return true;
      if (r.id === 'reset') { delete d.contractTexts[id][lang]; } else { d.contractTexts[id] = d.contractTexts[id] || {}; d.contractTexts[id][lang] = { t: r.root.querySelector('#cl-t').value.trim(), x: r.root.querySelector('#cl-x').value }; }
      A.persist(); V.catalog(); return true;
    }
    return false;
  };

  // ---------- dados ----------
  K.normalize = function (d) {
    if (!Array.isArray(d.contracts)) d.contracts = [];
    d.contractCfg = Object.assign({}, K.CFG_DEF, d.contractCfg || {});
    if (!d.contractTexts || typeof d.contractTexts !== 'object') d.contractTexts = {};
    if (!d.contractOff || typeof d.contractOff !== 'object') d.contractOff = {};
    d.contracts.forEach((k) => {
      k.versions = k.versions || []; k.clauses = Object.assign({ off: {}, edit: {}, extra: [] }, k.clauses || {}); k.ok = k.ok || {}; k.src = k.src || {}; k.extras = k.extras || [];
      k.cond = Object.assign({}, K.CFG_DEF, k.cond || {}); k.client = Object.assign({ kind: 'pj', legalName: '', docType: 'ruc', doc: '', address: '', city: '', country: k.country || 'PY', repName: '', repRole: '', repDoc: '', repDocType: 'ci', email: '', phone: '', consumer: false }, k.client || {});
    });
    ['legalName', 'city', 'repName', 'repDoc', 'repRole'].forEach((f) => { if (d.company[f] == null) d.company[f] = f === 'city' ? 'Ciudad del Este' : f === 'repName' ? d.company.signName || '' : ''; });
    if (!d.company.docType) d.company.docType = 'ruc';
    return d;
  };
})();
