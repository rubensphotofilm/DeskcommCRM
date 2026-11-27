/**
 * VIVA — leitura do roadmap no banco. Só LÊ as tabelas do CRM (`crm_tasks`,
 * `crm_leads`, `contacts`, `organizations`); escreve apenas nas tabelas `viva_`.
 *
 * Quem chama passa o client e o `organization_id` de fonte confiável (sessão,
 * token do link ou cron). Toda consulta filtra a organização à mão, porque o
 * admin client passa por cima da RLS.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { nomeDoContato } from "@/lib/contacts/rotulo-do-contato";
import { lePlanosDoSettings, type PlanoDeTarefas } from "@/lib/tarefas/plano";

import { linkDoCliente } from "../config";
import {
  dataNoFuso,
  montarRoadmap,
  type AjusteDaTarefa,
  type MoldeDoPlano,
  type RoadmapMontado,
  type TarefaDoRoadmap,
} from "./montar";
import { COLUNAS_DO_ROADMAP, type LinhaDoRoadmap } from "./schemas";

export interface NegocioDoRoadmap {
  id: string;
  title: string;
  status: string;
  contato: { id: string; nome: string; email: string | null; telefone: string | null } | null;
}

export interface VisaoDoRoadmap {
  roadmap: LinhaDoRoadmap;
  negocio: NegocioDoRoadmap | null;
  montado: RoadmapMontado;
  link: string;
  fuso: string;
  hoje: string;
  empresa: string;
}

export async function lerOrganizacao(db: SupabaseClient, organizationId: string) {
  const { data } = await db
    .from("organizations")
    .select("id, display_name, timezone, settings")
    .eq("id", organizationId)
    .maybeSingle();
  const o = data as { display_name?: string; timezone?: string; settings?: unknown } | null;
  const nomeDaEmpresa = o ? o.display_name : undefined;
  return {
    nome: nomeDaEmpresa || "",
    fuso: (o?.timezone ?? "").trim() || "America/Sao_Paulo",
    planos: lePlanosDoSettings(o?.settings) as PlanoDeTarefas[],
  };
}

export async function lerMoldes(db: SupabaseClient, organizationId: string): Promise<MoldeDoPlano[]> {
  const { data, error } = await db
    .from("viva_roadmap_moldes")
    .select("plano_id, fases, passos")
    .eq("organization_id", organizationId);
  if (error) throw new Error(error.message);
  return (data ?? []) as MoldeDoPlano[];
}

export async function lerTarefasDoNegocio(
  db: SupabaseClient,
  organizationId: string,
  leadId: string,
): Promise<TarefaDoRoadmap[]> {
  const { data, error } = await db
    .from("crm_tasks")
    .select("id, title, due_date, status, plan_id, plan_step, updated_at")
    .eq("organization_id", organizationId)
    .eq("lead_id", leadId)
    .order("due_date", { ascending: true, nullsFirst: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as TarefaDoRoadmap[];
}

export async function lerAjustes(
  db: SupabaseClient,
  organizationId: string,
  taskIds: string[],
): Promise<AjusteDaTarefa[]> {
  if (taskIds.length === 0) return [];
  const { data, error } = await db
    .from("viva_roadmap_tarefas")
    .select("task_id, visivel, titulo_cliente, fase_id, entrega")
    .eq("organization_id", organizationId)
    .in("task_id", taskIds);
  if (error) throw new Error(error.message);
  return (data ?? []) as AjusteDaTarefa[];
}

export async function lerNegocio(
  db: SupabaseClient,
  organizationId: string,
  leadId: string,
): Promise<NegocioDoRoadmap | null> {
  const { data } = await db
    .from("crm_leads")
    .select("id, title, status, contact:contacts(id, name, display_name, email, phone_number)")
    .eq("organization_id", organizationId)
    .eq("id", leadId)
    .maybeSingle();
  if (!data) return null;
  const l = data as unknown as {
    id: string;
    title: string;
    status: string;
    contact: { id: string; name: string | null; display_name: string | null; email: string | null; phone_number: string | null } | null;
  };
  return {
    id: l.id,
    title: l.title,
    status: l.status,
    contato: l.contact
      ? {
          id: l.contact.id,
          nome: nomeDoContato(l.contact) ?? "",
          email: l.contact.email,
          telefone: l.contact.phone_number,
        }
      : null,
  };
}

export async function lerRoadmapPorId(
  db: SupabaseClient,
  organizationId: string,
  id: string,
): Promise<LinhaDoRoadmap | null> {
  const { data } = await db
    .from("viva_roadmaps")
    .select(COLUNAS_DO_ROADMAP)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  return (data as LinhaDoRoadmap | null) ?? null;
}

/** Só para o link público: o token é a única credencial, e o roadmap precisa estar ativo. */
export async function lerRoadmapPorToken(db: SupabaseClient, token: string): Promise<LinhaDoRoadmap | null> {
  if (!/^[0-9a-f]{36}$/.test(token)) return null;
  const { data } = await db
    .from("viva_roadmaps")
    .select(COLUNAS_DO_ROADMAP)
    .eq("token", token)
    .eq("ativo", true)
    .maybeSingle();
  return (data as LinhaDoRoadmap | null) ?? null;
}

export async function montarVisao(
  db: SupabaseClient,
  roadmap: LinhaDoRoadmap,
  opcoes: { paraCliente: boolean; agora?: Date },
): Promise<VisaoDoRoadmap> {
  const org = roadmap.organization_id;
  const [organizacao, moldes, tarefas, negocio] = await Promise.all([
    lerOrganizacao(db, org),
    lerMoldes(db, org),
    lerTarefasDoNegocio(db, org, roadmap.lead_id),
    lerNegocio(db, org, roadmap.lead_id),
  ]);
  const ajustes = await lerAjustes(
    db,
    org,
    tarefas.map((t) => t.id),
  );
  const hoje = dataNoFuso(opcoes.agora ?? new Date(), organizacao.fuso);
  const montado = montarRoadmap({
    tarefas,
    moldes,
    ajustes,
    hoje,
    fuso: organizacao.fuso,
    metaEntregas: roadmap.meta_entregas,
    paraCliente: opcoes.paraCliente,
  });
  return {
    roadmap,
    negocio,
    montado,
    link: linkDoCliente(roadmap.token),
    fuso: organizacao.fuso,
    hoje,
    empresa: organizacao.nome,
  };
}

export function tituloDoProjeto(v: Pick<VisaoDoRoadmap, "roadmap" | "negocio">): string {
  return (v.roadmap.titulo ?? "").trim() || v.negocio?.title || "Projeto";
}
