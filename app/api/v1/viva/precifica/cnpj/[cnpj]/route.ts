/** VIVA — GET /api/v1/viva/precifica/cnpj/:cnpj — dados públicos da Receita para preencher o cliente. */
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { consultarCnpj, statusDoErro } from "@/lib/viva/precifica/servicos";
import { entrarNaRota } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ cnpj: string }> };

export async function GET(req: NextRequest, ctx: Ctx): Promise<Response> {
  const e = await entrarNaRota(req, "agent", false);
  if (!e.ok) return e.response;
  const { cnpj } = await ctx.params;
  try {
    return ok(await consultarCnpj(cnpj), { requestId: e.requestId });
  } catch (err) {
    const status = statusDoErro(err);
    if (status === 404) return fail("not_found", (err as Error).message, 404, { requestId: e.requestId });
    if (status === 422) return fail("validation_failed", (err as Error).message, 422, { requestId: e.requestId });
    return fail("upstream_unavailable", "A consulta de CNPJ não respondeu, tente de novo.", 502, { requestId: e.requestId });
  }
}
