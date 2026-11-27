/**
 * VIVA — o documento do Precifica no banco: uma linha por organização em
 * `viva_precifica`, com a cópia do dia em `viva_precifica_backups` (30 dias) e
 * as imagens em `viva_precifica_imagens`. Escreve só nas tabelas `viva_`.
 *
 * O admin client passa por cima da RLS: toda consulta filtra a organização à
 * mão, e a organização vem da sessão (nunca do corpo).
 */
import { randomBytes } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

const DIAS_DE_BACKUP = 30;

export async function lerDocumento(db: SupabaseClient, organizationId: string): Promise<unknown | null> {
  const { data, error } = await db
    .from("viva_precifica")
    .select("dados")
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return (data as { dados: unknown }).dados;
  return null;
}

/**
 * Grava o documento. Antes, guarda a versão que estava no banco como cópia do
 * dia (só a primeira gravação de cada dia copia) e apaga as cópias além de 30.
 */
export async function gravarDocumento(
  db: SupabaseClient,
  organizationId: string,
  dados: unknown,
  userId: string | null,
): Promise<{ revisao: number }> {
  const { data: atual, error: erroAtual } = await db
    .from("viva_precifica")
    .select("dados, revisao")
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (erroAtual) throw new Error(erroAtual.message);
  const antes = atual as { dados: unknown; revisao: number } | null;

  if (antes) {
    const dia = new Date().toISOString().slice(0, 10);
    const { error: erroCopia } = await db
      .from("viva_precifica_backups")
      .upsert(
        { organization_id: organizationId, dia, dados: antes.dados, revisao: antes.revisao },
        { onConflict: "organization_id,dia", ignoreDuplicates: true },
      );
    if (erroCopia) throw new Error(erroCopia.message);
    const { data: dias } = await db
      .from("viva_precifica_backups")
      .select("dia")
      .eq("organization_id", organizationId)
      .order("dia", { ascending: false })
      .range(DIAS_DE_BACKUP, DIAS_DE_BACKUP + 50);
    const velhos = ((dias ?? []) as Array<{ dia: string }>).map((d) => d.dia);
    if (velhos.length) {
      await db.from("viva_precifica_backups").delete().eq("organization_id", organizationId).in("dia", velhos);
    }
  }

  const revisao = (antes?.revisao ?? 0) + 1;
  const { error } = await db
    .from("viva_precifica")
    .upsert(
      { organization_id: organizationId, dados, revisao, updated_by: userId },
      { onConflict: "organization_id" },
    );
  if (error) throw new Error(error.message);
  return { revisao };
}

// ── imagens ──────────────────────────────────────────────────────────────────
export const TETO_DA_IMAGEM = 12 * 1024 * 1024;

const novoId = () => randomBytes(6).toString("hex") + Date.now().toString(36).slice(-4);

export class ImagemRecusada extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * Guarda uma imagem. `idPedido` serve à importação da pasta do app de PC: a
 * imagem mantém o id que o documento já cita (`img:<id>`). Se esse id já existe
 * na organização, devolve o que está lá (importar duas vezes não duplica).
 */
export async function guardarImagem(
  db: SupabaseClient,
  organizationId: string,
  dataUrl: string,
  nome: string | undefined,
  baseDaRota: string,
  idPedido?: string,
) {
  const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i.exec(dataUrl || "");
  if (!m) throw new ImagemRecusada("imagem inválida", 422);
  const base64 = m[2]!;
  const bytes = Buffer.byteLength(base64, "base64");
  if (bytes > TETO_DA_IMAGEM) throw new ImagemRecusada("imagem acima de 12 MB", 413);
  const ext = m[1]!.toLowerCase() === "jpeg" ? "jpg" : m[1]!.toLowerCase();
  const tipo = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  const id = idPedido ? idPedido.toLowerCase() : novoId();
  if (idPedido && !/^[a-z0-9]{8,40}$/.test(id)) throw new ImagemRecusada("id de imagem inválido", 422);
  const { error } = await db
    .from("viva_precifica_imagens")
    .insert({ id, organization_id: organizationId, nome: (nome || `imagem.${ext}`).slice(0, 200), tipo, base64, bytes });
  if (error) {
    if ((error as { code?: string }).code === "23505" && idPedido) {
      // Já existe: só vale se for DESTA organização (o id é chave global).
      const { data: dona } = await db
        .from("viva_precifica_imagens")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("id", id)
        .maybeSingle();
      if (!dona) throw new ImagemRecusada("esse id de imagem já está em uso", 409);
    } else {
      throw new Error(error.message);
    }
  }
  return {
    id,
    name: nome || `imagem.${ext}`,
    thumb: dataUrl.length < 400_000 ? dataUrl : `${baseDaRota}/images/${id}`,
  };
}

export async function lerImagem(
  db: SupabaseClient,
  organizationId: string,
  id: string,
): Promise<{ tipo: string; corpo: Buffer } | null> {
  if (!/^[a-z0-9]{8,40}$/i.test(id)) return null;
  const { data } = await db
    .from("viva_precifica_imagens")
    .select("tipo, base64")
    .eq("organization_id", organizationId)
    .eq("id", id.toLowerCase())
    .maybeSingle();
  if (!data) return null;
  const d = data as { tipo: string; base64: string };
  return { tipo: d.tipo, corpo: Buffer.from(d.base64, "base64") };
}
