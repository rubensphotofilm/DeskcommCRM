/**
 * VIVA — GET    /api/v1/viva/roadmaps/:id — o roadmap montado (visão da equipe) e os últimos avisos.
 *        PATCH  /api/v1/viva/roadmaps/:id — avisos, destinatários, título, meta, trocar o link (agent+).
 *        DELETE /api/v1/viva/roadmaps/:id — apaga SÓ o roadmap; as tarefas do negócio ficam (manager+).
 */
import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";

import { ok, fail, noContent } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { auditarViva } from "@/lib/viva/auditoria";
import { lerMoldes, lerRoadmapPorId, montarVisao } from "@/lib/viva/roadmap/dados";
import { COLUNAS_DO_ROADMAP, editarRoadmapSchema } from "@/lib/viva/roadmap/schemas";
import { entrarNaRota, lerCorpo, UUID } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx): Promise<Response> {
  const e = await entrarNaRota(req, "viewer", false);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail("not_found", "Roadmap não encontrado.", 404, { requestId: e.requestId });
  const r = await lerRoadmapPorId(e.db, e.organizationId, id);
  if (!r) return fail("not_found", "Roadmap não encontrado.", 404, { requestId: e.requestId });

  const [visao, moldes, avisos] = await Promise.all([
    montarVisao(e.db, r, { paraCliente: false }),
    lerMoldes(e.db, e.organizationId),
    e.db
      .from("viva_roadmap_avisos")
      .select("id, task_id, motivo, canal, destino, status, detalhe, created_at")
      .eq("organization_id", e.organizationId)
      .eq("roadmap_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const fases = moldes.flatMap((m) => m.fases).filter((f, i, a) => a.findIndex((x) => x.id === f.id) === i);
  return ok({ ...visao, fases_disponiveis: fases, avisos: avisos.data ?? [] }, { requestId: e.requestId });
}

export async function PATCH(req: NextRequest, ctx: Ctx): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "agent", true);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail("not_found", "Roadmap não encontrado.", 404, { requestId: e.requestId });
  const c = await lerCorpo(req, editarRoadmapSchema, e.requestId);
  if (!c.ok) return c.response;

  const { novo_link, ...resto } = c.dados;
  const mudancas: Record<string, unknown> = { ...resto };
  if (novo_link) mudancas.token = randomBytes(18).toString("hex");
  if (Object.keys(mudancas).length === 0) {
    return fail("validation_failed", "Nada para mudar.", 422, { requestId: e.requestId });
  }

  const { data, error } = await e.db
    .from("viva_roadmaps")
    .update(mudancas)
    .eq("organization_id", e.organizationId)
    .eq("id", id)
    .select(COLUNAS_DO_ROADMAP)
    .maybeSingle();
  if (error) return fail("internal_error", error.message, 500, { requestId: e.requestId });
  if (!data) return fail("not_found", "Roadmap não encontrado.", 404, { requestId: e.requestId });

  auditarViva({
    acao: "viva.roadmap_editado",
    organizationId: e.organizationId,
    actorUserId: e.userId,
    recurso: "viva_roadmap",
    recursoId: id,
    requestId: e.requestId,
    metadata: { campos: Object.keys(c.dados) },
  });
  return ok(data, { requestId: e.requestId });
}

export async function DELETE(req: NextRequest, ctx: Ctx): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "manager", true);
  if (!e.ok) return e.response;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail("not_found", "Roadmap não encontrado.", 404, { requestId: e.requestId });
  const { data, error } = await e.db
    .from("viva_roadmaps")
    .delete()
    .eq("organization_id", e.organizationId)
    .eq("id", id)
    .select("id");
  if (error) return fail("internal_error", error.message, 500, { requestId: e.requestId });
  if (!data || data.length === 0) return fail("not_found", "Roadmap não encontrado.", 404, { requestId: e.requestId });
  auditarViva({
    acao: "viva.roadmap_apagado",
    organizationId: e.organizationId,
    actorUserId: e.userId,
    recurso: "viva_roadmap",
    recursoId: id,
    requestId: e.requestId,
  });
  return noContent(e.requestId);
}
