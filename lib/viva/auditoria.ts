/**
 * VIVA — auditoria das ações da camada da Viva.
 *
 * Usa o `audit()` do CRM (mesma tabela `api_audit_log`). Os códigos `viva.*`
 * NÃO entram em `lib/audit/actions.ts` de propósito: aquele array cresce no fim a
 * cada versão do CRM, e acrescentar linhas lá geraria conflito em toda
 * atualização. O preço: os códigos `viva.*` não aparecem no filtro do painel de
 * auditoria (aparecem na lista).
 */
import { audit } from "@/lib/audit";
import type { AuditAction } from "@/lib/audit/actions";

export type AcaoDaViva =
  | "viva.roadmap_criado"
  | "viva.roadmap_editado"
  | "viva.roadmap_apagado"
  | "viva.roadmap_aviso_manual"
  | "viva.molde_gravado"
  | "viva.tarefa_ajustada"
  | "viva.orcamento_gravado"
  | "viva.orcamento_apagado"
  | "viva.orcamento_aprovado"
  | "viva.contrato_gravado"
  | "viva.contrato_apagado"
  | "viva.precifica_ajustes"
  | "viva.precifica_gravado"
  | "viva.precifica_imagem";

export function auditarViva(e: {
  acao: AcaoDaViva;
  organizationId: string;
  actorUserId: string | null;
  recurso: string;
  recursoId: string;
  requestId: string;
  metadata?: Record<string, unknown>;
}): void {
  void audit({
    action: e.acao as unknown as AuditAction,
    actorUserId: e.actorUserId,
    organizationId: e.organizationId,
    resourceType: e.recurso,
    resourceId: e.recursoId,
    requestId: e.requestId,
    metadata: e.metadata ?? {},
  });
}
