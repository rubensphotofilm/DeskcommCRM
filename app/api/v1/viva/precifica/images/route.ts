/** VIVA — POST /api/v1/viva/precifica/images — guarda uma imagem do orçamento (dataUrl, até 12 MB). */
import type { NextRequest } from "next/server";
import { z } from "zod";

import { ok, fail } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { auditarViva } from "@/lib/viva/auditoria";
import { guardarImagem, ImagemRecusada } from "@/lib/viva/precifica/dados";
import { entrarNaRota, lerCorpo } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

const corpo = z.object({
  dataUrl: z.string().max(18_000_000),
  name: z.string().max(200).optional(),
  /** Só na importação da pasta do app de PC: manter o id que o documento já cita. */
  id: z.string().regex(/^[a-z0-9]{8,40}$/i).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "agent", true);
  if (!e.ok) return e.response;
  const c = await lerCorpo(req, corpo, e.requestId);
  if (!c.ok) return c.response;
  try {
    const img = await guardarImagem(
      e.db,
      e.organizationId,
      c.dados.dataUrl,
      c.dados.name,
      "/api/v1/viva/precifica",
      c.dados.id,
    );
    auditarViva({
      acao: "viva.precifica_imagem",
      organizationId: e.organizationId,
      actorUserId: e.userId,
      recurso: "viva_precifica_imagem",
      recursoId: img.id,
      requestId: e.requestId,
    });
    return ok(img, { requestId: e.requestId, status: 201 });
  } catch (err) {
    if (err instanceof ImagemRecusada) {
      const codigo = err.status === 413 ? "payload_too_large" : err.status === 409 ? "conflict" : "validation_failed";
      return fail(codigo, err.message, err.status, {
        requestId: e.requestId,
      });
    }
    return fail("internal_error", err instanceof Error ? err.message : "erro", 500, { requestId: e.requestId });
  }
}
