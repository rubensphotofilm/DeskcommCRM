/**
 * VIVA — GET  /api/v1/viva/roadmaps  — os roadmaps da organização, com o andamento.
 *        POST /api/v1/viva/roadmaps  — cria o roadmap de um negócio (agent+).
 *
 * Criar com `plano_id` APLICA o Plano de tarefa ao negócio pelo mesmo caminho
 * que a automação do CRM usa (`aplicarPlanoDeTarefas`): mesma idempotência, mesma
 * marca na linha do tempo. Plano já aplicado não duplica tarefa nenhuma.
 */
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { portaDaAplicacao } from "@/lib/db";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { aplicarPlanoDeTarefas } from "@/lib/tarefas/plano";
import { auditarViva } from "@/lib/viva/auditoria";
import { lerOrganizacao, montarVisao, tituloDoProjeto } from "@/lib/viva/roadmap/dados";
import { COLUNAS_DO_ROADMAP, criarRoadmapSchema, type LinhaDoRoadmap } from "@/lib/viva/roadmap/schemas";
import { entrarNaRota, lerCorpo } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

const RECUSA_DO_PLANO: Record<string, string> = {
  plano_nao_encontrado: "Esse plano de tarefa não existe mais.",
  sem_dono: "O plano atribui tarefas ao dono do negócio, e este negócio não tem dono. Defina um responsável no card.",
  titulo_vazio: "Um passo do plano está sem título.",
  sem_alvo: "Escolha um negócio.",
  falha: "Não foi possível aplicar o plano agora.",
};

export async function GET(req: NextRequest): Promise<Response> {
  const e = await entrarNaRota(req, "viewer", false);
  if (!e.ok) return e.response;
  const { data, error } = await e.db
    .from("viva_roadmaps")
    .select(COLUNAS_DO_ROADMAP)
    .eq("organization_id", e.organizationId)
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error) return fail("internal_error", error.message, 500, { requestId: e.requestId });

  const lista = [];
  for (const r of (data ?? []) as LinhaDoRoadmap[]) {
    const v = await montarVisao(e.db, r, { paraCliente: false });
    lista.push({
      id: r.id,
      titulo: tituloDoProjeto(v),
      ativo: r.ativo,
      lead_id: r.lead_id,
      negocio: v.negocio ? { id: v.negocio.id, title: v.negocio.title, status: v.negocio.status } : null,
      contato: v.negocio?.contato?.nome ?? null,
      feitos: v.montado.feitos,
      total: v.montado.total,
      percentual: v.montado.percentual,
      proximo: v.montado.proximo ? { titulo: v.montado.proximo.tituloInterno, prazo: v.montado.proximo.prazo, atrasado: v.montado.proximo.atrasado } : null,
      atrasados: [...v.montado.fases.flatMap((f) => f.passos), ...v.montado.semFase].filter((p) => p.atrasado).length,
      entregas: v.montado.entregasDoMes,
      updated_at: r.updated_at,
    });
  }
  return ok(lista, { requestId: e.requestId });
}

export async function POST(req: NextRequest): Promise<Response> {
  const negado = await requireSupportWrite();
  if (negado) return negado;
  const e = await entrarNaRota(req, "agent", true);
  if (!e.ok) return e.response;
  const c = await lerCorpo(req, criarRoadmapSchema, e.requestId);
  if (!c.ok) return c.response;
  const { lead_id, plano_id, titulo, meta_entregas } = c.dados;

  const { data: lead } = await e.db
    .from("crm_leads")
    .select("id")
    .eq("organization_id", e.organizationId)
    .eq("id", lead_id)
    .maybeSingle();
  if (!lead) return fail("not_found", "Negócio não encontrado.", 404, { requestId: e.requestId });

  const { data: existente } = await e.db
    .from("viva_roadmaps")
    .select("id")
    .eq("organization_id", e.organizationId)
    .eq("lead_id", lead_id)
    .maybeSingle();
  if (existente) {
    return fail("conflict", "Este negócio já tem um roadmap.", 409, {
      requestId: e.requestId,
      details: { id: (existente as { id: string }).id },
    });
  }

  let tarefasCriadas = 0;
  if (plano_id) {
    const org = await lerOrganizacao(e.db, e.organizationId);
    if (!org.planos.some((p) => p.id === plano_id)) {
      return fail("not_found", RECUSA_DO_PLANO.plano_nao_encontrado!, 404, { requestId: e.requestId });
    }
    const r = await aplicarPlanoDeTarefas(portaDaAplicacao(), {
      organizationId: e.organizationId,
      leadId: lead_id,
      planoId: plano_id,
      origem: "viva:roadmap",
      requestId: e.requestId,
    });
    if (!r.ok) {
      return fail("plan_refused", RECUSA_DO_PLANO[r.codigo] ?? RECUSA_DO_PLANO.falha!, 422, {
        requestId: e.requestId,
        details: { codigo: r.codigo },
      });
    }
    tarefasCriadas = r.tarefa_ids.length;
  }

  const { data: criado, error } = await e.db
    .from("viva_roadmaps")
    .insert({
      organization_id: e.organizationId,
      lead_id,
      plano_id,
      titulo,
      meta_entregas,
      created_by: e.userId,
    })
    .select(COLUNAS_DO_ROADMAP)
    .single();
  if (error) return fail("internal_error", error.message, 500, { requestId: e.requestId });

  const linha = criado as LinhaDoRoadmap;
  auditarViva({
    acao: "viva.roadmap_criado",
    organizationId: e.organizationId,
    actorUserId: e.userId,
    recurso: "viva_roadmap",
    recursoId: linha.id,
    requestId: e.requestId,
    metadata: { lead_id, plano_id, tarefas_criadas: tarefasCriadas },
  });
  return ok({ id: linha.id, tarefas_criadas: tarefasCriadas }, { requestId: e.requestId, status: 201 });
}
