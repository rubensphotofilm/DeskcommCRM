/**
 * VIVA — a rodada do vigia: percorre os roadmaps ativos, descobre o que mudou
 * nas tarefas e entrega os avisos. Chamada pelo cron `viva-avisos`.
 *
 * Não há gatilho nas tabelas do CRM: o vigia LÊ `crm_tasks` a cada rodada. É
 * o preço de não tocar no núcleo, e é barato (um negócio por roadmap ativo).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "@/lib/logger";
import { idsDeOrgsParadas } from "@/lib/organizacao/operante";

import { planejarAvisos, semRepetidos, type Destinatario } from "./avisos";
import { montarVisao, tituloDoProjeto } from "./dados";
import { entregarAviso, type DesfechoDoEnvio } from "./enviar";
import { COLUNAS_DO_ROADMAP, type LinhaDoRoadmap } from "./schemas";

export interface ResultadoDaRodada {
  roadmaps: number;
  enviados: number;
  falhas: number;
  simulados: number;
}

export function destinatariosDoRoadmap(
  roadmap: LinhaDoRoadmap,
  contato: { nome: string; email: string | null; telefone: string | null } | null,
): Destinatario[] {
  const lista: Destinatario[] = [];
  if (roadmap.avisar_contato && contato) lista.push(contato);
  for (const d of roadmap.destinatarios ?? []) lista.push({ nome: d.nome ?? "", email: d.email ?? null, telefone: d.telefone ?? null });
  return semRepetidos(lista);
}

export async function rodadaDoVigia(db: SupabaseClient, agora = new Date()): Promise<ResultadoDaRodada> {
  const { data, error } = await db
    .from("viva_roadmaps")
    .select(COLUNAS_DO_ROADMAP)
    .eq("ativo", true)
    .order("updated_at", { ascending: false })
    .limit(300);
  if (error) throw new Error(error.message);

  // Organização suspensa ou cancelada não manda aviso para cliente nenhum.
  const paradas = new Set(await idsDeOrgsParadas(db));
  const r: ResultadoDaRodada = { roadmaps: 0, enviados: 0, falhas: 0, simulados: 0 };
  for (const roadmap of (data ?? []) as LinhaDoRoadmap[]) {
    if (paradas.has(roadmap.organization_id)) continue;
    if (!roadmap.avisar_email && !roadmap.avisar_whatsapp) continue;
    r.roadmaps++;
    try {
      const visao = await montarVisao(db, roadmap, { paraCliente: false, agora });
      const passos = [...visao.montado.fases.flatMap((f) => f.passos), ...visao.montado.semFase];
      const planejados = planejarAvisos({
        roadmapId: roadmap.id,
        criadoEm: roadmap.created_at,
        passos,
        hoje: visao.hoje,
        agora,
        lembrarDias: roadmap.lembrar_dias,
        email: roadmap.avisar_email,
        whatsapp: roadmap.avisar_whatsapp,
        destinatarios: destinatariosDoRoadmap(roadmap, visao.negocio?.contato ?? null),
      });
      for (const a of planejados) {
        const d: DesfechoDoEnvio = await entregarAviso(
          db,
          {
            organizationId: roadmap.organization_id,
            roadmapId: roadmap.id,
            projeto: tituloDoProjeto(visao),
            empresa: visao.empresa,
            link: visao.link,
            fuso: visao.fuso,
            agora,
          },
          a,
        );
        if (d === "enviado") r.enviados++;
        else if (d === "falhou") r.falhas++;
        else if (d === "simulado") r.simulados++;
      }
    } catch (e) {
      r.falhas++;
      logger.error("[viva] rodada do roadmap falhou", {
        roadmapId: roadmap.id,
        erro: e instanceof Error ? e.message : String(e),
      });
    }
  }
  return r;
}
