/**
 * VIVA — GET /api/v1/viva/negocios?busca= — negócios para escolher ao criar um
 * roadmap ou um orçamento (título ou nome do contato). Só leitura.
 */
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { nomeDoContato } from "@/lib/contacts/rotulo-do-contato";
import { entrarNaRota } from "@/lib/viva/rota";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const e = await entrarNaRota(req, "viewer", false);
  if (!e.ok) return e.response;
  const busca = (req.nextUrl.searchParams.get("busca") ?? "").trim().slice(0, 80).replace(/[%,()]/g, " ");
  let q = e.db
    .from("crm_leads")
    .select("id, title, status, value_cents, currency, updated_at, contact:contacts(id, name, display_name)")
    .eq("organization_id", e.organizationId)
    .neq("status", "lost")
    .order("updated_at", { ascending: false })
    .limit(25);
  if (busca) q = q.ilike("title", `%${busca}%`);
  const { data, error } = await q;
  if (error) return fail("internal_error", error.message, 500, { requestId: e.requestId });
  return ok(
    (data ?? []).map((l) => {
      const x = l as unknown as {
        id: string;
        title: string;
        status: string;
        contact: { id: string; name: string | null; display_name: string | null } | null;
      };
      return {
        id: x.id,
        title: x.title,
        status: x.status,
        contato: x.contact ? { id: x.contact.id, nome: nomeDoContato(x.contact) ?? "" } : null,
      };
    }),
    { requestId: e.requestId },
  );
}
