/* eslint-disable -- VIVA: código do Precifica Viva trazido como está (app embutido); as telas serão reescritas em React. */
// Precifica Viva — números, moedas, câmbio e totais. Funções puras (sem DOM).
(function (root) {
  'use strict';

  const CUR = {
    BRL: { sym: 'R$', name: 'Real', dec: 2 },
    PYG: { sym: '₲', name: 'Guaraní', dec: 0 },
    USD: { sym: 'US$', name: 'Dólar', dec: 2 },
  };

  // Períodos de cobrança de um pacote
  const PERIODS = {
    once: { pt: 'pagamento único', es: 'pago único', en: 'one-time', short: { pt: '', es: '', en: '' }, plural: { pt: 'vez', es: 'vez', en: 'time' }, months: 0 },
    month: { pt: 'mensal', es: 'mensual', en: 'monthly', short: { pt: '/mês', es: '/mes', en: '/mo' }, plural: { pt: 'meses', es: 'meses', en: 'months' }, one: { pt: 'mês', es: 'mes', en: 'month' }, months: 1 },
    quarter: { pt: 'trimestral', es: 'trimestral', en: 'quarterly', short: { pt: '/trimestre', es: '/trimestre', en: '/quarter' }, plural: { pt: 'trimestres', es: 'trimestres', en: 'quarters' }, one: { pt: 'trimestre', es: 'trimestre', en: 'quarter' }, months: 3 },
    semester: { pt: 'semestral', es: 'semestral', en: 'half-yearly', short: { pt: '/semestre', es: '/semestre', en: '/semester' }, plural: { pt: 'semestres', es: 'semestres', en: 'semesters' }, one: { pt: 'semestre', es: 'semestre', en: 'semester' }, months: 6 },
    year: { pt: 'anual', es: 'anual', en: 'yearly', short: { pt: '/ano', es: '/año', en: '/yr' }, plural: { pt: 'anos', es: 'años', en: 'years' }, one: { pt: 'ano', es: 'año', en: 'year' }, months: 12 },
  };
  // Frequência de cada entrega dentro de um pacote
  const FREQS = {
    month: { pt: 'por mês', es: 'por mes', en: 'per month' },
    week: { pt: 'por semana', es: 'por semana', en: 'per week' },
    once: { pt: 'uma vez', es: 'una vez', en: 'one-time' },
    quarter: { pt: 'por trimestre', es: 'por trimestre', en: 'per quarter' },
    semester: { pt: 'por semestre', es: 'por semestre', en: 'per semester' },
    year: { pt: 'por ano', es: 'por año', en: 'per year' },
    project: { pt: 'no projeto', es: 'en el proyecto', en: 'per project' },
    none: { pt: '', es: '', en: '' },
  };

  // ---------- números ----------
  function parseNum(v) {
    if (typeof v === 'number') return v;
    if (v == null) return NaN;
    let s = String(v).trim().replace(/[^\d.,-]/g, '');
    if (!s) return NaN;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return parseFloat(s);
  }
  const n0 = (v) => { const x = parseNum(v); return Number.isFinite(x) ? x : 0; };
  function fmtNum(v, dec) {
    if (!Number.isFinite(v)) return '—';
    return v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  // Mostra centavos só quando existem
  function fmtMoney(v, cur, opts) {
    const c = CUR[cur] || CUR.BRL;
    if (!Number.isFinite(v)) return c.sym + ' —';
    let dec = c.dec;
    if (dec && Math.abs(v - Math.round(v)) < 0.005 && !(opts && opts.cents)) dec = 0;
    const neg = v < 0 ? '−' : '';
    return neg + c.sym + ' ' + fmtNum(Math.abs(v), dec);
  }

  // ---------- câmbio ----------
  // rates: { BRL:{buy,sell}|{manual}, USD:{buy,sell}|{manual} } — guaraníes por 1 unidade
  // mode: protect (recomendado) | buy | sell | mid
  function pick(r, which) {
    if (!r) return NaN;
    if (r.manual) return +r.manual;
    const b = +r.buy, s = +(r.sell || r.buy);
    if (which === 'sell') return s;
    if (which === 'mid') return (b + s) / 2;
    return b;
  }
  // Quanto ₲ vale 1 R$ e 1 US$ no modo escolhido.
  // "protect": o cliente paga em ₲/US$ e você troca para R$ — usa o lado que a casa cobra de você.
  function perUnit(rates, mode) {
    const m = mode || 'protect';
    const brl = pick(rates && rates.BRL, m === 'protect' ? 'sell' : m);
    const usd = pick(rates && rates.USD, m === 'protect' ? 'buy' : m);
    return { BRL: brl, USD: usd, PYG: 1 };
  }
  function roundTo(v, rule) {
    if (!rule || !(+rule.step > 0) || !Number.isFinite(v) || v === 0) return v;
    const st = +rule.step;
    const sgn = v < 0 ? -1 : 1;
    const a = Math.abs(v);
    let r;
    if (rule.dir === 'near') r = Math.round(a / st) * st;
    else if (rule.dir === 'down') r = Math.floor(a / st + 1e-9) * st;
    else r = Math.ceil(a / st - 1e-9) * st;
    return sgn * Math.round(r * 100) / 100;
  }
  // Lado da cotação de uma moeda (₲ por unidade)
  function rateOf(rates, cur, side) { return cur === 'PYG' ? 1 : pick(rates && rates[cur], side); }
  // Converte entre quaisquer moedas, com folga cambial e arredondamento da moeda de destino.
  // "protect": o cliente paga em "to" e você troca de volta para "from" — vende "to" à casa (compra dela)
  // e compra "from" (venda dela). Assim o valor recebido sempre cobre o preço na moeda base.
  // fx = { rates, mode, spreadPct, base, rounding:{PYG:{step,dir},USD:{...},BRL:{...}} }
  function conv(v, from, to, fx, noRound) {
    if (!Number.isFinite(v)) return NaN;
    if (from === to) return v;
    const m = (fx && fx.mode) || 'protect';
    const a = rateOf(fx.rates, from, m === 'protect' ? 'sell' : m);
    const b = rateOf(fx.rates, to, m === 'protect' ? 'buy' : m);
    let out = (v * a * (1 + n0(fx.spreadPct) / 100)) / b;
    if (!Number.isFinite(out)) return NaN;
    if (noRound) return out;
    const rule = fx.rounding && fx.rounding[to];
    return rule && +rule.step > 0 ? roundTo(out, rule) : (to === 'PYG' ? Math.round(out) : Math.round(out * 100) / 100);
  }
  // Converte da moeda base da proposta (fx.base, padrão R$) para "to"
  function convert(v, to, fx, noRound) { return conv(v, (fx && fx.base) || 'BRL', to, fx, noRound); }
  // Arredondamento "limpo" para guardar um valor convertido como preço
  function cleanPrice(v, cur) {
    if (!Number.isFinite(v)) return v;
    if (cur === 'PYG') return v >= 100000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100;
    return Math.round(v * 100) / 100;
  }
  // Valor de outra moeda → R$ (para digitar preço direto em ₲ ou US$)
  function toBrl(v, from, fx) {
    if (from === 'BRL') return v;
    const u = perUnit(fx.rates, fx.mode);
    const spread = 1 + (n0(fx.spreadPct) / 100);
    const pyg = from === 'PYG' ? v : v * u.USD;
    return Math.round((pyg / spread / u.BRL) * 100) / 100;
  }

  // ---------- totais ----------
  function itemTotal(it) { return n0(it.qty === '' || it.qty == null ? 1 : it.qty) * n0(it.price); }
  function projectTotals(p) {
    const groups = (p.groups || []).map((g) => {
      const items = (g.items || []).map((it) => ({ it, total: itemTotal(it) }));
      return { g, items, total: items.reduce((a, x) => a + x.total, 0) };
    });
    const subtotal = groups.reduce((a, g) => a + g.total, 0);
    const d = p.discount || {};
    let discount = 0;
    if (d.type === 'pct') discount = subtotal * (n0(d.value) / 100);
    else discount = n0(d.value);
    discount = Math.min(Math.max(0, discount), subtotal);
    const fees = (p.fees || []).reduce((a, f) => a + n0(f.value), 0);
    const total = subtotal - discount + fees;
    return { groups, subtotal, discount, fees, total };
  }
  function packageItemsSum(pk) {
    return (pk.items || []).reduce((a, it) => a + (it.value === '' || it.value == null ? 0 : n0(it.value) * n0(it.qty === '' || it.qty == null ? 1 : it.qty)), 0);
  }
  function packagePrice(pk) {
    return pk.priceMode === 'sum' ? packageItemsSum(pk) : n0(pk.price);
  }
  // ---------- plano do pacote: quanto dura e como o cliente paga ----------
  // pk.dur: meses (0 = entrega única, -1 = sem prazo) · pk.pay: once | month | quarter | semester | year | split | custom
  const PAY_MONTHS = { month: 1, quarter: 3, semester: 6, year: 12 };
  function planFromLegacy(pk) {
    if (pk.pay) return pk;
    const per = PERIODS[pk.period] || PERIODS.once;
    const term = Math.max(0, Math.round(n0(pk.term)));
    const inst = Math.max(1, Math.round(n0(pk.installments)) || 1);
    if (!per.months) { pk.dur = 0; pk.pay = inst > 1 ? 'split' : 'once'; pk.parcels = inst; }
    else if (!term) { pk.dur = -1; pk.pay = pk.period; }
    else if (per.months === 1) { pk.dur = term; pk.pay = 'month'; }
    else if (term === 1) { pk.dur = per.months; pk.pay = inst > 1 ? 'split' : 'once'; pk.parcels = inst; }
    else { pk.dur = term * per.months; pk.pay = pk.period; }
    if (!pk.splitEvery) pk.splitEvery = 1;
    return pk;
  }
  // deixa os campos antigos (period/term/installments) coerentes com os novos
  function syncPlan(pk) {
    planFromLegacy(pk);
    const dur = Math.round(n0(pk.dur));
    if (dur < 0 && !PAY_MONTHS[pk.pay]) pk.pay = 'month';
    if (dur === 0 && PAY_MONTHS[pk.pay]) pk.pay = 'once';
    if (dur > 0 && PAY_MONTHS[pk.pay] > dur) pk.pay = 'once';
    if (pk.pay === 'custom') {
      if (!Array.isArray(pk.parts)) pk.parts = [];
      pk.priceMode = 'manual';
      pk.price = pk.parts.reduce((a, x) => a + n0(x.value), 0);
    }
    const every = PAY_MONTHS[pk.pay] || 0;
    pk.period = every ? pk.pay : 'once';
    pk.term = every && dur > 0 ? Math.ceil(dur / every) : '';
    pk.installments = pk.pay === 'split' ? Math.max(2, Math.round(n0(pk.parcels)) || 2) : pk.pay === 'custom' ? (pk.parts.length || 1) : 1;
    return pk;
  }
  // quantos meses o valor digitado cobre (para converter o preço quando muda o jeito de pagar)
  function planValueMonths(pk) { const every = PAY_MONTHS[pk.pay] || 0; const dur = Math.round(n0(pk.dur)); return every || (dur > 0 ? dur : 0); }
  function planInfo(pk) {
    planFromLegacy(pk);
    const pay = pk.pay || 'once';
    const dur = Math.round(n0(pk.dur));
    const every = PAY_MONTHS[pay] || 0;
    const per = every ? PERIODS[pay] : PERIODS.once;
    const custom = pay === 'custom';
    const parts = custom ? (pk.parts || []).map((x) => ({ when: x.when || '', value: n0(x.value) })) : [];
    const price = custom ? parts.reduce((a, x) => a + x.value, 0) : packagePrice(pk);
    const months = dur > 0 ? dur : 0;
    let inst = 1, payments = 1, total = price, perPay = price, term = 0;
    if (every) { term = months ? Math.ceil(months / every) : 0; payments = term; total = term ? price * term : price; }
    else if (pay === 'split') { inst = Math.max(2, Math.round(n0(pk.parcels)) || 2); payments = inst; perPay = price / inst; }
    else if (custom) { inst = parts.length || 1; payments = inst; perPay = inst ? price / inst : price; }
    const renew = months ? (pk.renew || 'auto') : '';
    const kind = dur === 0 ? 'project' : pay === 'month' ? 'monthly' : pay === 'split' || custom ? 'installments' : 'upfront';
    const splitEvery = Math.max(1, Math.round(n0(pk.splitEvery)) || 1);
    return { per, pay, dur, open: dur < 0, every, price, term, recurring: !!every, inst, months, payments, total, renew, perPay, kind, parts, splitEvery };
  }
  function packageContract(pk) {
    const pi = planInfo(pk);
    return { price: pi.price, total: pi.total, term: pi.term, recurring: pi.recurring };
  }
  function extrasTotal(p) { return (p.extras || []).reduce((a, x) => a + n0(x.price), 0); }
  // Valor "do negócio" para relatórios: projeto = total; pacotes = escolhido → destaque → primeiro (valor do contrato)
  function proposalValue(p) {
    if (p.kind === 'project') return projectTotals(p).total;
    const list = p.packages || [];
    const pk = list.find((x) => x.id === p.chosenPackageId) || list.find((x) => x.featured) || list[0];
    return pk ? packageContract(pk).total : 0;
  }
  function proposalHeadline(p) {
    if (p.kind === 'project') return { value: projectTotals(p).total, period: null };
    const list = p.packages || [];
    if (!list.length) return { value: 0, period: null };
    const pk = list.find((x) => x.id === p.chosenPackageId) || list.find((x) => x.featured) || list[0];
    return { value: packagePrice(pk), period: pk.period, from: !p.chosenPackageId && list.length > 1 ? Math.min(...list.map(packagePrice)) : null, pk };
  }
  function internalCosts(p) { return (p.costs || []).reduce((a, c) => a + n0(c.value), 0); }
  // custo dos itens (vem do catálogo) + outros custos lançados à mão
  const FREQ_MONTHS = { month: 1, week: 12 / 52, quarter: 3, semester: 6, year: 12 };
  function packageItemsCost(pk) {
    const pm = planValueMonths(pk);
    const pi0 = planInfo(pk); const term = pi0.every ? pi0.payments || 0 : 0;
    return (pk.items || []).reduce((a, it) => {
      const c = n0(it.cost);
      if (!c) return a;
      const q = it.qty === '' || it.qty == null ? 1 : n0(it.qty);
      let f = 1;
      if (pm) f = FREQ_MONTHS[it.freq] ? pm / FREQ_MONTHS[it.freq] : (term ? 1 / term : 1);
      return a + q * c * f;
    }, 0);
  }
  function projectItemsCost(p) { return (p.groups || []).reduce((a, g) => a + (g.items || []).reduce((b, it) => b + n0(it.cost) * (it.qty === '' || it.qty == null ? 1 : n0(it.qty)), 0), 0); }
  function costFor(p, pk) { return internalCosts(p) + (p.kind === 'packages' ? (pk ? packageItemsCost(pk) : 0) : projectItemsCost(p)); }

  // ---------- datas ----------
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDate(d, lang) {
    if (!d) return '—';
    const x = typeof d === 'string' ? new Date(d.length <= 10 ? d + 'T12:00:00' : d) : new Date(d);
    if (isNaN(x)) return '—';
    return x.toLocaleDateString(lang === 'es' ? 'es-PY' : lang === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  function fmtDateLong(d, lang) {
    const x = typeof d === 'string' ? new Date(d.length <= 10 ? d + 'T12:00:00' : d) : new Date(d);
    if (isNaN(x)) return '—';
    return x.toLocaleDateString(lang === 'es' ? 'es-PY' : lang === 'en' ? 'en-US' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  const isoDay = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

  const api = { CUR, PERIODS, FREQS, parseNum, n0, fmtNum, fmtMoney, perUnit, roundTo, conv, convert, cleanPrice, toBrl, itemTotal, projectTotals, packageItemsSum, packagePrice, packageContract, planInfo, syncPlan, planValueMonths, PAY_MONTHS, extrasTotal, proposalValue, proposalHeadline, internalCosts, packageItemsCost, projectItemsCost, costFor, addDays, fmtDate, fmtDateLong, isoDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Calc = api;
})(typeof self !== 'undefined' ? self : this);
