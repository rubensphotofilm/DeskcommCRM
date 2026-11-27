/** VIVA — POST /api/v1/viva/precifica/translate — traduz os textos do orçamento (pt → es/en). Não grava nada. */
import type { NextRequest } from "next/server";
import { z } from "zod";

import { ok } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { traduzirLista } from "@/lib/viva/precifica/servicos";
import { entrarNaRota, lerCorpo } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

const IDIOMA = z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/);
const corpo = z.object({
  texts: z.array(z.unknown()).max(400).default([]),
  from: IDIOMA.default("pt"),
  to: IDIOMA.default("es"),
});

export async function POST(req: NextRequest): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "agent", false);
  if (!e.ok) return e.response;
  const c = await lerCorpo(req, corpo, e.requestId);
  if (!c.ok) return c.response;
  return ok(await traduzirLista(c.dados.texts, c.dados.from, c.dados.to), { requestId: e.requestId });
}
