/**
 * VIVA — GET /api/v1/viva/moldes — os Planos de tarefa da organização, cada um
 * com o molde do roadmap (fases e o que o cliente vê). Plano sem molde vem com
 * `molde: null`. Os planos são LIDOS de `settings.task_plans`, nunca escritos.
 */
import type { NextRequest } from "next/server";

import { ok } from "@/lib/api/wrappers";
import { lerMoldes, lerOrganizacao } from "@/lib/viva/roadmap/dados";
import { entrarNaRota } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const e = await entrarNaRota(req, "viewer", false);
  if (!e.ok) return e.response;
  const [org, moldes] = await Promise.all([lerOrganizacao(e.db, e.organizationId), lerMoldes(e.db, e.organizationId)]);
  const porPlano = new Map(moldes.map((m) => [m.plano_id, m]));
  return ok(
    org.planos.map((p) => ({
      plano: {
        id: p.id,
        nome: p.nome,
        descricao: p.descricao,
        passos: p.passos.map((s, i) => ({ passo: s.ordem ?? i + 1, titulo: s.titulo })),
      },
      molde: porPlano.get(p.id) ?? null,
    })),
    { requestId: e.requestId },
  );
}
