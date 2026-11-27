/**
 * VIVA — cron dos avisos do roadmap (e-mail e WhatsApp para o cliente).
 *
 * Roda a cada 2 minutos pelo scheduler (`docker/scheduler/entrypoint.sh`). Sem
 * roadmap ativo, sai sem tocar em nada. Idempotente pela chave de cada aviso.
 */
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { autorizaCron } from "@/lib/auth/cron-auth";
import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { rodadaDoVigia } from "@/lib/viva/roadmap/vigia";

export const dynamic = "force-dynamic";

async function handle(req: NextRequest): Promise<Response> {
  const requestId = randomUUID();
  if (!autorizaCron(req)) return fail("forbidden", "Cron secret missing or invalid.", 403, { requestId });
  try {
    const r = await rodadaDoVigia(createAdminClient());
    return ok(r, { requestId });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Tabela da Viva ainda não aplicada neste banco: não é erro do CRM.
    if (/viva_roadmaps/.test(msg) && /does not exist|schema cache/i.test(msg)) {
      return ok({ roadmaps: 0, enviados: 0, falhas: 0, simulados: 0, aviso: "tabelas da Viva ausentes" }, { requestId });
    }
    logger.error("[viva-avisos] rodada falhou", { erro: msg, requestId });
    return fail("internal_error", "Falha na rodada de avisos.", 500, { requestId });
  }
}

export const GET = handle;
export const POST = handle;
