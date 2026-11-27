/**
 * VIVA — GET/PUT /api/v1/viva/precifica/data — o documento do Precifica
 * (orçamentos, contratos, clientes, catálogo, câmbio) da organização da sessão.
 */
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { auditarViva } from "@/lib/viva/auditoria";
import { gravarDocumento, lerDocumento } from "@/lib/viva/precifica/dados";
import { entrarNaRota } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

const TETO = 50_000_000;

export async function GET(req: NextRequest): Promise<Response> {
  const e = await entrarNaRota(req, "viewer", false);
  if (!e.ok) return e.response;
  try {
    return ok(await lerDocumento(e.db, e.organizationId), { requestId: e.requestId });
  } catch (err) {
    return fail("internal_error", err instanceof Error ? err.message : "erro", 500, { requestId: e.requestId });
  }
}

export async function PUT(req: NextRequest): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "agent", true);
  if (!e.ok) return e.response;
  const texto = await req.text();
  if (texto.length > TETO) return fail("payload_too_large", "Dados acima de 50 MB.", 413, { requestId: e.requestId });
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return fail("validation_failed", "JSON inválido.", 422, { requestId: e.requestId });
  }
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    return fail("validation_failed", "O documento precisa ser um objeto.", 422, { requestId: e.requestId });
  }
  try {
    const { revisao } = await gravarDocumento(e.db, e.organizationId, dados, e.userId);
    auditarViva({
      acao: "viva.precifica_gravado",
      organizationId: e.organizationId,
      actorUserId: e.userId,
      recurso: "viva_precifica",
      recursoId: e.organizationId,
      requestId: e.requestId,
      metadata: { revisao, bytes: texto.length },
    });
    return ok({ ok: true, revisao }, { requestId: e.requestId });
  } catch (err) {
    return fail("internal_error", err instanceof Error ? err.message : "erro", 500, { requestId: e.requestId });
  }
}
