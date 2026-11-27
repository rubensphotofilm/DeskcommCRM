/**
 * VIVA — os serviços de rede do Precifica: tradução do orçamento (Google, com a
 * MyMemory de reserva) e consulta de CNPJ (BrasilAPI, com a CNPJ.ws de reserva).
 * Portado de `src/precifica/rotas.js` da Central.
 */

class ErroComStatus extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const statusDoErro = (e: unknown): number | null => (e instanceof ErroComStatus ? e.status : null);

async function jsonDe(url: string, ua: string): Promise<unknown> {
  const r = await fetch(url, { headers: { "User-Agent": ua }, signal: AbortSignal.timeout(12_000) });
  if (r.status === 404) throw new ErroComStatus("não encontrado", 404);
  if (!r.ok) throw new Error("respondeu " + r.status);
  return r.json();
}

const UA_TRADUCAO = "Mozilla/5.0 (compatible; PrecificaViva)";

async function traduzirBloco(t: string, de: string, para: string): Promise<string> {
  try {
    const j = (await jsonDe(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${de}&tl=${para}&dt=t&q=${encodeURIComponent(t)}`,
      UA_TRADUCAO,
    )) as Array<Array<[string]>>;
    const out = (j[0] || []).map((x) => x[0]).join("");
    if (out) return out;
  } catch {
    // cai para a reserva
  }
  const j = (await jsonDe(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(t.slice(0, 500))}&langpair=${de}|${para}`,
    UA_TRADUCAO,
  )) as { responseData?: { translatedText?: string } };
  if (j?.responseData?.translatedText) return j.responseData.translatedText;
  throw new Error("tradutor indisponível");
}

export async function traduzir(t: string, de: string, para: string): Promise<string> {
  if (!t || !t.trim()) return t;
  const blocos: string[] = [];
  let cur = "";
  for (const l of t.split("\n")) {
    if ((cur + "\n" + l).length > 1500 && cur) {
      blocos.push(cur);
      cur = l;
    } else cur = cur ? cur + "\n" + l : l;
  }
  if (cur) blocos.push(cur);
  const out: string[] = [];
  for (const b of blocos) out.push(b.trim() ? await traduzirBloco(b, de, para) : b);
  return out.join("\n");
}

/** Traduz uma lista com 4 em paralelo; o que falhar volta como veio, com `ok: false`. */
export async function traduzirLista(textos: unknown[], de: string, para: string) {
  const out: Array<{ ok: boolean; text: unknown }> = new Array(textos.length);
  let i = 0;
  const w = async () => {
    while (i < textos.length) {
      const k = i++;
      try {
        out[k] = { ok: true, text: await traduzir(String(textos[k] ?? ""), de, para) };
      } catch {
        out[k] = { ok: false, text: textos[k] };
      }
    }
  };
  await Promise.all([w(), w(), w(), w()]);
  return out;
}

interface Receita {
  razao_social?: string;
  nome_fantasia?: string;
  descricao_situacao_cadastral?: string;
  descricao_tipo_de_logradouro?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
  cep?: string;
  qsa?: Array<{ nome_socio?: string; nome?: string; qualificacao_socio?: string }>;
}

export async function consultarCnpj(raw: string) {
  const c = String(raw || "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  if (c.length !== 14) throw new ErroComStatus("CNPJ precisa ter 14 caracteres", 422);
  let j: Receita;
  let src: string;
  try {
    j = (await jsonDe("https://brasilapi.com.br/api/cnpj/v1/" + c, "PrecificaViva")) as Receita;
    src = "BrasilAPI";
  } catch (e) {
    if (statusDoErro(e) === 404) throw new ErroComStatus("CNPJ não encontrado na Receita", 404);
    const x = (await jsonDe("https://publica.cnpj.ws/cnpj/" + c, "PrecificaViva")) as {
      razao_social?: string;
      estabelecimento?: Record<string, unknown> & { cidade?: { nome?: string }; estado?: { sigla?: string } };
      socios?: Array<{ nome?: string; qualificacao_socio?: { descricao?: string } }>;
    };
    const est = x.estabelecimento || {};
    j = {
      razao_social: x.razao_social,
      nome_fantasia: est.nome_fantasia as string | undefined,
      descricao_situacao_cadastral: est.situacao_cadastral as string | undefined,
      descricao_tipo_de_logradouro: est.tipo_logradouro as string | undefined,
      logradouro: est.logradouro as string | undefined,
      numero: est.numero as string | undefined,
      complemento: est.complemento as string | undefined,
      bairro: est.bairro as string | undefined,
      municipio: est.cidade?.nome,
      uf: est.estado?.sigla,
      cep: est.cep as string | undefined,
      qsa: (x.socios || []).map((s) => ({ nome_socio: s.nome, qualificacao_socio: s.qualificacao_socio?.descricao })),
    };
    src = "CNPJ.ws";
  }
  const end = [
    [j.descricao_tipo_de_logradouro, j.logradouro].filter(Boolean).join(" "),
    j.numero,
    j.complemento,
    j.bairro,
  ]
    .filter(Boolean)
    .join(", ");
  return {
    razao: j.razao_social || "",
    fantasia: j.nome_fantasia || "",
    situacao: j.descricao_situacao_cadastral || "",
    endereco: end + (j.cep ? `, CEP ${String(j.cep).replace(/^(\d{5})(\d{3})$/, "$1-$2")}` : ""),
    cidade: j.municipio ? `${j.municipio}/${j.uf || ""}` : "",
    socios: (j.qsa || [])
      .map((s) => ({ nome: s.nome_socio || s.nome || "", qual: s.qualificacao_socio || "" }))
      .filter((s) => s.nome),
    src,
    at: Date.now(),
  };
}
