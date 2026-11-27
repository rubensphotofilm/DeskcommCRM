/**
 * VIVA — cotações das casas de câmbio de Ciudad del Este (La Moneda, Bonanza,
 * Mundial), portado do Precifica Viva (`parsers.cjs`). Os parsers são puros:
 * recebem o HTML/JSON bruto e devolvem a cotação normalizada.
 */

export interface Par {
  buy: number;
  sell: number | null;
}

export interface Cotacao {
  source: string;
  branch: string | null;
  branchName: string | null;
  updated: string | null;
  branches: Array<{ id: string; name: string }>;
  pyg: Record<string, Par>;
  cross: Record<string, Par>;
  history?: Array<{ date: unknown; buy: unknown; sell: unknown; code: string }>;
}

/** "6.030" → 6030 · "5,540" → 5.54 · "1.550,000" → 1550 · "3,60" → 3.6 */
export function num(s: unknown): number | null {
  const t = String(s ?? "")
    .replace(/[^\d.,-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
}

const MARCAS: Record<string, string> = { acute: "\u0301", grave: "\u0300", circ: "\u0302", tilde: "\u0303", uml: "\u0308" };

function decode(s: string): string {
  return String(s)
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&([aeiouAEIOU])(acute|grave|circ|tilde|uml);/g, (_, l: string, k: string) => l.normalize("NFD") + (MARCAS[k] ?? ""))
    .replace(/&([nN])tilde;/g, (_, l: string) => (l === "n" ? "ñ" : "Ñ"))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function norm(s: string): string {
  return decode(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
}

export function codeFor(name: string): string | null {
  const n = norm(name);
  const isUsd = /DOLAR/.test(n) && !/CANADIENSE|INUSUAL/.test(n);
  if (/ X |\//.test(n)) return isUsd && /REAL/.test(n) ? "USDBRL" : null;
  if (isUsd) return "USD";
  if (/REAL/.test(n)) return "BRL";
  if (/EURO/.test(n)) return "EUR";
  if (/PESO/.test(n) && /ARG/.test(n)) return "ARS";
  if (n === "PESOS") return "ARS";
  return null;
}

function put(out: Cotacao, code: string | null, buy: number | null | undefined, sell: number | null | undefined) {
  if (!code || buy == null) return;
  const v = { buy, sell: sell || null };
  if (code === "USDBRL") {
    if (!out.cross[code]) out.cross[code] = v;
  } else if (!out.pyg[code]) out.pyg[code] = v;
}

function vazia(source: string): Cotacao {
  return { source, branch: null, branchName: null, updated: null, branches: [], pyg: {}, cross: {} };
}

export function parseLaMoneda(html: string, branchPedida?: string): Cotacao {
  let branch = branchPedida || "casa_matriz";
  const out = vazia("lamoneda");
  const tabRe = /id="trading-tab-([a-z0-9_]+)"[^>]*?data-last-update="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g;
  let m: RegExpExecArray | null;
  const upd: Record<string, string> = {};
  while ((m = tabRe.exec(html))) {
    const id = m[1]!;
    const name = decode(m[3]!.replace(/<[^>]+>/g, " "));
    if (!out.branches.find((b) => b.id === id)) out.branches.push({ id, name });
    upd[id] = m[2]!;
  }
  if (!out.branches.length) {
    const pr = /id="trading-panel-([a-z0-9_]+)"/g;
    while ((m = pr.exec(html))) out.branches.push({ id: m[1]!, name: m[1]!.replace(/_/g, " ") });
  }
  if (!out.branches.find((b) => b.id === branch) && out.branches.length) branch = out.branches[0]!.id;
  const start = html.indexOf('id="trading-panel-' + branch + '"');
  if (start < 0) throw new Error("Não achei a tabela da La Moneda");
  const next = html.indexOf('id="trading-panel-', start + 20);
  const seg = html.slice(start, next < 0 ? undefined : next);
  const rowRe = /<tr[^>]*data-moneda="([^"]+)"[^>]*data-moneda2="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g;
  while ((m = rowRe.exec(seg))) {
    const cells: Array<number | null> = [];
    const cRe = /lm-rate-cell[^"]*"[^>]*>\s*([\d.,]+)/g;
    let c: RegExpExecArray | null;
    while ((c = cRe.exec(m[3]!))) cells.push(num(c[1]));
    const a = m[1]!;
    const b = m[2]!;
    let code: string | null = null;
    if (/GUARANI/i.test(b)) code = codeFor(a);
    else if (/DOLAR/i.test(a) && /REAL/i.test(b)) code = "USDBRL";
    put(out, code, cells[0], cells[1]);
  }
  out.branch = branch;
  out.branchName = out.branches.find((b) => b.id === branch)?.name || branch;
  if (upd[branch]) out.updated = upd[branch]!;
  if (!out.pyg.BRL && !out.pyg.USD) throw new Error("La Moneda: tabela vazia");
  return out;
}

interface Sucursal {
  cod: string | number;
  nombre: string;
  cotizaciones?: Array<{ moneda: string; compra: number; venta: number }>;
  arbitrajes?: Array<{ moneda: string; compra: number; venta: number }>;
}

export function parseBonanza(json: unknown, branch?: string): Cotacao {
  const data = (typeof json === "string" ? JSON.parse(json) : json) as {
    sucursales?: Sucursal[];
    actualizado?: string;
    historico?: Array<{ fecha: unknown; compra: unknown; venta: unknown }>;
  };
  const out = vazia("bonanza");
  const sucs = data.sucursales || [];
  out.branches = sucs.map((s) => ({ id: String(s.cod), name: s.nombre }));
  const suc = sucs.find((s) => String(s.cod) === String(branch == null || branch === "" ? "0" : branch)) || sucs[0];
  if (!suc) throw new Error("Bonanza: sem sucursais");
  (suc.cotizaciones || []).forEach((c) => put(out, codeFor(c.moneda), c.compra, c.venta));
  (suc.arbitrajes || []).forEach((c) => put(out, codeFor(c.moneda), c.compra, c.venta));
  out.branch = String(suc.cod);
  out.branchName = suc.nombre;
  out.updated = data.actualizado || null;
  out.history = (data.historico || []).map((h) => ({ date: h.fecha, buy: h.compra, sell: h.venta, code: "USD" }));
  if (!out.pyg.BRL && !out.pyg.USD) throw new Error("Bonanza: tabela vazia");
  return out;
}

export function parseMundial(html: string, branch?: string): Cotacao {
  const out = vazia("mundial");
  const tabRe =
    /<button[^>]*aria-controls="(e-n-tab-content-\d+)"[^>]*>\s*<span class="e-n-tab-title-text">\s*([^<]+?)\s*<\/span>/g;
  let m: RegExpExecArray | null;
  const tabs: Array<{ id: string; name: string }> = [];
  while ((m = tabRe.exec(html))) tabs.push({ id: m[1]!, name: decode(m[2]!) });
  const panels: Array<{ id: string; name: string; seg: string }> = [];
  for (const t of tabs) {
    const start = html.indexOf('id="' + t.id + '"');
    if (start < 0) continue;
    const next = html.indexOf('id="e-n-tab-content-', start + 20);
    const seg = html.slice(start, next < 0 ? undefined : next);
    if (seg.indexOf("tabla-cotizaciones") < 0) continue;
    panels.push({ id: t.name.toUpperCase().replace(/\s+/g, "_"), name: t.name, seg });
  }
  if (!panels.length) throw new Error("Não achei a tabela da Mundial");
  out.branches = panels.map((p) => ({ id: p.id, name: p.name }));
  const want = String(branch || "KM_4").toUpperCase();
  const p = panels.find((x) => x.id === want) || panels.find((x) => /KM\s*4/i.test(x.name)) || panels[0]!;
  const rowRe =
    /<tr>\s*<td>(?:<img[^>]*>)?\s*([^<]+?)\s*<\/td>\s*<td>\s*([\d.,]+)\s*<\/td>\s*<td>\s*([\d.,]+)\s*<\/td>\s*<\/tr>/g;
  while ((m = rowRe.exec(p.seg))) put(out, codeFor(m[1]!), num(m[2]), num(m[3]));
  const reU = /cotizaci(?:ó|&#243;|&oacute;)n:\s*([\d-]+\s[\d:]+)/i;
  const u = reU.exec(p.seg) || reU.exec(html);
  out.updated = u ? u[1]! : null;
  out.branch = p.id;
  out.branchName = p.name;
  if (!out.pyg.BRL && !out.pyg.USD) throw new Error("Mundial: tabela vazia");
  return out;
}

// ── rede ──────────────────────────────────────────────────────────────────────
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

async function texto(url: string, accept?: string): Promise<string> {
  const r = await fetch(url, {
    headers: { "User-Agent": UA, Accept: accept || "text/html,*/*;q=0.8", "Accept-Language": "es-PY,es;q=0.9,pt-BR;q=0.8" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error("o site respondeu " + r.status);
  return r.text();
}

const CASAS: Record<string, (branch?: string) => Promise<Cotacao>> = {
  lamoneda: async (b) => parseLaMoneda(await texto("https://www.lamoneda.com.py/"), b),
  bonanza: async (b) => parseBonanza(await texto("https://www.bonanzacambios.com.py/api/board", "application/json"), b),
  mundial: async (b) => parseMundial(await texto("https://mundialcambios.com.py/"), b),
};

export const casaExiste = (casa: string) => Object.hasOwn(CASAS, casa);

const cache = new Map<string, { em: number; v: Cotacao }>();

/** Cotação da casa, com 5 minutos de cache por casa+sucursal (o site não precisa de mais). */
export async function cotacaoDaCasa(casa: string, branch?: string): Promise<Cotacao> {
  const f = CASAS[casa];
  if (!f) throw new Error("casa de câmbio desconhecida");
  const chave = `${casa}:${branch ?? ""}`;
  const c = cache.get(chave);
  if (c && Date.now() - c.em < 5 * 60_000) return c.v;
  const v = await f(branch || undefined);
  cache.set(chave, { em: Date.now(), v });
  return v;
}
