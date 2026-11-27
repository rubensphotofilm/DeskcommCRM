/**
 * VIVA — PUT /api/v1/viva/tarefas/:taskId — ajuste de UMA tarefa no roadmap
 * (aparece para o cliente? com que nome? em que fase? conta como entrega?).
 * Grava em `viva_roadmap_tarefas`; a tarefa do CRM não é alterada.
 */
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { auditarViva } from "@/lib/viva/auditoria";
import { ajusteDaTarefaSchema } from "@/lib/viva/roadmap/schemas";
import { entrarNaRota, lerCorpo, UUID } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ taskId: string }> };

export async function PUT(req: NextRequest, ctx: Ctx): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "agent", true);
  if (!e.ok) return e.response;
  const { taskId } = await ctx.params;
  if (!UUID.test(taskId)) return fail("not_found", "Tarefa não encontrada.", 404, { requestId: e.requestId });
  const c = await lerCorpo(req, ajusteDaTarefaSchema, e.requestId);
  if (!c.ok) return c.response;

  const { data: tarefa } = await e.db
    .from("crm_tasks")
    .select("id")
    .eq("organization_id", e.organizationId)
    .eq("id", taskId)
    .maybeSingle();
  if (!tarefa) return fail("not_found", "Tarefa não encontrada.", 404, { requestId: e.requestId });

  const tudoNulo = Object.values(c.dados).every((v) => v === null || v === "");
  const q = tudoNulo
    ? e.db.from("viva_roadmap_tarefas").delete().eq("organization_id", e.organizationId).eq("task_id", taskId)
    : e.db
        .from("viva_roadmap_tarefas")
        .upsert({ task_id: taskId, organization_id: e.organizationId, ...c.dados }, { onConflict: "task_id" });
  const { error } = await q;
  if (error) return fail("internal_error", error.message, 500, { requestId: e.requestId });

  auditarViva({
    acao: "viva.tarefa_ajustada",
    organizationId: e.organizationId,
    actorUserId: e.userId,
    recurso: "crm_task",
    recursoId: taskId,
    requestId: e.requestId,
    metadata: { volta_ao_molde: tudoNulo },
  });
  return ok({ task_id: taskId, ...c.dados }, { requestId: e.requestId });
}
