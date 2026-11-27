/** VIVA — GET /api/v1/viva/precifica/images/:id — devolve a imagem guardada (só da organização da sessão). */
import type { NextRequest } from "next/server";

import { fail } from "@/lib/api/wrappers";
import { lerImagem } from "@/lib/viva/precifica/dados";
import { entrarNaRota } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx): Promise<Response> {
  const e = await entrarNaRota(req, "viewer", false);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  const img = await lerImagem(e.db, e.organizationId, id);
  if (!img) return fail("not_found", "Imagem não encontrada.", 404, { requestId: e.requestId });
  return new Response(new Uint8Array(img.corpo), {
    status: 200,
    headers: {
      "Content-Type": img.tipo,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Request-Id": e.requestId,
    },
  });
}
