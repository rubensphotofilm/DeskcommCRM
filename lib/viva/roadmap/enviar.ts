/**
 * VIVA — entrega dos avisos do roadmap: e-mail pela Resend e WhatsApp pelo
 * número já conectado no CRM (pela API pública `/api/v1/messages`, com o token
 * `dsk_` da organização). Usar a API pública, e não o handler interno de envio,
 * é de propósito: ela é o contrato estável do CRM e passa por todas as guardas
 * dele (opt-out, janela, ritmo do número), que esta camada não reescreve.
 *
 * Canal sem chave configurada = `simulado`: o aviso fica no histórico, sem sair.
 */
import { createHash } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "@/lib/logger";

import { configDaViva } from "../config";
import { horaDeSilencio, textoDoAviso, type AvisoPlanejado } from "./avisos";

/**
 * O `Idempotency-Key` do aviso: um UUID DERIVADO da chave do aviso (formato v5,
 * SHA-1), e não aleatório. De propósito: se o envio saiu mas a resposta se
 * perdeu, a rodada seguinte repete a MESMA chave e a Resend/o CRM não mandam de novo.
 */
export function uuidDoAviso(chave: string): string {
  const h = createHash("sha1").update(`viva-aviso:${chave}`).digest();
  h[6] = (h[6]! & 0x0f) | 0x50;
  h[8] = (h[8]! & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

export function htmlDoEmail(corpo: string, link: string, empresa: string): string {
  const texto = esc(corpo).replace(/\*(.+?)\*/g, "<b>$1</b>");
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;color:#18181b">
<p style="font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#71717a;margin:0 0 12px">${esc(empresa)}</p>
<p style="font-size:16px;line-height:1.5">${texto}</p>
<p style="margin:24px 0"><a href="${esc(link)}" style="background:#18181b;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-size:14px">Acompanhar o projeto</a></p>
<hr style="border:0;border-top:1px solid #e4e4e7;margin:24px 0"><p style="font-size:12px;color:#71717a">Aviso automático de ${esc(empresa)}.</p></div>`;
}

async function mandarEmail(para: string, assunto: string, html: string, chave: string): Promise<void> {
  const c = configDaViva();
  const idempotencia = uuidDoAviso(chave);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${c.resendKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencia,
    },
    body: JSON.stringify({
      from: c.emailDe,
      to: [para],
      subject: assunto,
      html,
      ...(c.emailResponderPara ? { reply_to: c.emailResponderPara } : {}),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

async function mandarWhatsapp(telefone: string, texto: string, chave: string): Promise<void> {
  const c = configDaViva();
  const idempotencia = uuidDoAviso(chave);
  const r = await fetch(`${c.crmUrlInterna}/api/v1/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${c.crmToken}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencia,
    },
    body: JSON.stringify({ phone_number: telefone, body: texto }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`CRM ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

export type DesfechoDoEnvio = "enviado" | "falhou" | "simulado" | "ja_enviado" | "silencio";

export interface ContextoDoEnvio {
  organizationId: string;
  roadmapId: string;
  projeto: string;
  empresa: string;
  link: string;
  fuso: string;
  agora: Date;
}

/**
 * Entrega um aviso e grava o desfecho. A chave única no banco é o que impede o
 * duplicado: o registro é feito ANTES do envio (reserva); se a reserva colidir,
 * outro processo já cuidou dele.
 */
export async function entregarAviso(
  db: SupabaseClient,
  ctx: ContextoDoEnvio,
  a: AvisoPlanejado,
  opcoes: { manual?: boolean } = {},
): Promise<DesfechoDoEnvio> {
  if (a.canal === "whatsapp" && !opcoes.manual && horaDeSilencio(ctx.agora, ctx.fuso)) return "silencio";

  const c = configDaViva();
  const configurado = a.canal === "email" ? Boolean(c.resendKey) : Boolean(c.crmToken);
  const chave = opcoes.manual ? null : a.chave;

  const { data: reserva, error: erroDaReserva } = await db
    .from("viva_roadmap_avisos")
    .insert({
      organization_id: ctx.organizationId,
      roadmap_id: ctx.roadmapId,
      task_id: a.taskId,
      motivo: opcoes.manual ? "manual" : a.motivo,
      canal: a.canal,
      destino: a.destino,
      status: configurado ? "falhou" : "simulado",
      detalhe: configurado ? "em envio" : "canal não configurado",
      chave,
    })
    .select("id")
    .single();
  if (erroDaReserva) {
    if ((erroDaReserva as { code?: string }).code === "23505") return "ja_enviado";
    throw new Error(erroDaReserva.message);
  }
  if (!configurado) return "simulado";

  const { assunto, corpo } = textoDoAviso(a, ctx.projeto);
  try {
    if (a.canal === "email") {
      await mandarEmail(a.destino, assunto, htmlDoEmail(corpo, ctx.link, ctx.empresa), a.chave);
    } else {
      await mandarWhatsapp(a.destino, `${corpo}\n\nAcompanhe: ${ctx.link}`, a.chave);
    }
    await db
      .from("viva_roadmap_avisos")
      .update({ status: "enviado", detalhe: null })
      .eq("id", (reserva as { id: string }).id)
      .eq("organization_id", ctx.organizationId);
    return "enviado";
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logger.warn("[viva] aviso do roadmap falhou", { roadmapId: ctx.roadmapId, canal: a.canal, erro: msg });
    // A chave é solta para a próxima rodada tentar de novo.
    await db
      .from("viva_roadmap_avisos")
      .update({ status: "falhou", detalhe: msg.slice(0, 300), chave: null })
      .eq("id", (reserva as { id: string }).id)
      .eq("organization_id", ctx.organizationId);
    return "falhou";
  }
}
