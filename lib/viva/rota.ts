/**
 * VIVA — o começo comum das rotas da Viva: sessão (ou token), papel mínimo,
 * corpo validado. A organização vem SEMPRE da autenticação, nunca do corpo.
 */
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import type { z } from "zod";

import { resolveAuthDual } from "@/lib/api/auth-dual";
import { fail } from "@/lib/api/wrappers";
import type { Role } from "@/lib/auth/types";
import { createAdminClient } from "@/lib/supabase/admin";

export async function entrarNaRota(req: NextRequest, papel: Role, escrita: boolean) {
  const requestId = randomUUID();
  const authz = await resolveAuthDual(req, {
    requestId,
    resource: "viva",
    role: papel,
    scope: escrita ? "mcp:write" : "mcp:read",
  });
  if (!authz.ok) return { ok: false as const, response: authz.response };
  return {
    ok: true as const,
    requestId,
    organizationId: authz.organizationId,
    userId: authz.actor.type === "user" ? authz.actor.id : null,
    db: createAdminClient(),
  };
}

export async function lerCorpo<S extends z.ZodTypeAny>(
  req: NextRequest,
  schema: S,
  requestId: string,
): Promise<{ ok: true; dados: z.infer<S> } | { ok: false; response: Response }> {
  const corpo = await req.json().catch(() => null);
  const r = schema.safeParse(corpo);
  if (!r.success) {
    return {
      ok: false,
      response: fail("validation_failed", "Dados inválidos.", 422, {
        requestId,
        details: Object.fromEntries(r.error.issues.map((i) => [i.path.map(String).join(".") || "raiz", i.message])),
      }),
    };
  }
  return { ok: true, dados: r.data };
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
