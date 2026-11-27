/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
// Precifica Viva — monta o HTML da proposta (impresso em PDF pelo Electron e usado na prévia ao vivo).
(function (root) {
  'use strict';
  const C = root.Calc;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- textos fixos do documento ----------
  const L = {
    pt: {
      html: 'pt-BR', proposal: 'Proposta comercial', for: 'Para', number: 'Nº', date: 'Data', valid: 'Válida até', by: 'Preparada por', contact: 'Contato',
      letter: 'Apresentação', hello: 'Olá', about: 'Sobre', scope: 'O projeto', objective: 'Objetivo', scopeT: 'Escopo', deliverables: 'Entregáveis', notIncluded: 'Não está incluso',
      offer: 'Proposta', offerPk: 'Planos', offerPr: 'Investimento', recommended: 'Mais escolhido', from: 'de', to: 'por', minTerm: 'Contrato mínimo', contractTotal: 'Total do contrato', duration: 'Duração', mo1: 'mês', moN: 'meses', inInst: 'em {n}× de', inParts: 'em {n} parcelas', noTerm: 'sem prazo, cancela com aviso', upfront: 'à vista', renewAuto: 'renovação automática', renewEnd: 'sem renovação automática', includes: 'O que está incluso',
      item: 'Item', qty: 'Qtd.', unit: 'Unitário', total: 'Total', subtotal: 'Subtotal', discount: 'Desconto', fees: 'Adicionais', grand: 'Investimento total',
      extras: 'Opcionais', extrasSub: 'Para somar à proposta, se fizer sentido.', timeline: 'Cronograma', stage: 'Etapa', when: 'Quando',
      works: 'Trabalhos recentes', watch: 'Assistir', testimonials: 'Quem já trabalhou com a gente', clients: 'Clientes atendidos', payment: 'Pagamento', methods: 'Formas de pagamento', conditions: 'Condição', terms: 'Condições gerais',
      accept: 'Próximos passos', steps: ['Aprovar a proposta', 'Confirmar a forma de pagamento', 'Agendar o início'], approveWa: 'Aprovar pelo WhatsApp', scanQr: 'Aponte a câmera para aprovar', sign: 'Aceite do cliente', signName: 'Nome e assinatura', signDate: 'Data',
      rate: 'Câmbio de', approx: 'aprox.', once: 'pagamento único', perPkg: 'por', valueOf: 'do valor', portfolio: 'Portfólio', page: 'Página', of: 'de',
      waText: (n) => `Olá! Aprovo a proposta ${n}.`, included: 'incluso',
    },
    es: {
      html: 'es-PY', proposal: 'Propuesta comercial', for: 'Para', number: 'N.º', date: 'Fecha', valid: 'Válida hasta', by: 'Preparada por', contact: 'Contacto',
      letter: 'Presentación', hello: 'Hola', about: 'Sobre', scope: 'El proyecto', objective: 'Objetivo', scopeT: 'Alcance', deliverables: 'Entregables', notIncluded: 'No incluye',
      offer: 'Propuesta', offerPk: 'Planes', offerPr: 'Inversión', recommended: 'El más elegido', from: 'de', to: 'por', minTerm: 'Contrato mínimo', contractTotal: 'Total del contrato', duration: 'Duración', mo1: 'mes', moN: 'meses', inInst: 'en {n} cuotas de', inParts: 'en {n} cuotas', noTerm: 'sin plazo, se cancela con aviso', upfront: 'al contado', renewAuto: 'renovación automática', renewEnd: 'sin renovación automática', includes: 'Qué incluye',
      item: 'Ítem', qty: 'Cant.', unit: 'Unitario', total: 'Total', subtotal: 'Subtotal', discount: 'Descuento', fees: 'Adicionales', grand: 'Inversión total',
      extras: 'Opcionales', extrasSub: 'Para sumar a la propuesta, si tiene sentido.', timeline: 'Cronograma', stage: 'Etapa', when: 'Cuándo',
      works: 'Trabajos recientes', watch: 'Ver', testimonials: 'Quienes ya trabajaron con nosotros', clients: 'Clientes', payment: 'Pago', methods: 'Formas de pago', conditions: 'Condición', terms: 'Condiciones generales',
      accept: 'Próximos pasos', steps: ['Aprobar la propuesta', 'Confirmar la forma de pago', 'Agendar el inicio'], approveWa: 'Aprobar por WhatsApp', scanQr: 'Apuntá la cámara para aprobar', sign: 'Aceptación del cliente', signName: 'Nombre y firma', signDate: 'Fecha',
      rate: 'Cambio del', approx: 'aprox.', once: 'pago único', perPkg: 'por', valueOf: 'del valor', portfolio: 'Portafolio', page: 'Página', of: 'de',
      waText: (n) => `¡Hola! Apruebo la propuesta ${n}.`, included: 'incluido',
    },
    en: {
      html: 'en', proposal: 'Proposal', for: 'For', number: 'No.', date: 'Date', valid: 'Valid until', by: 'Prepared by', contact: 'Contact',
      letter: 'Hello', hello: 'Hi', about: 'About', scope: 'The project', objective: 'Goal', scopeT: 'Scope', deliverables: 'Deliverables', notIncluded: 'Not included',
      offer: 'Proposal', offerPk: 'Plans', offerPr: 'Investment', recommended: 'Most popular', from: 'from', to: 'now', minTerm: 'Minimum term', contractTotal: 'Contract total', duration: 'Term', mo1: 'month', moN: 'months', inInst: 'in {n} payments of', inParts: 'in {n} payments', noTerm: 'no fixed term, cancel with notice', upfront: 'paid upfront', renewAuto: 'auto-renews', renewEnd: 'no auto-renewal', includes: "What's included",
      item: 'Item', qty: 'Qty', unit: 'Unit', total: 'Total', subtotal: 'Subtotal', discount: 'Discount', fees: 'Additional', grand: 'Total investment',
      extras: 'Add-ons', extrasSub: 'Optional extras for this proposal.', timeline: 'Timeline', stage: 'Stage', when: 'When',
      works: 'Recent work', watch: 'Watch', testimonials: 'What clients say', clients: 'Clients', payment: 'Payment', methods: 'Payment methods', conditions: 'Terms', terms: 'General terms',
      accept: 'Next steps', steps: ['Approve the proposal', 'Confirm payment', 'Schedule the start'], approveWa: 'Approve on WhatsApp', scanQr: 'Scan to approve', sign: 'Client approval', signName: 'Name and signature', signDate: 'Date',
      rate: 'Exchange rate of', approx: 'approx.', once: 'one-time', perPkg: 'per', valueOf: 'of total', portfolio: 'Portfolio', page: 'Page', of: 'of',
      waText: (n) => `Hi! I approve proposal ${n}.`, included: 'included',
    },
  };

  const SECTION_NAMES = {
    cover: 'Capa', letter: 'Apresentação', about: 'Sobre a empresa', scope: 'O projeto', offer: 'Proposta (pacotes ou itens)', extras: 'Opcionais', timeline: 'Cronograma',
    works: 'Trabalhos (portfólio)', testimonials: 'Depoimentos', clients: 'Clientes atendidos', payment: 'Formas de pagamento', terms: 'Condições gerais', accept: 'Próximos passos e aceite',
  };
  const DEFAULT_SECTIONS = [
    { id: 'cover', on: true, newPage: true },
    { id: 'letter', on: true, newPage: true },
    { id: 'about', on: true, newPage: false },
    { id: 'works', on: true, newPage: false },
    { id: 'scope', on: true, newPage: true },
    { id: 'offer', on: true, newPage: true },
    { id: 'extras', on: true, newPage: false },
    { id: 'timeline', on: true, newPage: false },
    { id: 'testimonials', on: true, newPage: false },
    { id: 'clients', on: true, newPage: false },
    { id: 'payment', on: true, newPage: true },
    { id: 'terms', on: true, newPage: false },
    { id: 'accept', on: true, newPage: false },
  ];

  const THEMES = {
    paper: { bg: '#f6f6f3', ink: '#111111', ink2: '#4f4f4a', ink3: '#6a6a64', rule: '#111111', hair: '#d3d3ce', hair2: '#e2e2de', sunk: '#ebebe8' },
    white: { bg: '#ffffff', ink: '#111111', ink2: '#4f4f4a', ink3: '#6a6a64', rule: '#111111', hair: '#d3d3ce', hair2: '#e6e6e2', sunk: '#f1f1ee' },
    night: { bg: '#141413', ink: '#ededE9', ink2: '#b4b4ad', ink3: '#8f8f88', rule: '#ededE9', hair: '#3a3a37', hair2: '#2a2a28', sunk: '#1e1e1c' },
  };

  // ---------- texto rico simples ----------
  // linhas começando com "-" ou "•" viram lista; linha em branco separa parágrafos
  function rich(text) {
    const s = String(text || '').replace(/\r/g, '').trim();
    if (!s) return '';
    const blocks = s.split(/\n\s*\n/);
    return blocks.map((b) => {
      const lines = b.split('\n');
      if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) return `<ul class="bul">${lines.map((l) => `<li>${esc(l.replace(/^\s*[-•*]\s+/, ''))}</li>`).join('')}</ul>`;
      return `<p>${lines.map(esc).join('<br>')}</p>`;
    }).join('');
  }
  const lines = (text) => String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/^\s*[-•*\d.)]+\s+/, '').trim()).filter(Boolean);

  // ---------- QR ----------
  function qrSvg(text, color, size) {
    if (!root.qrcode || !text) return '';
    try {
      const q = root.qrcode(0, 'M');
      q.addData(unescape(encodeURIComponent(text)), 'Byte');
      q.make();
      const n = q.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" width="${size}" height="${size}" shape-rendering="crispEdges"><path d="${d}" fill="${color}"/></svg>`;
    } catch (e) { return ''; }
  }
  function stars(n, color) { const s = '<svg viewBox="0 0 24 24" width="10" height="10"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="' + color + '"/></svg>'; return s.repeat(Math.min(5, n)); }
  const digits = (s) => String(s || '').replace(/\D/g, '');

  // ---------- etiquetas [empresa] e [contato] ----------
  // aceita também as formas em espanhol e inglês (a tradução automática gera [contacto], [company]…)
  const TAG_RE = /\[\s*(empresa|contato|contacto|company|contact|cliente)\s*\]/gi;
  const TAG_KEY = { empresa: 'empresa', company: 'empresa', cliente: 'empresa', contato: 'contato', contacto: 'contato', contact: 'contato' };
  function tagNames(p, data) {
    const c = ((data && data.clients) || []).find((x) => x.id === p.clientId) || {};
    return { empresa: String(p.clientName || c.company || c.name || '').trim(), contato: String(p.contactName || (c.company ? c.name : '') || '').trim() };
  }
  function fillText(str, names) { return typeof str === 'string' ? str.replace(TAG_RE, (m, k) => names[TAG_KEY[k.toLowerCase()]] || m) : str; }
  function fillTags(o, names) {
    if (typeof o === 'string') return fillText(o, names);
    if (Array.isArray(o)) return o.map((x) => fillTags(x, names));
    if (o && typeof o === 'object') { const r = {}; Object.keys(o).forEach((k) => { r[k] = fillTags(o[k], names); }); return r; }
    return o;
  }
  // etiquetas usadas nos textos da proposta cujo nome está vazio
  function missingTags(p, data) {
    const names = tagNames(p, data);
    const used = new Set();
    const scan = (o) => { if (typeof o === 'string') { let m; TAG_RE.lastIndex = 0; while ((m = TAG_RE.exec(o))) used.add(TAG_KEY[m[1].toLowerCase()]); } else if (o && typeof o === 'object') Object.values(o).forEach(scan); };
    scan(p);
    return ['empresa', 'contato'].filter((k) => used.has(k) && !names[k]);
  }

  // ---------- CSS ----------
  function css(t, accent, density, ct) {
    ct = ct || t;
    const dense = density === 'compact';
    return `
  @font-face{font-family:"Inter Tight";src:url(fonts/inter-tight-latin-wght-normal.woff2) format("woff2");font-weight:100 900}
  @font-face{font-family:"Inter Tight";src:url(fonts/inter-tight-latin-ext-wght-normal.woff2) format("woff2");font-weight:100 900;unicode-range:U+0100-02BA,U+20A0-20C0}
  @font-face{font-family:"IBM Plex Mono";src:url(fonts/ibm-plex-mono-latin-400-normal.woff2) format("woff2");font-weight:400}
  @font-face{font-family:"IBM Plex Mono";src:url(fonts/ibm-plex-mono-latin-500-normal.woff2) format("woff2");font-weight:500}
  @font-face{font-family:"IBM Plex Mono";src:url(fonts/ibm-plex-mono-latin-600-normal.woff2) format("woff2");font-weight:600}
  @page{size:A4;margin:16mm 17mm 17mm;background:${t.bg}}
  @page cover{margin:0;background:${ct.bg}}
  :root{--bg:${t.bg};--ink:${t.ink};--ink2:${t.ink2};--ink3:${t.ink3};--rule:${t.rule};--hair:${t.hair};--hair2:${t.hair2};--sunk:${t.sunk};--ac:${accent}}
  *{box-sizing:border-box}
  html{background:var(--bg)}
  body{margin:0;font-family:"Inter Tight","Segoe UI",sans-serif;color:var(--ink);font-size:${dense ? 9.6 : 10.2}pt;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:var(--bg)}
  p{margin:0 0 8px}
  .mono{font-family:"IBM Plex Mono",monospace;font-variant-numeric:tabular-nums}
  .k{font-family:"IBM Plex Mono",monospace;font-size:7.4pt;letter-spacing:.07em;text-transform:uppercase;color:var(--ink3);font-weight:500}
  .ac{color:var(--ac)}
  img{display:block;max-width:100%}

  section.sec{padding-top:2px}
  section.sec.np{break-before:page}
  section.sec+section.sec:not(.np){margin-top:${dense ? 26 : 34}px}
  .sh{display:flex;align-items:baseline;gap:14px;border-top:1.5px solid var(--rule);padding-top:9px;margin-bottom:${dense ? 14 : 18}px;break-after:avoid}
  .sh .n{font-family:"IBM Plex Mono",monospace;font-size:8pt;color:var(--ac);font-weight:600;letter-spacing:.04em}
  .sh h2{margin:0;font-size:${dense ? 21 : 24}pt;line-height:1;letter-spacing:-.035em;font-weight:600}
  .sh .r{margin-left:auto;font-family:"IBM Plex Mono",monospace;font-size:7.4pt;color:var(--ink3);text-transform:uppercase;letter-spacing:.07em}
  h3{font-size:11.5pt;margin:0 0 6px;letter-spacing:-.01em;font-weight:600}
  .lead{font-size:${dense ? 11.5 : 12.5}pt;line-height:1.42;letter-spacing:-.01em;color:var(--ink)}
  .body{color:var(--ink2)}
  .body p{margin:0 0 8px}
  ul.bul{margin:0 0 8px;padding:0;list-style:none}
  ul.bul li{position:relative;padding:4px 0 4px 16px;border-bottom:1px solid var(--hair2)}
  ul.bul li:before{content:"";position:absolute;left:0;top:11px;width:7px;height:1.5px;background:var(--ac)}
  .cols2{display:grid;grid-template-columns:1fr 1fr;gap:26px}
  .avoid{break-inside:avoid}

  /* capa */
  .cover{page:cover;height:296mm;width:210mm;padding:17mm 17mm 15mm;display:flex;flex-direction:column;position:relative;--bg:${ct.bg};--ink:${ct.ink};--ink2:${ct.ink2};--ink3:${ct.ink3};--rule:${ct.rule};--hair:${ct.hair};--hair2:${ct.hair2};--sunk:${ct.sunk};background:var(--bg);color:var(--ink);overflow:hidden;box-shadow:0 3mm 0 0 var(--bg)}
  .cover .top{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
  .cover .top .no{text-align:right}
  .cover .top .no .mono{font-size:10pt;display:block;margin-top:2px}
  .cover .mid{margin-top:auto;padding-bottom:8mm}
  .cover .mid .k{display:flex;align-items:center;gap:8px}
  .cover .mid .k i{width:9px;height:9px;background:var(--ac);display:inline-block}
  .cover h1{font-size:50pt;line-height:.92;letter-spacing:-.05em;font-weight:600;margin:10px 0 0;max-width:170mm}
  .cover .ttl{font-size:17pt;letter-spacing:-.02em;color:var(--ink2);margin-top:12px;max-width:160mm;line-height:1.2}
  .cover .photo{margin:0 -17mm 8mm;height:105mm;background:var(--sunk);overflow:hidden}
  .cover .photo img{width:100%;height:100%;object-fit:cover}
  .cover.has-photo .mid{margin-top:12mm}
  .cover.has-photo .photo{margin-top:auto}
  .cover .meta{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;border-top:1.5px solid var(--rule);padding-top:10px}
  .cover .meta div{display:flex;flex-direction:column;gap:3px;min-width:0}
  .cover .meta span:last-child{font-size:9.5pt;overflow-wrap:anywhere}
  .logo img{max-height:15mm;max-width:62mm;object-fit:contain}
  .word{font-weight:700;letter-spacing:-.045em;font-size:20pt;line-height:1;display:flex;align-items:center;gap:7px}
  .word i{width:10px;height:10px;background:var(--ac);display:inline-block}

  /* carta */
  .letter .hello{font-size:22pt;letter-spacing:-.03em;font-weight:600;margin:0 0 14px;line-height:1.1}
  .sign{margin-top:22px;display:flex;flex-direction:column;gap:2px}
  .sign b{font-size:11pt}

  /* sobre */
  .stats{display:grid;grid-template-columns:repeat(var(--n,4),1fr);border-top:1px solid var(--hair);border-bottom:1px solid var(--hair);margin:18px 0}
  .stats div{padding:12px 14px 12px 0}
  .stats div+div{padding-left:14px;border-left:1px solid var(--hair)}
  .stats b{display:block;font-size:24pt;letter-spacing:-.04em;line-height:1;font-weight:600}
  .stats span{font-family:"IBM Plex Mono",monospace;font-size:7.6pt;color:var(--ink3);text-transform:uppercase;letter-spacing:.06em;display:block;margin-top:6px}
  .diffs{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}
  .diffs .d{display:grid;grid-template-columns:26px 1fr;padding:9px 0;border-bottom:1px solid var(--hair2);break-inside:avoid}
  .diffs .d .n{font-family:"IBM Plex Mono",monospace;font-size:8pt;color:var(--ac);font-weight:600;padding-top:2px}
  .diffs .d b{display:block;font-size:10.5pt}
  .diffs .d span{color:var(--ink2);font-size:9.4pt}
  .links{display:flex;gap:18px;align-items:center;margin-top:16px;padding-top:12px;border-top:1px solid var(--hair)}
  .links .l{display:flex;flex-direction:column;gap:2px;font-size:9.4pt}
  .links .qrbox{margin-left:auto;display:flex;align-items:center;gap:10px}

  /* escopo */
  .blocks{display:grid;grid-template-columns:150px 1fr;border-top:1px solid var(--hair)}
  .blocks>div{padding:12px 0;border-bottom:1px solid var(--hair)}
  .blocks>.k{padding-top:15px}

  /* pacotes */
  .pks{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:0;border-top:1.5px solid var(--rule);border-bottom:1px solid var(--hair)}
  .pk{padding:14px 14px 16px;position:relative;break-inside:avoid;display:flex;flex-direction:column}
  .pk+.pk{border-left:1px solid var(--hair)}
  .pk:first-child{padding-left:0}
  .pk:last-child{padding-right:0}
  .pk.feat:before{content:"";position:absolute;left:0;right:0;top:-1.5px;height:3px;background:var(--ac)}
  .pk.feat:first-child:before{left:0}
  .pk .tag{height:13px}
  .pk .tag .k{color:var(--ac);font-weight:600}
  .pk h3{font-size:15pt;letter-spacing:-.025em;margin:4px 0 2px}
  .pk .sub{color:var(--ink2);font-size:9pt;min-height:13px}
  .pk .price{margin:12px 0 2px;display:flex;align-items:baseline;gap:4px;flex-wrap:wrap}
  .pk .price b{font-size:21pt;letter-spacing:-.035em;font-weight:600;line-height:1}
  .pk .price .per{font-family:"IBM Plex Mono",monospace;font-size:8.5pt;color:var(--ink3)}
  .pk .old{margin-top:10px;font-family:"IBM Plex Mono",monospace;font-size:8pt;color:var(--ink3);text-decoration:line-through}
  .pk .alts{font-family:"IBM Plex Mono",monospace;font-size:7.8pt;color:var(--ink3);line-height:1.5}
  .pk .term{font-family:"IBM Plex Mono",monospace;font-size:7.8pt;color:var(--ink2);margin-top:8px;padding:6px 0;border-top:1px solid var(--hair2);border-bottom:1px solid var(--hair2)}
  .pk ul{list-style:none;margin:10px 0 0;padding:0}
  .pk li{display:grid;grid-template-columns:auto 1fr;gap:8px;padding:5px 0;border-bottom:1px solid var(--hair2);font-size:9.2pt;line-height:1.35;break-inside:avoid}
  .pk li .q{font-family:"IBM Plex Mono",monospace;font-weight:600;font-size:8.6pt;min-width:22px}
  .pk li .f{display:block;font-family:"IBM Plex Mono",monospace;font-size:7.4pt;color:var(--ink3);text-transform:uppercase;letter-spacing:.05em;margin-top:1px}
  .pk li .v{font-family:"IBM Plex Mono",monospace;font-size:7.6pt;color:var(--ink3)}
  .pk .note{margin-top:10px;font-size:8.6pt;color:var(--ink2)}
  .pks.stack{grid-template-columns:1fr}
  .pks.stack .pk{display:grid;grid-template-columns:200px 1fr;gap:0 22px;padding:14px 0;border-left:0;border-top:1px solid var(--hair)}
  .pks.stack .pk:first-child{border-top:0}
  .pks.stack .pk ul{margin-top:0}
  .pks.stack .pk.feat:before{top:-1px}

  /* tabela de itens */
  table{width:100%;border-collapse:collapse}
  th{font-family:"IBM Plex Mono",monospace;font-size:7.2pt;letter-spacing:.07em;text-transform:uppercase;color:var(--ink3);font-weight:500;text-align:right;padding:6px 0;border-bottom:1.5px solid var(--rule)}
  th:first-child,td:first-child{text-align:left}
  td{padding:8px 0;border-bottom:1px solid var(--hair2);text-align:right;vertical-align:top}
  td.n{font-family:"IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;font-size:9pt;white-space:nowrap;padding-left:12px}
  td .d{color:var(--ink3);font-size:8.6pt;margin-top:2px}
  tr.g td{padding-top:16px;border-bottom:1px solid var(--hair);font-weight:600;font-size:10.5pt}
  tr.g td.n{font-weight:500;color:var(--ink2)}
  tr{break-inside:avoid}
  .tot{margin-left:auto;width:96mm;margin-top:16px;break-inside:avoid}
  .tot .r{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--hair2);font-size:9.6pt}
  .tot .r span:last-child{font-family:"IBM Plex Mono",monospace}
  .tot .grand{border-bottom:1.5px solid var(--rule);border-top:1.5px solid var(--rule);padding:11px 0 10px;margin-top:6px;align-items:baseline}
  .tot .grand span:first-child{font-weight:600}
  .tot .grand span:last-child{font-family:"Inter Tight";font-size:22pt;font-weight:600;letter-spacing:-.035em}
  .tot .alts{font-family:"IBM Plex Mono",monospace;font-size:8.2pt;color:var(--ink3);text-align:right;margin-top:6px;line-height:1.55}
  .ratenote{font-family:"IBM Plex Mono",monospace;font-size:7.2pt;color:var(--ink3);margin-top:12px}

  /* opcionais e cronograma */
  .tl{border-top:1px solid var(--hair)}
  .tl .s{display:grid;grid-template-columns:30px 1fr auto;gap:10px;padding:9px 0;border-bottom:1px solid var(--hair2);break-inside:avoid}
  .tl .s .n{font-family:"IBM Plex Mono",monospace;font-size:8pt;color:var(--ac);font-weight:600;padding-top:2px}
  .tl .s .w{font-family:"IBM Plex Mono",monospace;font-size:8.6pt;color:var(--ink2);text-align:right}
  .tl .s .d{color:var(--ink3);font-size:8.8pt}

  /* depoimentos */
  .tst{border-top:1px solid var(--hair)}
  .t{display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 14px;padding:${dense ? 18 : 24}px 0 ${dense ? 18 : 24}px;border-bottom:1px solid var(--hair);break-inside:avoid}
  .t .qm{font-size:44pt;line-height:.75;color:var(--ac);font-weight:700;letter-spacing:-.05em}
  .t .tx{font-size:${dense ? 11.4 : 12.6}pt;line-height:1.5;letter-spacing:-.01em;margin:0 0 14px;max-width:150mm;color:var(--ink)}
  .t .who{display:flex;align-items:center;gap:12px}
  .t .who img{width:38px;height:38px;object-fit:cover;flex:none}
  .t .who b{display:block;font-size:10pt;font-weight:600}
  .t .who span{font-family:"IBM Plex Mono",monospace;font-size:7.6pt;color:var(--ink3);letter-spacing:.02em}
  .t .stars{margin-left:auto;display:flex;gap:3px}
  .works{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 22px}
  .w{break-inside:avoid;display:flex;flex-direction:column}
  .w .ph{aspect-ratio:16/9;background:var(--sunk);overflow:hidden}
  .w .ph img{width:100%;height:100%;object-fit:cover}
  .w .cap{display:flex;gap:12px;align-items:flex-start;padding-top:9px;border-top:1.5px solid var(--rule);margin-top:9px}
  .w .cap>div{flex:1;min-width:0}
  .w .cap b{display:block;font-size:10.6pt;font-weight:600;letter-spacing:-.01em}
  .w .cap .k{display:block;margin-top:2px}
  .w .cap .d{color:var(--ink2);font-size:8.8pt;margin-top:4px}
  .w .cap .qrw{display:flex;flex-direction:column;align-items:center;gap:2px;flex:none}
  .w .cap .qrw .k{font-size:6.4pt;margin:0}
  .works.three{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
  .works.three .w .cap b{font-size:9.8pt}
  .logos{display:grid;grid-template-columns:repeat(5,1fr);border-top:1px solid var(--hair);border-left:1px solid var(--hair)}
  .logos div{height:23mm;display:flex;align-items:center;justify-content:center;padding:10px;border-right:1px solid var(--hair);border-bottom:1px solid var(--hair);text-align:center;font-weight:600;font-size:9.6pt;letter-spacing:-.01em;break-inside:avoid}
  .logos img{max-height:13mm;max-width:100%;object-fit:contain;${t.bg === '#141413' ? 'filter:invert(1) grayscale(1) brightness(1.4);' : 'filter:grayscale(1);'}}

  /* pagamento */
  .pm{border-top:1px solid var(--hair)}
  .pm .m{display:grid;grid-template-columns:170px 1fr;gap:14px;padding:9px 0;border-bottom:1px solid var(--hair2);break-inside:avoid}
  .pm .m b{font-size:10pt}
  .pm .m span{color:var(--ink2);font-size:9.4pt;white-space:pre-wrap}
  .parts{display:grid;grid-template-columns:repeat(var(--n,2),1fr);border-top:1.5px solid var(--rule);border-bottom:1px solid var(--hair);margin-top:6px}
  .parts div{padding:11px 14px 11px 0}
  .parts div+div{padding-left:14px;border-left:1px solid var(--hair)}
  .parts b{display:block;font-size:17pt;letter-spacing:-.03em;font-weight:600;line-height:1.05}
  .parts .alts{font-family:"IBM Plex Mono",monospace;font-size:7.6pt;color:var(--ink3);margin-top:3px}
  .parts .lb{font-size:9.4pt;color:var(--ink2);margin-top:5px}
  .terms ol{margin:0;padding:0;list-style:none;counter-reset:t}
  .terms li{counter-increment:t;display:grid;grid-template-columns:26px 1fr;padding:6px 0;border-bottom:1px solid var(--hair2);color:var(--ink2);font-size:9.2pt;break-inside:avoid}
  .terms li:before{content:counter(t,decimal-leading-zero);font-family:"IBM Plex Mono",monospace;font-size:7.8pt;color:var(--ink3);padding-top:2px}

  /* aceite */
  section.s-accept{break-inside:avoid}
  .acc{display:grid;grid-template-columns:1fr 56mm;gap:26px;break-inside:avoid}
  .acc ol{list-style:none;margin:0;padding:0;counter-reset:s}
  .acc li{counter-increment:s;display:grid;grid-template-columns:30px 1fr;padding:10px 0;border-bottom:1px solid var(--hair);font-size:11pt;font-weight:500}
  .acc li:before{content:counter(s,decimal-leading-zero);font-family:"IBM Plex Mono",monospace;font-size:8pt;color:var(--ac);font-weight:600;padding-top:3px}
  .acc .qrbox{border:1px solid var(--hair);padding:12px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
  .acc .qrbox .k{line-height:1.4}
  .signs{display:grid;grid-template-columns:2fr 1fr;gap:26px;margin-top:34px;break-inside:avoid}
  .signs div{border-top:1px solid var(--rule);padding-top:6px}
  .contact{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:16px;margin-top:28px;padding-top:12px;border-top:1.5px solid var(--rule);break-inside:avoid}
  .contact div{display:flex;flex-direction:column;gap:3px;font-size:9.4pt;min-width:0;overflow-wrap:anywhere}
  .end{margin-top:26px;display:flex;justify-content:space-between;align-items:flex-end}
  .end .bye{font-size:26pt;letter-spacing:-.045em;font-weight:600;line-height:1}

  /* prévia na tela: folhas A4 separadas */
  @media screen{
    html{background:#6a6a64}
    body{background:transparent;padding:18px 0 40px}
    .sheet{width:210mm;min-height:297mm;margin:0 auto 18px;background:var(--bg);padding:16mm 17mm 17mm;box-shadow:0 8px 28px -10px #00000070}
    .sheet.cv{padding:0;background:${ct.bg}}
    section.sec.np{break-before:auto}
  }
  @media print{ .sheet{display:contents} }
  `;
  }

  // ---------- documento ----------
  // ctx = { p, data, fx, lang, img(id) → url, preview }
  function build(ctx) {
    const data = ctx.data;
    const p = fillTags(ctx.p, tagNames(ctx.p, data));
    const set = data.settings || {};
    const co = data.company || {};
    const lang = L[p.lang] ? p.lang : 'pt';
    const T = L[lang];
    const look = p.look || {};
    const themeId = THEMES[look.theme || set.pdfTheme] ? (look.theme || set.pdfTheme) : 'paper';
    const theme = THEMES[themeId];
    // capa com o tema oposto ao do documento (pode desligar em Conteúdo do PDF)
    const coverId = look.coverInvert === false ? themeId : (themeId === 'night' ? 'paper' : 'night');
    const coverTheme = THEMES[coverId];
    const accent = look.accent || set.pdfAccent || '#c2311e';
    const img = ctx.img || ((id) => 'img:' + id);
    const client = (data.clients || []).find((c) => c.id === p.clientId) || {};
    const clientName = p.clientName || client.company || client.name || '';
    const contactName = p.contactName || (client.company ? client.name : '') || '';
    const fx = ctx.fx;
    const cur = p.currencies || { main: 'BRL', show: ['BRL', 'PYG', 'USD'] };
    const main = cur.main || 'BRL';
    const others = (cur.show || []).filter((c) => c !== main && C.CUR[c]);
    const M = (brl) => C.fmtMoney(C.convert(brl, main, fx), main);
    const alts = (brl) => others.map((c) => C.fmtMoney(C.convert(brl, c, fx), c));
    const altsLine = (brl, sep) => alts(brl).join(sep || ' · ');
    const per = (period) => ((C.PERIODS[period] || C.PERIODS.once).short[lang] || '');
    const dateIso = p.date || C.isoDay(new Date());
    const validIso = C.isoDay(C.addDays(dateIso + 'T12:00:00', C.n0(p.validDays) || 15));
    const num = p.number || '';
    const usesRate = main !== 'BRL' || others.length > 0;
    const rateNote = usesRate && fx && fx.label ? `<div class="ratenote">${esc(T.rate)} ${esc(fx.dateLabel || C.fmtDate(new Date(), lang))}: ${esc(fx.label)}. ${lang === 'pt' ? 'Valores em outras moedas podem variar com a cotação do dia do pagamento.' : lang === 'es' ? 'Los valores en otras monedas pueden variar según la cotización del día del pago.' : 'Amounts in other currencies may vary with the exchange rate on payment day.'}</div>` : '';

    const brandMark = (big, dark) => co.logo
      ? `<div class="logo"><img src="${img(dark && co.logoDark ? co.logoDark : co.logo)}" style="${big ? 'max-height:17mm' : ''}"></div>`
      : `<div class="word"><i></i>${esc(co.name || 'Viva Films')}</div>`;

    const sections = (p.sections && p.sections.length ? p.sections : DEFAULT_SECTIONS).filter((s) => s.on);
    let n = 0;
    const out = [];
    const head = (title, right) => `<div class="sh"><span class="n">${String(++n).padStart(2, '0')}</span><h2>${esc(title)}</h2>${right ? `<span class="r">${esc(right)}</span>` : ''}</div>`;
    const t = (k, fb) => (p.titles && p.titles[k]) || fb;

    const R = {
      cover() {
        const photo = p.coverImage ? `<div class="photo"><img src="${img(p.coverImage)}"></div>` : '';
        const wa = co.whatsapp || co.phone || '';
        return `<div class="cover ${photo ? 'has-photo' : ''}">
          <div class="top">${brandMark(true, coverId === 'night')}<div class="no"><span class="k">${esc(T.proposal)}</span><span class="mono">${esc(T.number)} ${esc(num)}</span></div></div>
          <div class="mid">
            <div class="k"><i></i>${esc(T.for)}</div>
            <h1>${esc(clientName || '—')}</h1>
            ${p.title ? `<div class="ttl">${esc(p.title)}</div>` : ''}
          </div>
          ${photo}
          <div class="meta">
            <div><span class="k">${esc(T.date)}</span><span class="mono">${esc(C.fmtDate(dateIso, lang))}</span></div>
            <div><span class="k">${esc(T.valid)}</span><span class="mono">${esc(C.fmtDate(validIso, lang))}</span></div>
            <div><span class="k">${esc(T.by)}</span><span>${esc(co.signName || co.name || '')}</span></div>
            <div><span class="k">${esc(T.contact)}</span><span class="mono">${esc(wa || co.email || co.site || '')}</span></div>
          </div>
        </div>`;
      },
      letter() {
        const text = p.intro || '';
        if (!text.trim()) return '';
        return `${head(t('letter', T.letter))}<div class="letter">
          <div class="hello">${esc(T.hello)}${contactName ? ', ' + esc(contactName.split(' ')[0]) : ''}.</div>
          <div class="lead">${rich(text)}</div>
          <div class="sign"><b>${esc(co.signName || '')}</b><span class="k">${esc([co.signRole, co.name].filter(Boolean).join(' · '))}</span></div>
        </div>`;
      },
      about() {
        const about = (lang === 'es' && co.aboutEs) || (lang === 'en' && co.aboutEn) || co.about || '';
        const stats = (co.stats || []).filter((s) => s.value || s.label).slice(0, 5);
        const diffs = (co.diffs || []).filter((d) => d.title || d.text);
        const links = (co.portfolio || []).filter((x) => x.url);
        const qrUrl = links[0] ? links[0].url : co.site;
        if (!about && !stats.length && !diffs.length) return '';
        return `${head(t('about', T.about + ' ' + (co.name || 'Viva Films')))}
          ${co.tagline ? `<div class="lead" style="font-size:15pt;letter-spacing:-.02em;margin-bottom:12px;font-weight:500">${esc(co.tagline)}</div>` : ''}
          ${about ? `<div class="body">${rich(about)}</div>` : ''}
          ${stats.length ? `<div class="stats" style="--n:${stats.length}">${stats.map((s) => `<div><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}</div>` : ''}
          ${diffs.length ? `<div class="diffs">${diffs.map((d, i) => `<div class="d"><span class="n">${String(i + 1).padStart(2, '0')}</span><div><b>${esc(d.title)}</b>${d.text ? `<span>${esc(d.text)}</span>` : ''}</div></div>`).join('')}</div>` : ''}
          ${links.length ? `<div class="links">${links.slice(0, 3).map((l) => `<div class="l"><span class="k">${esc(l.label || T.portfolio)}</span><span class="mono">${esc(l.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span></div>`).join('')}
            ${qrUrl && look.qr !== false ? `<div class="qrbox"><span class="k" style="text-align:right">${esc(T.portfolio)}</span>${qrSvg(qrUrl, theme.ink, 58)}</div>` : ''}</div>` : ''}`;
      },
      scope() {
        const rows = [];
        if (p.objective) rows.push([T.objective, `<div class="lead">${rich(p.objective)}</div>`]);
        if (p.scope) rows.push([T.scopeT, `<div class="body">${rich(p.scope)}</div>`]);
        const dl = lines(p.deliverables);
        if (dl.length) rows.push([T.deliverables, `<ul class="bul" style="margin:0">${dl.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`]);
        const ni = lines(p.notIncluded);
        if (ni.length) rows.push([T.notIncluded, `<div class="body">${ni.map(esc).join(' · ')}</div>`]);
        if (!rows.length) return '';
        return `${head(t('scope', T.scope), p.title || '')}<div class="blocks">${rows.map((r) => `<div class="k">${esc(r[0])}</div><div>${r[1]}</div>`).join('')}</div>`;
      },
      offer() {
        if (p.kind === 'packages') return pkgs();
        return project();
      },
      extras() {
        const ex = (p.extras || []).filter((x) => x.name);
        if (!ex.length) return '';
        return `${head(t('extras', T.extras), T.extrasSub)}<table><thead><tr><th>${esc(T.item)}</th><th>${esc(T.total)}</th></tr></thead><tbody>
          ${ex.map((x) => `<tr><td><b style="font-weight:600">${esc(x.name)}</b>${x.desc ? `<div class="d">${esc(x.desc)}</div>` : ''}</td><td class="n">${C.n0(x.price) ? M(C.n0(x.price)) + `<span style="color:var(--ink3)">${esc(per(x.period))}</span>` + (others.length ? `<div class="d">${esc(altsLine(C.n0(x.price)))}</div>` : '') : esc(T.included)}</td></tr>`).join('')}
        </tbody></table>`;
      },
      timeline() {
        const tl = (p.timeline || []).filter((x) => x.stage);
        if (!tl.length) return '';
        return `${head(t('timeline', T.timeline))}<div class="tl">${tl.map((x, i) => `<div class="s"><span class="n">${String(i + 1).padStart(2, '0')}</span><div><b style="font-weight:600">${esc(x.stage)}</b>${x.desc ? `<div class="d">${esc(x.desc)}</div>` : ''}</div><span class="w">${esc(x.when || '')}</span></div>`).join('')}</div>`;
      },
      works() {
        const ids = p.workIds;
        let list = (co.works || []).filter((x) => (Array.isArray(ids) ? ids.includes(x.id) : x.def)).filter((x) => x.title || x.image);
        if (Array.isArray(ids)) list = list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
        if (!list.length) return '';
        const three = list.length === 3 || list.length > 4;
        return `${head(t('works', T.works))}<div class="works ${three ? 'three' : ''}">${list.map((x) => `<div class="w">
          <div class="ph">${x.image ? `<img src="${img(x.image)}">` : ''}</div>
          <div class="cap"><div><b>${esc(x.title)}</b>${x.client ? `<span class="k">${esc(x.client)}</span>` : ''}${x.desc ? `<div class="d">${esc(x.desc)}</div>` : ''}</div>
            ${x.url && look.qr !== false ? `<div class="qrw">${qrSvg(x.url, theme.ink, three ? 40 : 48)}<span class="k">${esc(T.watch)}</span></div>` : ''}</div>
        </div>`).join('')}</div>`;
      },
      testimonials() {
        const ids = p.testimonialIds;
        const list = (data.testimonials || []).filter((x) => (ids ? ids.includes(x.id) : x.def)).filter((x) => x.text);
        const order = ids ? list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : list;
        if (!order.length) return '';
        return `${head(t('testimonials', T.testimonials))}<div class="tst">${order.map((x) => `<div class="t">
          <span class="qm">“</span><div><div class="tx">${esc(x.text)}</div>
          <div class="who">${x.photo ? `<img src="${img(x.photo)}">` : ''}<div><b>${esc(x.name)}</b><span>${esc([x.role, x.company].filter(Boolean).join(' · '))}</span></div>${+x.rating ? `<span class="stars">${stars(+x.rating, accent)}</span>` : ''}</div>
        </div></div>`).join('')}</div>`;
      },
      clients() {
        const list = (co.served || []).filter((x) => x.name || x.logo);
        if (!list.length) return '';
        return `${head(t('clients', T.clients))}<div class="logos">${list.map((x) => `<div>${x.logo ? `<img src="${img(x.logo)}" alt="${esc(x.name)}">` : esc(x.name)}</div>`).join('')}</div>`;
      },
      payment() {
        const methods = (data.payMethods || []).filter((m) => (p.payMethodIds ? p.payMethodIds.includes(m.id) : m.def));
        const parts = (p.payParts || []).filter((x) => x.label || x.pct);
        if (!methods.length && !parts.length && !p.payNote) return '';
        let partsHtml = '';
        if (parts.length) {
          const base = p.kind === 'project' ? C.projectTotals(p).total : null;
          partsHtml = `<h3 style="margin-top:4px">${esc(T.conditions)}</h3><div class="parts" style="--n:${Math.min(4, parts.length)}">${parts.map((x) => {
            const pct = C.n0(x.pct);
            const v = base != null && pct ? base * pct / 100 : null;
            return `<div>${v != null ? `<b>${M(v)}</b>${others.length ? `<div class="alts">${esc(altsLine(v))}</div>` : ''}` : pct ? `<b>${C.fmtNum(pct, pct % 1 ? 1 : 0)}%</b>` : ''}<div class="lb">${v != null && pct ? `<span class="mono" style="color:var(--ink3)">${C.fmtNum(pct, pct % 1 ? 1 : 0)}% · </span>` : ''}${esc(x.label)}</div></div>`;
          }).join('')}</div>`;
        }
        return `${head(t('payment', T.payment))}
          ${methods.length ? `<h3>${esc(T.methods)}</h3><div class="pm" style="margin-bottom:20px">${methods.map((m) => `<div class="m"><b>${esc(m.name)}</b><span>${esc(m.detail || '')}</span></div>`).join('')}</div>` : ''}
          ${partsHtml}
          ${p.payNote ? `<div class="body" style="margin-top:12px">${rich(p.payNote)}</div>` : ''}
          ${rateNote}`;
      },
      terms() {
        const tl = lines(p.terms);
        if (!tl.length) return '';
        return `${head(t('terms', T.terms))}<div class="terms"><ol>${tl.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ol></div>`;
      },
      accept() {
        const wa = digits(co.whatsapp);
        const waUrl = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(T.waText(num))}` : '';
        const steps = lines(p.nextSteps).length ? lines(p.nextSteps) : T.steps;
        const contacts = [[T.contact, co.whatsapp], ['E-mail', co.email], ['Instagram', co.instagram], ['Site', co.site], [lang === 'pt' ? 'Endereço' : lang === 'es' ? 'Dirección' : 'Address', co.address]].filter((x) => x[1]).slice(0, 4);
        return `${head(t('accept', T.accept))}
          <div class="acc"><ol>${steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol>
            ${waUrl && look.qr !== false ? `<div class="qrbox">${qrSvg(waUrl, theme.ink, 120)}<span class="k">${esc(T.scanQr)}</span></div>` : ''}</div>
          ${look.signature !== false ? `<div class="signs"><div><span class="k">${esc(T.sign)} — ${esc(T.signName)}</span></div><div><span class="k">${esc(T.signDate)}</span></div></div>` : ''}
          ${contacts.length ? `<div class="contact" style="--n:${contacts.length}">${contacts.map((c) => `<div><span class="k">${esc(c[0])}</span><span>${esc(c[1])}</span></div>`).join('')}</div>` : ''}
          <div class="end"><span class="bye">${esc(lang === 'es' ? '¡Gracias!' : lang === 'en' ? 'Thank you!' : 'Obrigado!')}</span>${brandMark(false, themeId === 'night')}</div>`;
      },
    };

    function pkgs() {
      const list = (p.packages || []).filter((x) => x.name || (x.items || []).length);
      if (!list.length) return '';
      const stack = list.length > 3 || look.pkLayout === 'stack';
      const showVals = p.showItemPrices;
      const anyOld = list.some((x) => C.n0(x.oldPrice) > C.packagePrice(x));
      const col = (pk) => {
        const c = C.packageContract(pk);
        const periodObj = C.PERIODS[pk.period] || C.PERIODS.once;
        const old = C.n0(pk.oldPrice);
        const pi = C.planInfo(pk);
        const tparts = [];
        if (pi.months) tparts.push(`${T.duration}: ${pi.months} ${pi.months === 1 ? T.mo1 : T.moN}`);
        if (pi.open) tparts.push(T.noTerm);
        if (pi.pay === 'split' && pi.price) tparts.push(`${T.inInst.replace('{n}', pi.inst)} ${M(pi.perPay)}`);
        if (pi.pay === 'custom' && pi.price) tparts.push(`${T.inParts.replace('{n}', pi.inst)}${pi.inst <= 4 ? ': ' + pi.parts.map((x) => M(x.value)).join(' + ') : ''}`);
        if (pi.pay === 'once' && pi.months) tparts.push(T.upfront);
        if (pi.recurring && pi.term && pi.total !== pi.price) tparts.push(`${T.contractTotal.toLowerCase()} ${M(c.total)}`);
        if (pi.renew) tparts.push(pi.renew === 'auto' ? T.renewAuto : T.renewEnd);
        const termTxt = tparts.join(' · ');
        const head = `<div>
            <div class="tag">${pk.featured ? `<span class="k">${esc(pk.badge || T.recommended)}</span>` : ''}</div>
            <h3>${esc(pk.name)}</h3><div class="sub">${esc(pk.tagline || '')}</div>
            ${old > c.price ? `<div class="old">${esc(T.from)} ${M(old)}</div>` : anyOld ? '<div class="old" style="visibility:hidden">.</div>' : ''}
            <div class="price" style="${anyOld ? 'margin-top:2px' : ''}"><b>${c.price ? M(c.price) : '—'}</b><span class="per">${esc(c.recurring ? per(pk.period) : '')}</span></div>
            ${!c.recurring && pi.pay === 'once' && !pi.months ? `<div class="alts">${esc(T.once)}</div>` : ''}
            ${others.length && c.price ? `<div class="alts">${alts(c.price).map(esc).join('<br>')}</div>` : ''}
            ${termTxt ? `<div class="term">${esc(termTxt)}</div>` : ''}
          </div>`;
        const items = (pk.items || []).filter((it) => it.text);
        const list = `<div>${items.length ? `<ul>${items.map((it) => {
          const q = it.qty === '' || it.qty == null ? '' : C.n0(it.qty);
          const f = it.freq && it.freq !== 'none' ? C.FREQS[it.freq][lang] : '';
          const v = showVals && C.n0(it.value) ? ` <span class="v">· ${M(C.n0(it.value) * (q === '' ? 1 : q))}</span>` : '';
          return `<li><span class="q">${q !== '' ? esc(C.fmtNum(q, q % 1 ? 1 : 0)) + '×' : '—'}</span><span>${esc(it.text)}${v}${f ? `<span class="f">${esc(f)}</span>` : ''}</span></li>`;
        }).join('')}</ul>` : ''}${pk.note ? `<div class="note">${esc(pk.note)}</div>` : ''}</div>`;
        return `<div class="pk ${pk.featured ? 'feat' : ''}">${head}${list}</div>`;
      };
      return `${head(t('offer', T.offerPk), list.length > 1 ? `${list.length} ${lang === 'en' ? 'options' : 'opções'}` : '')}
        ${p.offerIntro ? `<div class="body" style="margin-bottom:16px">${rich(p.offerIntro)}</div>` : ''}
        <div class="pks ${stack ? 'stack' : ''}" style="--n:${list.length}">${list.map(col).join('')}</div>${rateNote}`;
    }

    function project() {
      const tt = C.projectTotals(p);
      const detailed = p.showItemPrices !== false;
      const rows = tt.groups.filter((g) => g.items.some((x) => x.it.name)).map((g) => {
        const gh = g.g.title ? `<tr class="g"><td colspan="${detailed ? 3 : 1}">${esc(g.g.title)}</td><td class="n">${detailed || !g.total ? '' : M(g.total)}</td></tr>` : '';
        const its = g.items.filter((x) => x.it.name).map((x) => {
          const q = x.it.qty === '' || x.it.qty == null ? 1 : C.n0(x.it.qty);
          const unit = x.it.unit ? ` ${esc(x.it.unit)}` : '';
          return `<tr><td>${esc(x.it.name)}${x.it.desc ? `<div class="d">${esc(x.it.desc)}</div>` : ''}</td>${detailed ? `<td class="n">${esc(C.fmtNum(q, q % 1 ? 1 : 0))}${unit}</td><td class="n">${M(C.n0(x.it.price))}</td><td class="n">${M(x.total)}</td>` : `<td class="n" style="color:var(--ink3)">${esc(C.fmtNum(q, q % 1 ? 1 : 0))}${unit}</td>`}</tr>`;
        }).join('');
        return gh + its;
      }).join('');
      const hasRows = !!rows;
      const totalsHtml = `<div class="tot">
          ${tt.discount || tt.fees ? `<div class="r"><span>${esc(T.subtotal)}</span><span>${M(tt.subtotal)}</span></div>` : ''}
          ${tt.discount ? `<div class="r"><span>${esc(T.discount)}${p.discount && p.discount.type === 'pct' ? ` (${C.fmtNum(C.n0(p.discount.value), C.n0(p.discount.value) % 1 ? 1 : 0)}%)` : ''}${p.discount && p.discount.label ? ' · ' + esc(p.discount.label) : ''}</span><span>−${M(tt.discount)}</span></div>` : ''}
          ${(p.fees || []).filter((f) => C.n0(f.value)).map((f) => `<div class="r"><span>${esc(f.name || T.fees)}</span><span>${M(C.n0(f.value))}</span></div>`).join('')}
          <div class="r grand"><span>${esc(T.grand)}</span><span>${M(tt.total)}</span></div>
          ${others.length ? `<div class="alts">${alts(tt.total).map((a) => esc(T.approx) + ' ' + esc(a)).join('<br>')}</div>` : ''}
        </div>`;
      return `${head(t('offer', T.offerPr), p.title || '')}
        ${p.offerIntro ? `<div class="body" style="margin-bottom:16px">${rich(p.offerIntro)}</div>` : ''}
        ${hasRows ? `<table><thead><tr><th>${esc(T.item)}</th>${detailed ? `<th>${esc(T.qty)}</th><th>${esc(T.unit)}</th><th>${esc(T.total)}</th>` : `<th>${esc(T.qty)}</th>`}</tr></thead><tbody>${rows}</tbody></table>` : ''}
        ${totalsHtml}${rateNote}`;
    }

    // Monta as seções, agrupando em "folhas" para a prévia
    const sheets = [];
    let cur2 = null;
    sections.forEach((s) => {
      const fn = R[s.id];
      if (!fn) return;
      const before = n;
      const html = fn();
      if (!html) { n = before; return; }
      if (s.id === 'cover') { sheets.push({ cover: true, html }); cur2 = null; return; }
      const np = s.newPage || !cur2;
      if (np) { cur2 = { parts: [] }; sheets.push(cur2); }
      cur2.parts.push(`<section class="sec ${np && sheets.length > 1 ? 'np' : ''} s-${s.id}">${html}</section>`);
    });
    const body = sheets.map((sh) => (sh.cover ? `<div class="sheet cv">${sh.html}</div>` : `<div class="sheet">${sh.parts.join('')}</div>`)).join('');
    const title = `${T.proposal} ${num} — ${clientName}`;
    return {
      html: `<!doctype html><html lang="${T.html}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css(theme, accent, look.density, coverTheme)}</style></head><body>${body}</body></html>`,
      sheets: sheets.length,
      title,
    };
  }

  const api = { stars, build, tagNames, fillText, fillTags, missingTags, L, SECTION_NAMES, DEFAULT_SECTIONS, THEMES, rich };
  root.ProposalPdf = api;
})(typeof self !== 'undefined' ? self : this);
