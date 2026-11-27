/**
 * VIVA — PUT /api/v1/viva/moldes/:planoId — grava como o plano aparece no roadmap (manager+).
 * O plano em si (passos, prazos) continua sendo editado em Tarefas › Planos de tarefa.
 */
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { auditarViva } from "@/lib/viva/auditoria";
import { lerOrganizacao } from "@/lib/viva/roadmap/dados";
import { moldeSchema } from "@/lib/viva/roadmap/schemas";
import { entrarNaRota, lerCorpo } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ planoId: string }> };

export async function PUT(req: NextRequest, ctx: Ctx): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "manager", true);
  if (!e.ok) return e.response;
  const { planoId } = await ctx.params;
  const org = await lerOrganizacao(e.db, e.organizationId);
  if (!org.planos.some((p) => p.id === planoId)) {
    return fail("not_found", "Plano de tarefa não encontrado.", 404, { requestId: e.requestId });
  }
  const c = await lerCorpo(req, moldeSchema, e.requestId);
  if (!c.ok) return c.response;

  const { data, error } = await e.db
    .from("viva_roadmap_moldes")
    .upsert(
      { organization_id: e.organizationId, plano_id: planoId, fases: c.dados.fases, passos: c.dados.passos },
      { onConflict: "organization_id,plano_id" },
    )
    .select("plano_id, fases, passos")
    .single();
  if (error) return fail("internal_error", error.message, 500, { requestId: e.requestId });

  auditarViva({
    acao: "viva.molde_gravado",
    organizationId: e.organizationId,
    actorUserId: e.userId,
    recurso: "viva_roadmap_molde",
    recursoId: planoId,
    requestId: e.requestId,
    metadata: { fases: c.dados.fases.length, passos: c.dados.passos.length },
  });
  return ok(data, { requestId: e.requestId });
}
