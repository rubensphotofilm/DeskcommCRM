/** VIVA — GET /api/v1/viva/precifica/rates/:casa?branch= — cotação da casa de câmbio (cache de 5 min). */
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { casaExiste, cotacaoDaCasa } from "@/lib/viva/precifica/cambio";
import { entrarNaRota } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ casa: string }> };

export async function GET(req: NextRequest, ctx: Ctx): Promise<Response> {
  const e = await entrarNaRota(req, "viewer", false);
  if (!e.ok) return e.response;
  const { casa } = await ctx.params;
  if (!casaExiste(casa)) return fail("not_found", "Casa de câmbio desconhecida.", 404, { requestId: e.requestId });
  const branch = (req.nextUrl.searchParams.get("branch") ?? "").slice(0, 60);
  try {
    return ok(await cotacaoDaCasa(casa, branch || undefined), { requestId: e.requestId });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const texto = /fetch failed|ENOTFOUND|timeout|aborted/i.test(msg) ? "O site da casa de câmbio não respondeu." : msg;
    return fail("upstream_unavailable", texto, 502, { requestId: e.requestId });
  }
}
