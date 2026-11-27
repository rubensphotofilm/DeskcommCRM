/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
/* Precifica Viva — núcleo: estado, dados, câmbio, utilidades de interface */
(function () {
  'use strict';
  const C = window.Calc;
  const PDF = window.ProposalPdf;
  const A = (window.App = {});
  A.C = C; A.PDF = PDF;

  const $ = (A.$ = (s, r) => (r || document).querySelector(s));
  const $$ = (A.$$ = (s, r) => Array.from((r || document).querySelectorAll(s)));
  const h = (A.h = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const uid = (A.uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4));
  A.clone = (o) => JSON.parse(JSON.stringify(o));

  A.SOURCES = {
    lamoneda: { name: 'La Moneda', url: 'https://www.lamoneda.com.py/', defBranch: 'casa_matriz' },
    bonanza: { name: 'Bonanza Cambios', url: 'https://www.bonanzacambios.com.py/?suc=0', defBranch: '0' },
    mundial: { name: 'Mundial Cambios', url: 'https://mundialcambios.com.py/', defBranch: 'KM_4' },
  };
  // situação do orçamento — sempre nesta ordem
  A.STATUS = [
    { id: 'draft', name: 'Rascunho', group: 'Rascunhos', dot: '', desc: 'ainda não foi para o cliente' },
    { id: 'sent', name: 'Enviado', group: 'Enviados, aguardando resposta', dot: 'on', desc: 'o cliente recebeu e não respondeu' },
    { id: 'talk', name: 'Em negociação', group: 'Em negociação', dot: 'warn', desc: 'o cliente respondeu, estão ajustando' },
    { id: 'won', name: 'Aprovado', group: 'Aprovados', dot: 'live', desc: 'o cliente aceitou' },
    { id: 'lost', name: 'Perdido', group: 'Perdidos', dot: 'off', desc: 'não fechou' },
  ];
  // para onde cada situação pode ir, com o texto da ação
  A.STATUS_NEXT = { draft: ['sent', 'lost'], sent: ['talk', 'won', 'lost', 'draft'], talk: ['won', 'lost', 'sent'], won: ['talk', 'lost'], lost: ['talk', 'sent'] };
  A.STATUS_ACT = { draft: 'Voltar para rascunho', sent: 'Marcar como enviado', talk: 'O cliente respondeu: em negociação', won: 'O cliente aprovou', lost: 'Não fechou: perdido' };
  A.statusAge = (p) => { const t = p.statusAt || p.sentAt || p.updatedAt || p.createdAt; if (!t) return ''; const d = Math.floor((Date.now() - t) / 86400000); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} d`; };
  A.statusOf = (id) => A.STATUS.find((s) => s.id === id) || A.STATUS[0];

  // ---------- ícones (traço fino, 24×24) ----------
  const I = (p) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  A.ICON = {
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    trash: I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    copy: I('<rect x="9" y="9" width="11" height="11"/><path d="M5 15V4h11"/>'),
    pdf: I('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
    eye: I('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    refresh: I('<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>'),
    search: I('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'),
    edit: I('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    check: I('<path d="M5 12l5 5 9-10"/>'),
    star: I('<path d="M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16.3 7 19l1.2-5.6L4 9.6 9.6 9z"/>'),
    up: I('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    down: I('<path d="M12 5v14M6 13l6 6 6-6"/>'),
    left: I('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    right: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    image: I('<rect x="3" y="4" width="18" height="16"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8.5" r="1.5"/>'),
    folder: I('<path d="M3 6h7l2 2h9v11H3z"/>'),
    chat: I('<path d="M4 5h16v11H9l-5 4z"/>'),
    more: I('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
    book: I('<path d="M5 4h11l3 3v13H5z"/><path d="M9 9h6M9 13h6"/>'),
    box: I('<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>'),
    list: I('<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>'),
    layers: I('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
    save: I('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
    send: I('<path d="M4 12l16-8-6 16-3-7z"/>'),
    sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    grip: I('<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>'),
    link: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    lock: I('<rect x="5" y="11" width="14" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    shortcut: I('<rect x="4" y="4" width="16" height="16"/><path d="M9 15l6-6M10 9h5v5"/>'),
  };

  // ---------- API (Electron ou navegador para testes) ----------
  const webImgs = {};
  A.api = window.api || {
    isElectron: false,
    load: async () => { try { return JSON.parse(localStorage.getItem('precifica-viva') || 'null'); } catch (e) { return null; } },
    save: async (d) => { try { localStorage.setItem('precifica-viva', JSON.stringify(d)); } catch (e) {} return true; },
    fetchRates: (s) => new Promise((res) => setTimeout(() => res(A.clone({
      lamoneda: { source: 'lamoneda', branch: 'casa_matriz', branchName: 'Casa Matriz', updated: 'demo', branches: [{ id: 'casa_matriz', name: 'Casa Matriz' }], pyg: { USD: { buy: 6030, sell: 6200 }, BRL: { buy: 1060, sell: 1110 } }, cross: {} },
      bonanza: { source: 'bonanza', branch: '0', branchName: 'Casa Matriz', updated: new Date().toISOString(), branches: [{ id: '0', name: 'Casa Matriz' }], pyg: { USD: { buy: 6000, sell: 6180 }, BRL: { buy: 1050, sell: 1120 } }, cross: {}, history: [] },
      mundial: { source: 'mundial', branch: 'KM_4', branchName: 'KM 4', updated: 'demo', branches: [{ id: 'KM_4', name: 'KM 4' }], pyg: { USD: { buy: 6060, sell: 6200 }, BRL: { buy: 1065, sell: 1115 } }, cross: {} },
    }[s])), 300)),
    win: () => {},
    pdf: async (html) => { const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); setTimeout(() => w.print(), 400); } return null; },
    pdfPages: async () => 0,
    openPath: async () => false,
    translate: async (texts, from, to) => texts.map((t) => ({ ok: true, text: '[' + to + '] ' + t })),
    showFile: async () => {},
    saveFile: async (content, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content])); a.download = name; a.click(); return name; },
    openFile: async () => null,
    openDataFolder: async () => {},
    createShortcut: async () => false,
    openExternal: (u) => window.open(u, '_blank'),
    version: async () => 'web',
    addImages: () => new Promise((res) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = async () => res(await Promise.all([...inp.files].map((f) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => { const id = uid(); webImgs[id] = fr.result; r({ id, name: f.name, thumb: fr.result }); }; fr.readAsDataURL(f); }))));
      inp.click();
    }),
    importImages: async () => [],
    imageData: async (id) => webImgs[id] || null,
    imageFromData: async (d, name) => { const id = uid(); webImgs[id] = d; return { id, name, thumb: d }; },
    pathForFile: () => null,
  };
  const api = A.api;

  // ---------- textos padrão ----------
  A.TEXTS = {
    pt: {
      intro: 'Obrigado pela oportunidade de apresentar esta proposta.\n\nPreparamos tudo a partir do que você nos contou sobre o projeto: o que precisa ser comunicado, para quem e onde esse conteúdo vai viver. Se algo não fizer sentido ou quiser ajustar o formato, é só chamar — montamos junto o caminho ideal.',
      terms: 'Cada vídeo inclui até 2 rodadas de ajustes; alterações além disso são orçadas à parte.\nMudanças de roteiro depois da aprovação podem alterar prazo e valor.\nDeslocamentos fora de Ciudad del Este são cobrados à parte, salvo quando indicados nesta proposta.\nO material bruto (arquivos de câmera) não está incluso, salvo combinado.\nO cliente pode usar os conteúdos entregues em seus canais por tempo indeterminado; a Viva Films pode exibi-los no portfólio.\nCancelamento com menos de 48 h da captação: a diária é cobrada.\nPlanos mensais renovam ao fim do contrato mínimo; para cancelar, avise com 30 dias.',
      payNote: '',
      nextSteps: '',
      objective: '', notIncluded: 'Mídia paga (impulsionamento)\nLocação de espaços\nCachê de atores ou modelos',
    },
    es: {
      intro: 'Gracias por la oportunidad de presentar esta propuesta.\n\nPreparamos todo a partir de lo que nos contaste sobre el proyecto: qué hay que comunicar, para quién y dónde va a vivir este contenido. Si algo no encaja o querés ajustar el formato, avisanos — armamos juntos el camino ideal.',
      terms: 'Cada video incluye hasta 2 rondas de ajustes; cambios adicionales se presupuestan aparte.\nCambios de guion después de la aprobación pueden modificar plazo y valor.\nLos traslados fuera de Ciudad del Este se cobran aparte, salvo que estén indicados en esta propuesta.\nEl material bruto (archivos de cámara) no está incluido, salvo acuerdo.\nEl cliente puede usar los contenidos entregados en sus canales por tiempo indeterminado; Viva Films puede mostrarlos en su portafolio.\nCancelación con menos de 48 h de la grabación: se cobra la jornada.\nLos planes mensuales se renuevan al final del contrato mínimo; para cancelar, avisar con 30 días.',
      payNote: '',
      nextSteps: '',
      objective: '', notIncluded: 'Pauta paga (publicidad)\nAlquiler de espacios\nCachet de actores o modelos',
    },
  };
  A.TEXTS.en = A.TEXTS.pt;

  // ---------- dados iniciais ----------
  const pkItem = (qty, text, freq, value) => ({ id: uid(), qty, text, freq: freq || 'month', value: value == null ? '' : value });
  A.pkItem = pkItem;
  A.newPackage = (name) => ({ id: uid(), name: name || '', tagline: '', price: '', priceMode: 'manual', period: 'month', term: 6, oldPrice: '', featured: false, badge: '', note: '', items: [] });
  function defaults() {
    const pm = [
      { id: uid(), name: 'Pix', detail: 'Chave: (coloque a sua chave)', def: true },
      { id: uid(), name: 'Transferência bancária', detail: 'Brasil (R$) ou Paraguai (₲) — dados enviados na aprovação', def: true },
      { id: uid(), name: 'Dinheiro', detail: 'Em guaraníes, reais ou dólares', def: true },
      { id: uid(), name: 'Cartão de crédito', detail: 'Por link de pagamento (pode ter taxa)', def: false },
    ];
    const pk1 = Object.assign(A.newPackage('Essencial'), { tagline: 'Presença constante nas redes', items: [pkItem(4, 'Vídeos curtos editados (Reels / TikTok)', 'month'), pkItem(1, 'Diária de captação', 'month'), pkItem(1, 'Roteiros e planejamento do mês', 'month')] });
    const pk2 = Object.assign(A.newPackage('Profissional'), { tagline: 'Conteúdo que vende todo mês', featured: true, items: [pkItem(8, 'Vídeos curtos editados (Reels / TikTok)', 'month'), pkItem(15, 'Fotos tratadas', 'month'), pkItem(2, 'Diárias de captação', 'month'), pkItem(1, 'Roteiros e planejamento do mês', 'month'), pkItem(1, 'Vídeo institucional', 'semester')] });
    const pk3 = Object.assign(A.newPackage('Completo'), { tagline: 'A marca inteira em vídeo', items: [pkItem(12, 'Vídeos curtos editados (Reels / TikTok)', 'month'), pkItem(30, 'Fotos tratadas', 'month'), pkItem(4, 'Diárias de captação', 'month'), pkItem(1, 'Tomadas com drone', 'month'), pkItem(1, 'Vídeo institucional', 'semester'), pkItem(1, 'Relatório de desempenho', 'month')] });
    const items = [
      ['Diária de captação (equipe completa)', 'Câmera de cinema, luz e áudio', 'diária', 'Captação'],
      ['Meia diária de captação', 'Até 4 horas', 'meia diária', 'Captação'],
      ['Tomadas com drone', '', 'diária', 'Captação'],
      ['Roteiro e planejamento', '', 'roteiro', 'Pré-produção'],
      ['Edição de vídeo curto (até 60 s)', 'Cortes, trilha, legenda e cor', 'vídeo', 'Pós-produção'],
      ['Edição de vídeo institucional (até 3 min)', '', 'vídeo', 'Pós-produção'],
      ['Fotos tratadas', '', 'foto', 'Pós-produção'],
      ['Motion / vinheta da marca', '', 'peça', 'Pós-produção'],
      ['Legendas em outro idioma', '', 'vídeo', 'Pós-produção'],
      ['Deslocamento', 'Fora de Ciudad del Este', 'km', 'Logística'],
    ].map(([name, desc, unit, cat]) => ({ id: uid(), name, desc, unit, price: '', cat }));
    return {
      v: 2,
      seq: { year: new Date().getFullYear(), n: 0 },
      settings: {
        theme: 'system',
        rateSource: 'lamoneda',
        rateBranch: { lamoneda: 'casa_matriz', bonanza: '0', mundial: 'KM_4' },
        rateMode: 'protect',
        spreadPct: 0,
        useManual: false,
        manual: { BRL: 1100, USD: 6100 },
        rounding: { PYG: { step: 10000, dir: 'up' }, USD: { step: 5, dir: 'up' }, BRL: { step: 0, dir: 'up' } },
        autoRefreshMin: 30,
        numPrefix: 'VF',
        validDays: 15,
        lang: 'pt',
        baseCur: 'BRL',
        currencies: { main: 'BRL', show: ['BRL', 'PYG', 'USD'] },
        pdfTheme: 'paper', pdfAccent: '#c2311e',
        sections: A.clone(PDF.DEFAULT_SECTIONS),
        fileName: 'Proposta {N} - {CLIENTE}',
        pdfFolder: '',
        taxPct: 0,
        previewOpen: true,
        welcomed: false,
      },
      company: {
        name: 'Viva Films',
        tagline: 'Vídeo e foto estratégicos para empresas.',
        about: 'A Viva Films é uma produtora audiovisual de Ciudad del Este. Criamos vídeos e fotos para empresas — do roteiro à entrega — com equipamento de cinema e uma linguagem pensada para onde o conteúdo vai rodar: redes sociais, campanhas e institucionais.\n\nAlém de empresas, atendemos outros nichos que precisam de imagem com estratégia por trás.',
        aboutEs: 'Viva Films es una productora audiovisual de Ciudad del Este. Creamos videos y fotos para empresas — del guion a la entrega — con equipo de cine y un lenguaje pensado para donde el contenido va a circular: redes sociales, campañas e institucionales.\n\nAdemás de empresas, atendemos otros nichos que necesitan imagen con estrategia.',
        aboutEn: '',
        logo: '', logoDark: '',
        signName: 'Rubens', signRole: 'Viva Films',
        stats: [{ value: '', label: 'projetos entregues' }, { value: '', label: 'anos de mercado' }, { value: '', label: 'clientes atendidos' }],
        diffs: [
          { title: 'Equipamento de cinema', text: 'Imagem e som com qualidade de produção profissional.' },
          { title: 'Estratégia antes da câmera', text: 'Roteiro e planejamento pensados para o seu objetivo.' },
          { title: 'Atendimento em português e espanhol', text: 'Dos dois lados da fronteira.' },
          { title: 'Um time do começo ao fim', text: 'Captação, edição e entrega com a mesma equipe.' },
        ],
        served: [], works: [],
        portfolio: [{ label: 'Portfólio', url: '' }, { label: 'Instagram', url: '' }],
        whatsapp: '', email: '', instagram: '', site: '', address: 'Ciudad del Este, Paraguai', doc: '',
      },
      texts: A.clone({ pt: A.TEXTS.pt, es: A.TEXTS.es }),
      defaultPayParts: [{ id: uid(), label: 'na aprovação da proposta', pct: 50 }, { id: uid(), label: 'na entrega final', pct: 50 }],
      payMethods: pm,
      testimonials: [{ id: uid(), name: 'Nome do cliente', role: 'Cargo', company: 'Empresa', text: 'Cole aqui o depoimento real de um cliente. Este é só um exemplo e não aparece no PDF enquanto "Incluir por padrão" estiver desligado.', rating: 5, photo: '', def: false, example: true }],
      catalog: { items, packages: [pk1, pk2, pk3] },
      clients: [],
      proposals: [],
      rateCache: {},
      rateLog: [],
    };
  }
  A.defaults = defaults;

  function normalize(d) {
    const def = defaults();
    d = Object.assign({}, def, d || {});
    d.settings = Object.assign({}, def.settings, d.settings || {});
    d.settings.rateBranch = Object.assign({}, def.settings.rateBranch, d.settings.rateBranch || {});
    d.settings.rounding = Object.assign({}, def.settings.rounding, d.settings.rounding || {});
    d.settings.manual = Object.assign({}, def.settings.manual, d.settings.manual || {});
    d.settings.currencies = Object.assign({}, def.settings.currencies, d.settings.currencies || {});
    if (!Array.isArray(d.settings.sections) || !d.settings.sections.length) d.settings.sections = A.clone(PDF.DEFAULT_SECTIONS);
    d.company = Object.assign({}, def.company, d.company || {});
    d.texts = Object.assign({}, def.texts, d.texts || {});
    d.catalog = Object.assign({ items: [], packages: [] }, d.catalog || {});
    (d.catalog.packages || []).forEach((pk) => C.syncPlan(pk));
    ['clients', 'proposals', 'testimonials', 'payMethods', 'rateLog'].forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
    if (!d.rateCache || typeof d.rateCache !== 'object') d.rateCache = {};
    if (!d.seq) d.seq = { year: new Date().getFullYear(), n: d.proposals.length };
    d.proposals.forEach(normProposal);
    // v2: depoimentos e formas de pagamento passam a seguir o padrão (null = segue o que está marcado como padrão)
    if ((d.v || 1) < 2) {
      const defT = new Set(d.testimonials.filter((t) => t.def).map((t) => t.id));
      const defP = new Set(d.payMethods.filter((m) => m.def).map((m) => m.id));
      const allT = new Set(d.testimonials.map((t) => t.id));
      const allP = new Set(d.payMethods.map((m) => m.id));
      d.proposals.forEach((p) => {
        if (Array.isArray(p.testimonialIds) && p.testimonialIds.filter((id) => allT.has(id)).every((id) => defT.has(id))) p.testimonialIds = null;
        if (Array.isArray(p.payMethodIds) && p.payMethodIds.filter((id) => allP.has(id)).every((id) => defP.has(id))) p.payMethodIds = null;
      });
      d.v = 2;
    }
    // v3: modelos prontos no Catálogo; propostas com PDF salvo viram a versão 1 (travada)
    if ((d.v || 1) < 3) {
      A.readyTemplates(d).forEach((t) => { if (!d.proposals.some((p) => p.readyId === t.readyId)) d.proposals.push(t); });
      d.proposals.forEach((p) => {
        if (!p.isTemplate && p.pdfAt && !(p.versions && p.versions.length)) { p.ver = 1; p.versions = [{ n: 1, at: p.pdfAt, pdfPath: p.pdfPath || '', snap: A.snapOf(p, d) }]; p.locked = true; }
      });
      d.v = 3;
    }
    if (!Array.isArray(d.company.works)) d.company.works = [];
    if (A.contracts) A.contracts.normalize(d);
    return d;
  }
  function normProposal(p) {
    const s = A.S.data ? A.S.data.settings : defaults().settings;
    p.sections = mergeSections(p.sections || s.sections);
    ['packages', 'groups', 'extras', 'timeline', 'payParts', 'costs', 'fees'].forEach((k) => { if (!Array.isArray(p[k])) p[k] = []; });
    if (!p.currencies) p.currencies = A.clone(s.currencies);
    if (!C.CUR[p.base]) p.base = 'BRL';
    if (!p.look) p.look = {};
    if (!p.discount) p.discount = { type: 'pct', value: '' };
    p.packages.forEach((pk) => C.syncPlan(pk));
    if (!p.titles) p.titles = {};
    if (!Array.isArray(p.versions)) p.versions = [];
    if (!p.ver) p.ver = p.versions.length ? p.versions[p.versions.length - 1].n : 1;
    if (!Array.isArray(p.statusLog)) {
      p.statusLog = [];
      if (!p.isTemplate) {
        if (p.createdAt) p.statusLog.push({ s: 'draft', at: p.createdAt, ver: 1 });
        if (p.sentAt) p.statusLog.push({ s: 'sent', at: p.sentAt, ver: 1 });
        if (p.status && p.status !== 'draft' && p.status !== 'sent') p.statusLog.push({ s: p.status, at: p.statusAt || p.updatedAt || Date.now(), ver: p.ver });
      }
    }
    return p;
  }
  A.normProposal = normProposal;

  // ---------- versões ----------
  // Cópia fixa do que foi enviado (sem o histórico), com depoimentos/formas/trabalhos resolvidos.
  A.snapOf = function (p, d) {
    d = d || S.data;
    const c = JSON.parse(JSON.stringify(p));
    delete c.versions; delete c.locked;
    if (!Array.isArray(c.testimonialIds)) c.testimonialIds = d.testimonials.filter((t) => t.def).map((t) => t.id);
    if (!Array.isArray(c.payMethodIds)) c.payMethodIds = d.payMethods.filter((m) => m.def).map((m) => m.id);
    if (!Array.isArray(c.workIds)) c.workIds = ((d.company && d.company.works) || []).filter((w) => w.def).map((w) => w.id);
    return c;
  };

  // ---------- proposta em branco ----------
  A.blankProposal = function (kind, d, extra) {
    const s = d.settings;
    const lang = s.lang || 'pt';
    const tx = d.texts[lang] || d.texts.pt;
    return Object.assign({
      id: uid(), number: '', createdAt: Date.now(), updatedAt: Date.now(), status: 'draft',
      kind: kind || 'packages', title: '', clientId: '', clientName: '', contactName: '',
      date: C.isoDay(new Date()), validDays: s.validDays || 15, lang,
      intro: tx.intro, objective: tx.objective || '', scope: '', deliverables: '', notIncluded: tx.notIncluded || '', offerIntro: '',
      packages: [], groups: [], extras: [], timeline: [], fees: [], costs: [],
      payMethodIds: null, base: s.baseCur || 'BRL', workIds: null,
      payParts: [], payNote: tx.payNote || '', terms: tx.terms, nextSteps: tx.nextSteps || '',
      testimonialIds: null,
      sections: A.clone(s.sections), currencies: Object.assign(A.clone(s.currencies), { main: s.baseCur || 'BRL' }), look: {},
      showItemPrices: kind === 'project', discount: { type: 'pct', value: '' }, notes: '', followUp: '', rateSnap: null, isTemplate: false, titles: {},
      versions: [], ver: 1, locked: false,
    }, extra || {});
  };

  // ---------- modelos prontos ----------
  A.readyTemplates = function (d) {
    const it = (name, qty, desc, unit) => ({ id: uid(), name, desc: desc || '', qty: qty == null ? 1 : qty, unit: unit || '', price: '' });
    const grp = (title, items) => ({ id: uid(), title, items });
    const tl = (rows) => rows.map(([stage, when, desc]) => ({ id: uid(), stage, when, desc: desc || '' }));
    const ex = (name, desc) => ({ id: uid(), name, desc: desc || '', price: '', period: 'once' });
    const mk = (readyId, name, kind, extra) => A.blankProposal(kind, d, Object.assign({ readyId, isTemplate: true, templateName: name, number: 'MODELO' }, extra));
    const pk = (d.catalog.packages || []).slice(0, 3).map((x) => { const c = A.clone(x); c.id = uid(); (c.items || []).forEach((i) => { i.id = uid(); }); return c; });
    if (pk[1] && !pk.some((x) => x.featured)) pk[1].featured = true;
    return [
      mk('rt-mensal', 'Gestão de conteúdo mensal', 'packages', {
        title: 'Conteúdo audiovisual mensal para a [empresa]',
        objective: 'Manter a [empresa] presente nas redes todos os meses, com vídeos e fotos que mostram o negócio e atraem clientes.',
        offerIntro: 'Escolha o plano que combina com o ritmo da [empresa]. Todos incluem planejamento mensal e captação com equipamento de cinema.',
        deliverables: 'Planejamento de pautas do mês\nVídeos verticais editados, com legenda e trilha\nFotos tratadas para feed e stories',
        packages: pk,
        timeline: tl([['Reunião de briefing', 'Semana 1'], ['Planejamento do primeiro mês', 'Semana 1'], ['Primeira captação', 'Semana 2'], ['Entrega do primeiro lote', 'Semana 3']]),
        payParts: [{ id: uid(), label: 'Primeira mensalidade na assinatura do contrato', pct: '' }, { id: uid(), label: 'Demais mensalidades até o dia 10 de cada mês', pct: '' }],
      }),
      mk('rt-institucional', 'Vídeo institucional', 'project', {
        title: 'Vídeo institucional da [empresa]',
        objective: 'Apresentar a [empresa] com um vídeo que mostre quem são, o que fazem e por que escolher vocês.',
        scope: 'Roteiro feito junto com a equipe da [empresa], um dia de gravação com equipamento de cinema e edição completa, com cor, trilha licenciada e mixagem.',
        deliverables: 'Vídeo institucional de até 3 minutos (horizontal)\n3 cortes curtos para redes (vertical)\nArquivos em alta qualidade para site e apresentações',
        groups: [grp('Pré-produção', [it('Roteiro e planejamento', 1, 'Reunião, pesquisa e roteiro aprovado', 'roteiro')]), grp('Captação', [it('Diária de captação (equipe completa)', 1, 'Câmera de cinema, luz e áudio', 'diária'), it('Tomadas com drone', 1, 'Fachada e entorno', 'diária')]), grp('Pós-produção', [it('Edição de vídeo institucional (até 3 min)', 1, 'Cor, trilha licenciada e mixagem', 'vídeo'), it('Edição de vídeo curto (até 60 s)', 3, 'Cortes verticais para redes', 'vídeo'), it('Motion / vinheta da marca', 1, 'Abertura e encerramento com a logo', 'peça')])],
        extras: [ex('Legendas em outro idioma', 'Versão em espanhol ou inglês'), ex('Fotos tratadas', 'Fotos do dia de gravação')],
        timeline: tl([['Reunião de briefing', 'Semana 1'], ['Roteiro e aprovação', 'Semana 1'], ['Gravação', 'Semana 2'], ['Primeira versão', 'Semana 3'], ['Ajustes e entrega final', 'Semana 4']]),
      }),
      mk('rt-evento', 'Cobertura de evento', 'project', {
        title: 'Cobertura audiovisual do evento da [empresa]',
        objective: 'Registrar o evento da [empresa] em vídeo e foto, com material para usar nas redes logo depois e um resumo completo do dia.',
        deliverables: 'Aftermovie de até 3 minutos\n3 cortes curtos para redes\nFotos tratadas do evento',
        groups: [grp('Captação', [it('Diária de captação (equipe completa)', 1, 'Cobertura do evento', 'diária')]), grp('Pós-produção', [it('Edição de vídeo institucional (até 3 min)', 1, 'Aftermovie do evento', 'vídeo'), it('Edição de vídeo curto (até 60 s)', 3, 'Cortes para redes', 'vídeo'), it('Fotos tratadas', 40, '', 'foto')])],
        extras: [ex('Tomadas com drone', ''), ex('Entrega expressa', 'Prévia de fotos em até 24 h')],
        timeline: tl([['Alinhamento do roteiro do evento', 'Antes do evento'], ['Cobertura', 'Dia do evento'], ['Prévia de fotos', 'Até 48 h depois'], ['Aftermovie e cortes', 'Até 7 dias depois']]),
      }),
      mk('rt-comercial', 'Comercial / campanha', 'project', {
        title: 'Campanha em vídeo para a [empresa]',
        objective: 'Criar uma peça publicitária para a [empresa] pensada para anúncio pago e redes, com versões em vários formatos.',
        deliverables: 'Vídeo principal de 30 s\nVersões de 15 s e vertical (9:16)\nArquivos prontos para anúncio',
        groups: [grp('Pré-produção', [it('Roteiro e planejamento', 1, 'Conceito, roteiro e decupagem', 'roteiro')]), grp('Captação', [it('Diária de captação (equipe completa)', 2, '', 'diária')]), grp('Pós-produção', [it('Edição de vídeo curto (até 60 s)', 3, 'Versões 30 s, 15 s e vertical', 'vídeo'), it('Motion / vinheta da marca', 1, 'Assinatura com a logo', 'peça')])],
        extras: [ex('Legendas em outro idioma', ''), ex('Tomadas com drone', '')],
        timeline: tl([['Briefing e conceito', 'Semana 1'], ['Roteiro e aprovação', 'Semana 1–2'], ['Gravação', 'Semana 2'], ['Edição e versões', 'Semana 3'], ['Ajustes e entrega', 'Semana 4']]),
      }),
      mk('rt-fotos', 'Ensaio fotográfico corporativo', 'project', {
        title: 'Ensaio fotográfico da [empresa]',
        objective: 'Fotos profissionais da equipe, do espaço e dos produtos da [empresa] para site, redes e materiais.',
        deliverables: 'Fotos tratadas em alta resolução\nVersões recortadas para redes',
        groups: [grp('Captação', [it('Meia diária de captação', 1, 'Equipe, espaço e produtos', 'meia diária')]), grp('Pós-produção', [it('Fotos tratadas', 30, 'Cor e retoque', 'foto')])],
        extras: [ex('Edição de vídeo curto (até 60 s)', 'Vídeo de bastidores para redes')],
        timeline: tl([['Alinhamento do que fotografar', 'Antes'], ['Sessão de fotos', 'Dia combinado'], ['Seleção e tratamento', 'Até 5 dias úteis']]),
      }),
    ];
  };
  function mergeSections(list) {
    const out = (list || []).filter((x) => PDF.SECTION_NAMES[x.id]).map((x) => Object.assign({}, x));
    // seção nova entra logo depois da que vem antes dela na ordem padrão
    PDF.DEFAULT_SECTIONS.forEach((d, i) => {
      if (out.find((x) => x.id === d.id)) return;
      const prev = i > 0 ? out.findIndex((x) => x.id === PDF.DEFAULT_SECTIONS[i - 1].id) : -1;
      out.splice(prev + 1, 0, Object.assign({}, d));
    });
    return out;
  }
  A.mergeSections = mergeSections;

  // ---------- estado ----------
  const S = (A.S = {
    data: null,
    view: 'home',
    editId: null,
    step: 0,
    rateStatus: {},
    rateErr: {},
    img: {},
    listFilter: 'open',
    listSearch: '',
    sel: { clients: null, testimonials: null, catalog: null, company: 'identity', catalogTab: 'items' },
  });
  A.cfg = () => S.data.settings;

  // ---------- desfazer / refazer ----------
  const HIST = { undo: [], redo: [], last: null, timer: null, busy: false };
  function snapState() {
    const d = Object.assign({}, S.data);
    delete d.rateCache; delete d.rateLog;
    return JSON.stringify({ d, v: S.view, e: S.editId, st: S.step });
  }
  function checkpoint() {
    if (!S.data || HIST.busy) return;
    clearTimeout(HIST.timer);
    const cur = snapState();
    if (HIST.last == null) { HIST.last = cur; return; }
    if (cur === HIST.last) return;
    const a = JSON.parse(cur).d, b = JSON.parse(HIST.last).d;
    if (JSON.stringify(a) === JSON.stringify(b)) { HIST.last = cur; return; }
    HIST.undo.push(HIST.last);
    if (HIST.undo.length > 120) HIST.undo.shift();
    HIST.redo = [];
    HIST.last = cur;
    renderHistBtns();
  }
  A.checkpoint = checkpoint;
  function histTouch() {
    if (HIST.busy) return;
    clearTimeout(HIST.timer);
    HIST.timer = setTimeout(checkpoint, 700);
  }
  function restoreState(str) {
    const o = JSON.parse(str);
    HIST.busy = true;
    const keep = { rateCache: S.data.rateCache, rateLog: S.data.rateLog };
    S.data = Object.assign({}, o.d, keep);
    if (o.e && S.data.proposals.find((p) => p.id === o.e)) { S.editId = o.e; S.step = o.st || 0; S.view = o.v; }
    else if (S.view === 'edit') S.view = 'list';
    HIST.last = str;
    A.applyTheme();
    A.go(S.view, { keepScroll: true });
    persist();
    setTimeout(() => { HIST.busy = false; HIST.last = snapState(); renderHistBtns(); }, 0);
  }
  A.undo = function () {
    checkpoint();
    if (!HIST.undo.length) return A.toast('Nada para desfazer.');
    HIST.redo.push(HIST.last);
    restoreState(HIST.undo.pop());
    A.toast('Desfeito.', '', { label: 'Refazer', run: A.redo });
  };
  A.redo = function () {
    if (!HIST.redo.length) return A.toast('Nada para refazer.');
    HIST.undo.push(HIST.last);
    restoreState(HIST.redo.pop());
    A.toast('Refeito.');
  };
  function renderHistBtns() {
    const u = $('#btn-undo'), r = $('#btn-redo');
    if (u) u.disabled = !HIST.undo.length && !(HIST.last && S.data && snapState() !== HIST.last);
    if (r) r.disabled = !HIST.redo.length;
  }
  A.renderHistBtns = renderHistBtns;

  let saveT = null;
  const persist = (A.persist = function (now) {
    histTouch();
    setTimeout(renderHistBtns, 0);
    clearTimeout(saveT);
    const run = () => api.save(S.data).then(() => { const el = $('#savestate'); if (el) el.textContent = 'Salvo'; }).catch((e) => A.toast('Não consegui salvar: ' + e.message, 'err'));
    const el = $('#savestate'); if (el) el.textContent = 'Salvando…';
    if (now) return run();
    saveT = setTimeout(run, 350);
  });

  // ---------- caminhos (data-b="packages.0.price") ----------
  A.getPath = function (obj, path) {
    return String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  };
  A.setPath = function (obj, path, val) {
    const ks = String(path).split('.');
    const last = ks.pop();
    const t = ks.reduce((o, k) => { if (o[k] == null) o[k] = /^\d+$/.test(k) ? [] : {}; return o[k]; }, obj);
    t[last] = val;
  };

  // ---------- câmbio ----------
  A.rates = function () {
    const s = A.cfg();
    if (s.useManual) return { BRL: { manual: +s.manual.BRL }, USD: { manual: +s.manual.USD }, _label: 'manual' };
    const order = [s.rateSource].concat(Object.keys(A.SOURCES).filter((k) => k !== s.rateSource));
    for (const k of order) {
      const c = S.data.rateCache[k];
      if (c && c.pyg && c.pyg.BRL && c.pyg.USD) return { BRL: c.pyg.BRL, USD: c.pyg.USD, _src: k, _fallback: k !== s.rateSource, _at: c.fetchedAt };
    }
    return { BRL: { manual: +s.manual.BRL }, USD: { manual: +s.manual.USD }, _label: 'manual', _fallback: true };
  };
  A.modeName = (m) => ({ protect: 'protegido', buy: 'compra', sell: 'venda', mid: 'média' }[m] || m);
  // fx usado nos cálculos: o de hoje, ou o fixado na proposta
  A.fxNow = function (base) {
    const s = A.cfg();
    const r = A.rates();
    const u = C.perUnit(r, s.rateMode);
    const src = r._src ? A.SOURCES[r._src].name : 'câmbio manual';
    return {
      rates: { BRL: r.BRL, USD: r.USD }, mode: s.rateMode, spreadPct: s.spreadPct, rounding: A.clone(s.rounding), base: base || 'BRL',
      label: `R$ 1 = ₲ ${C.fmtNum(u.BRL, 0)} · US$ 1 = ₲ ${C.fmtNum(u.USD, 0)} (${src})`,
      src: r._src || 'manual', at: Date.now(),
    };
  };
  A.fxFor = function (p) {
    if (p && p.rateSnap) {
      const f = A.clone(p.rateSnap);
      f.rounding = A.clone(A.cfg().rounding);
      f.dateLabel = C.fmtDate(new Date(f.at), p.lang);
      f.base = p.base || 'BRL';
      return f;
    }
    return A.fxNow(p && p.base);
  };
  // moeda "em uso" ao desenhar telas de valor (a base da proposta aberta no editor; R$ no resto)
  A.ctxCur = 'BRL';
  A.otherCurs = (base) => ['BRL', 'PYG', 'USD'].filter((c) => c !== (base || 'BRL'));
  // valor de uma proposta convertido para R$ (para somar propostas de moedas diferentes)
  A.toBRL = (v, p) => (!p || !p.base || p.base === 'BRL' ? v : C.conv(v, p.base, 'BRL', A.fxNow(), true));
  // converte um preço digitado de uma moeda para outra e deixa "limpo"
  A.convPrice = (v, from, to) => (v === '' || v == null || from === to ? v : C.conv(C.n0(v), from, to, A.fxNow()));
  A.rateLabel = function () {
    const r = A.rates();
    const u = C.perUnit(r, A.cfg().rateMode);
    const src = r._src ? A.SOURCES[r._src].name : 'manual';
    return `R$ 1 = ₲ ${C.fmtNum(u.BRL, 0)} · ${src}`;
  };
  A.ageMin = (t) => (t ? (Date.now() - t) / 60000 : Infinity);
  A.timeAgo = function (t) {
    if (!t) return 'nunca';
    const m = Math.round(A.ageMin(t));
    if (m < 1) return 'agora';
    if (m < 60) return `há ${m} min`;
    const hh = Math.round(m / 60);
    if (hh < 48) return `há ${hh} h`;
    return `há ${Math.round(hh / 24)} dias`;
  };
  A.refreshRates = async function (only) {
    const s = A.cfg();
    const list = only ? [only] : Object.keys(A.SOURCES);
    list.forEach((k) => { S.rateStatus[k] = 'loading'; S.rateErr[k] = null; });
    A.renderRateChip();
    if (S.view === 'rates') A.views.rates();
    await Promise.all(list.map(async (k) => {
      try {
        const r = await api.fetchRates(k, s.rateBranch[k] || A.SOURCES[k].defBranch);
        r.fetchedAt = Date.now();
        S.data.rateCache[k] = r;
        S.rateStatus[k] = 'ok';
        logRate(k, r);
      } catch (e) {
        S.rateStatus[k] = 'err';
        S.rateErr[k] = (e && e.message) || String(e);
      }
    }));
    api.save(S.data);
    A.renderRateChip();
    if (S.view === 'rates') A.views.rates();
    else if (S.view === 'edit') A.editor.live();
    else if (S.view === 'home') A.views.home();
    const failed = list.filter((k) => S.rateStatus[k] === 'err');
    if (only) {
      if (failed.length) A.toast(`${A.SOURCES[only].name}: ${S.rateErr[only]}`, 'err');
      else A.toast(`${A.SOURCES[only].name} atualizada.`, 'ok');
    } else if (failed.includes(s.rateSource) && !s.useManual) {
      const r = A.rates();
      A.toast(`Não consegui ler a ${A.SOURCES[s.rateSource].name}. Usando ${r._src ? A.SOURCES[r._src].name : 'o câmbio manual'}.`, 'err');
    }
  };
  function logRate(k, r) {
    const log = S.data.rateLog;
    const e = { t: Date.now(), s: k, BRL: r.pyg.BRL ? [r.pyg.BRL.buy, r.pyg.BRL.sell] : null, USD: r.pyg.USD ? [r.pyg.USD.buy, r.pyg.USD.sell] : null };
    const last = [...log].reverse().find((x) => x.s === k);
    if (last && JSON.stringify(last.BRL) === JSON.stringify(e.BRL) && JSON.stringify(last.USD) === JSON.stringify(e.USD) && e.t - last.t < 6 * 3600000) return;
    log.push(e);
    if (log.length > 1500) log.splice(0, log.length - 1500);
  }
  let autoT = null;
  A.scheduleAuto = function () {
    clearInterval(autoT);
    const m = +A.cfg().autoRefreshMin;
    if (m > 0) autoT = setInterval(() => A.refreshRates(), m * 60000);
  };
  A.renderRateChip = function () {
    const el = $('#ratechip');
    if (!el) return;
    const s = A.cfg();
    const r = A.rates();
    const loading = Object.values(S.rateStatus).includes('loading');
    const c = r._src ? S.data.rateCache[r._src] : null;
    let dot = 'on', tip = '';
    if (loading) { dot = 'spin'; tip = 'Atualizando'; }
    else if (s.useManual) { dot = 'on'; tip = 'Câmbio manual'; }
    else if (r._fallback || !c) { dot = 'alert'; tip = 'A casa escolhida não respondeu'; }
    else if (A.ageMin(c.fetchedAt) < 180) { dot = 'live'; tip = 'Atualizado ' + A.timeAgo(c.fetchedAt); }
    else { dot = 'alert'; tip = 'Cotação antiga: ' + A.timeAgo(c.fetchedAt); }
    const lbl = A.rateLabel(); const cut = lbl.indexOf(' · ');
    el.innerHTML = `<span class="dot ${dot}"></span><span>${h(lbl.slice(0, cut))}<span class="long">${h(lbl.slice(cut))}</span></span>`;
    el.title = tip + ' — clique para ver as casas de câmbio';
  };

  // valores em outras moedas (linha mono)
  A.altLine = function (brl, fx, curs) {
    fx = fx || A.fxNow(A.ctxCur);
    curs = curs || A.otherCurs(fx.base);
    if (!Number.isFinite(brl) || !brl) return curs.map((c) => C.CUR[c].sym + ' —').join(' · ');
    return curs.map((c) => C.fmtMoney(C.convert(brl, c, fx), c)).join(' · ');
  };
  A.money = (v, cur) => C.fmtMoney(v, cur || A.ctxCur);

  // ---------- imagens ----------
  A.imgUrl = function (id, cb) {
    if (!id) return '';
    if (S.img[id]) return S.img[id];
    if (S.img[id] === undefined) {
      S.img[id] = null;
      api.imageData(id, 'thumb').then((d) => { S.img[id] = d || ''; if (cb) cb(); });
    }
    return '';
  };
  A.pickImage = async function () {
    const r = await api.addImages(false);
    if (!r || !r[0]) return null;
    S.img[r[0].id] = r[0].thumb;
    return r[0];
  };

  // ---------- interface: toasts, modais, menus ----------
  A.toast = function (msg, kind, action) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    const t = document.createElement('span');
    t.textContent = msg;
    el.appendChild(t);
    if (action) {
      const b = document.createElement('button');
      b.className = 'toast-act';
      b.textContent = action.label;
      b.onclick = () => { el.remove(); action.run(); };
      el.appendChild(b);
    }
    $('#toasts').appendChild(el);
    const all = $$('#toasts .toast'); if (all.length > 3) all.slice(0, all.length - 3).forEach((x) => x.remove());
    setTimeout(() => { el.style.transition = 'opacity 200ms'; el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, kind === 'err' ? 5600 : action ? 6500 : 2800);
  };
  A.undoToast = (msg) => A.toast(msg, '', { label: 'Desfazer', run: A.undo });
  A.modal = function (title, bodyHtml, buttons, opts) {
    return new Promise((resolve) => {
      const bd = document.createElement('div');
      bd.className = 'backdrop';
      bd.innerHTML = `<div class="modal ${opts && opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true"><header><h2 class="ff-h2">${h(title)}</h2><button class="icon-btn" data-x aria-label="Fechar">${A.ICON.x}</button></header><div class="body">${bodyHtml}</div>${buttons === false ? '' : `<footer>${(buttons || [{ id: 'ok', label: 'OK', cls: 'is-primary' }]).map((b) => `<button class="ff-btn ${b.cls || ''}" data-b="${b.id}">${h(b.label)}</button>`).join('')}</footer>`}</div>`;
      document.body.appendChild(bd);
      const close = (v) => { bd.remove(); document.removeEventListener('keydown', key, true); resolve(v); };
      const key = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); close(null); }
        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { const p = bd.querySelector('footer .is-primary,footer .is-accent'); if (p) { e.preventDefault(); p.click(); } }
      };
      document.addEventListener('keydown', key, true);
      bd.addEventListener('mousedown', (e) => { if (e.target === bd) close(null); });
      bd.querySelector('[data-x]').onclick = () => close(null);
      bd.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => close({ id: b.dataset.b, root: bd })));
      if (opts && opts.onOpen) opts.onOpen(bd, close);
      const first = bd.querySelector('.body input,.body select,.body textarea') || bd.querySelector('footer .is-primary,footer .is-accent');
      if (first) setTimeout(() => first.focus(), 30);
    });
  };
  A.confirm = async function (title, text, okLabel, danger) {
    const r = await A.modal(title, `<p style="margin:0;color:var(--ink-2)">${text}</p>`, [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }, { id: 'ok', label: okLabel || 'Confirmar', cls: danger ? 'is-accent' : 'is-primary' }]);
    return !!(r && r.id === 'ok');
  };
  A.prompt = async function (title, label, value, okLabel) {
    const r = await A.modal(title, `<div class="field"><label>${h(label)}</label><input class="input" id="pr-in" value="${h(value || '')}"></div>`, [{ id: 'no', label: 'Cancelar', cls: 'is-quiet' }, { id: 'ok', label: okLabel || 'OK', cls: 'is-primary' }]);
    if (!r || r.id !== 'ok') return null;
    return r.root.querySelector('#pr-in').value;
  };
  A.menu = function (anchor, items) {
    $$('.ff-menu').forEach((m) => m.remove());
    const m = document.createElement('div');
    m.className = 'ff-menu';
    m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : it.kicker ? `<span class="ff-kicker">${h(it.kicker)}</span>` : `<button data-i="${i}" ${it.disabled ? 'disabled' : ''}>${it.icon || ''}<span>${h(it.label)}</span>${it.meta ? `<span class="m">${h(it.meta)}</span>` : ''}</button>`).join('');
    document.body.appendChild(m);
    const rr = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: anchor.x, bottom: anchor.y, top: anchor.y };
    const r = m.getBoundingClientRect();
    let top = rr.bottom + 4;
    if (top + r.height > innerHeight - 8) top = Math.max(8, rr.top - r.height - 4);
    m.style.left = Math.max(8, Math.min(rr.left, innerWidth - r.width - 8)) + 'px';
    m.style.top = top + 'px';
    const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); } };
    const esc = (e) => { if (e.key === 'Escape') { m.remove(); document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); } };
    setTimeout(() => { document.addEventListener('mousedown', off); document.addEventListener('keydown', esc); }, 0);
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; m.remove(); document.removeEventListener('mousedown', off); items[+b.dataset.i].run(); });
    const first = m.querySelector('button'); if (first) first.focus();
  };

  // ---------- pedaços de formulário ----------
  A.numStr = (v) => (v === '' || v == null || Number.isNaN(v) ? '' : typeof v === 'number' ? v.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) : String(v).replace('.', ','));
  // input ligado a um caminho: r = raiz ('p', 'co', 's', 'cl', ...), b = caminho
  A.inp = function (r, b, val, o) {
    o = o || {};
    const v = o.num ? A.numStr(val) : (val == null ? '' : val);
    return `<input class="input ${o.num ? 'num' : ''} ${o.cls || ''}" data-r="${r}" data-b="${h(b)}" ${o.num ? 'data-t="num" inputmode="decimal"' : ''} value="${h(v)}" placeholder="${h(o.ph || '')}" ${o.attrs || ''} ${o.id ? `id="${o.id}"` : ''} aria-label="${h(o.label || o.ph || b)}">`;
  };
  A.area = function (r, b, val, o) {
    o = o || {};
    return `<textarea class="input ${o.cls || ''}" data-r="${r}" data-b="${h(b)}" rows="${o.rows || 3}" placeholder="${h(o.ph || '')}" aria-label="${h(o.label || o.ph || b)}">${h(val || '')}</textarea>`;
  };
  A.moneyInp = function (r, b, val, o) {
    o = o || {};
    return `<div class="affix ${o.cls || ''}"><span class="pre">${C.CUR[o.cur || A.ctxCur].sym}</span>${A.inp(r, b, val, { num: true, ph: o.ph || '0', label: o.label })}${o.suf ? `<span class="suf">${h(o.suf)}</span>` : ''}</div>`;
  };
  A.sel = function (r, b, val, options, o) {
    o = o || {};
    return `<select class="select ${o.cls || ''}" data-r="${r}" data-b="${h(b)}" ${o.attrs || ''} aria-label="${h(o.label || b)}">${options.map((x) => `<option value="${h(x[0])}" ${String(x[0]) === String(val) ? 'selected' : ''}>${h(x[1])}</option>`).join('')}</select>`;
  };
  A.seg = function (r, b, val, options, o) {
    o = o || {};
    return `<div class="ff-seg ${o.small ? 'is-small' : ''}" role="group">${options.map((x) => `<button data-seg data-r="${r}" data-b="${h(b)}" data-v="${h(x[0])}" class="${String(x[0]) === String(val) ? 'on' : ''}" ${x[2] ? `title="${h(x[2])}"` : ''}>${h(x[1])}</button>`).join('')}</div>`;
  };
  A.tog = function (r, b, on, label) {
    return `<label class="toggle"><input type="checkbox" data-r="${r}" data-b="${h(b)}" ${on ? 'checked' : ''}><span class="sw"></span>${label ? `<span>${h(label)}</span>` : ''}</label>`;
  };
  A.field = (label, inner, hint, cls) => `<div class="field ${cls || ''}"><label>${label}</label>${inner}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;

  // ---------- tema ----------
  A.applyTheme = function () {
    // VIVA: dentro do CRM, quem manda no tema é o CRM (crm-tema.js).
    if (document.documentElement.classList.contains('em-crm')) return;
    const t = A.cfg().theme;
    const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.data) A.applyTheme(); });

  // ---------- números de proposta ----------
  A.nextNumber = function () {
    const y = new Date().getFullYear();
    if (S.data.seq.year !== y) S.data.seq = { year: y, n: 0 };
    S.data.seq.n += 1;
    return `${A.cfg().numPrefix || 'VF'}-${y}-${String(S.data.seq.n).padStart(3, '0')}`;
  };
  A.clientOf = (p) => S.data.clients.find((c) => c.id === p.clientId) || null;
  A.clientLabel = (p) => p.clientName || (A.clientOf(p) || {}).company || (A.clientOf(p) || {}).name || 'Sem cliente';
  A.validUntil = (p) => C.addDays((p.date || C.isoDay(new Date())) + 'T12:00:00', C.n0(p.validDays) || 15);
  A.daysLeft = (p) => Math.ceil((A.validUntil(p) - new Date()) / 86400000);

  A.headline = function (p, fx) {
    const hl = C.proposalHeadline(p);
    const per = hl.period && C.PERIODS[hl.period] && C.PERIODS[hl.period].months ? C.PERIODS[hl.period].short.pt : '';
    const v = hl.from != null ? hl.from : hl.value;
    return { text: (hl.from != null ? 'a partir de ' : '') + A.money(v, p.base || 'BRL') + per, value: v, alt: A.altLine(v, fx || A.fxFor(p)) };
  };

  A.views = {};
  A.boot = { normalize, renderHistBtns };
})();
