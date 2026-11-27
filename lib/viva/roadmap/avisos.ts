/**
 * VIVA — quais avisos do roadmap devem sair agora. Função pura: decide, não envia.
 *
 * Dois motivos chegam ao cliente:
 *   - `concluido`: um passo VISÍVEL foi marcado como feito depois que o roadmap
 *     nasceu (feito antes não avisa — ligar o roadmap num projeto andado não
 *     pode disparar uma rajada de mensagens velhas), e há no máximo 3 dias;
 *   - `lembrete`: um passo visível, em aberto, vence daqui a 1..N dias (N =
 *     `lembrar_dias`; 0 desliga). Sai uma vez só por passo.
 *
 * Atraso NÃO vai para o cliente: quem fica sabendo de tarefa vencida é a
 * equipe, e isso o CRM já faz (lembrete de tarefa e a Central de avisos).
 *
 * A chave de cada aviso é estável: o envio grava a chave com índice único, e
 * rodar de novo nunca duplica.
 */
import { diasEntre, type PassoMontado } from "./montar";

export type MotivoDoAviso = "concluido" | "lembrete";
export type CanalDoAviso = "email" | "whatsapp";

export interface Destinatario {
  nome: string;
  email: string | null;
  telefone: string | null;
}

export interface AvisoPlanejado {
  motivo: MotivoDoAviso;
  canal: CanalDoAviso;
  destino: string;
  nome: string;
  taskId: string;
  passo: PassoMontado;
  chave: string;
  /** Só para lembrete: quantos dias faltam. */
  dias?: number;
}

export interface EntradaDoPlanejamento {
  roadmapId: string;
  criadoEm: string;
  passos: PassoMontado[];
  hoje: string;
  agora: Date;
  lembrarDias: number;
  email: boolean;
  whatsapp: boolean;
  destinatarios: Destinatario[];
}

const JANELA_DO_CONCLUIDO_MS = 3 * 864e5;

export function planejarAvisos(e: EntradaDoPlanejamento): AvisoPlanejado[] {
  const saida: AvisoPlanejado[] = [];
  const nascimento = Date.parse(e.criadoEm);

  for (const p of e.passos) {
    if (!p.visivel) continue;
    let motivo: MotivoDoAviso | null = null;
    let dias: number | undefined;

    if (p.feito && p.feitoEm) {
      const quando = Date.parse(p.feitoEm);
      if (quando >= nascimento && e.agora.getTime() - quando <= JANELA_DO_CONCLUIDO_MS) motivo = "concluido";
    } else if (!p.feito && p.prazo && e.lembrarDias > 0) {
      const faltam = diasEntre(e.hoje, p.prazo);
      if (faltam >= 1 && faltam <= e.lembrarDias) {
        motivo = "lembrete";
        dias = faltam;
      }
    }
    if (!motivo) continue;

    for (const d of e.destinatarios) {
      const canais: Array<[CanalDoAviso, string | null]> = [
        ["email", e.email ? normalizarEmail(d.email) : null],
        ["whatsapp", e.whatsapp ? normalizarTelefone(d.telefone) : null],
      ];
      for (const [canal, destino] of canais) {
        if (!destino) continue;
        saida.push({
          motivo,
          canal,
          destino,
          nome: d.nome,
          taskId: p.taskId,
          passo: p,
          dias,
          chave: `viva:${e.roadmapId}:${p.taskId}:${motivo}:${canal}:${destino}`,
        });
      }
    }
  }
  return saida;
}

export function normalizarEmail(v: string | null | undefined): string | null {
  const s = (v ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
}

/** Só dígitos, com DDI. Menos de 10 dígitos não é telefone de WhatsApp. */
export function normalizarTelefone(v: string | null | undefined): string | null {
  const s = (v ?? "").replace(/\D/g, "");
  return s.length >= 10 && s.length <= 15 ? s : null;
}

/** Remove destinatários repetidos (mesmo e-mail e mesmo telefone). */
export function semRepetidos(lista: Destinatario[]): Destinatario[] {
  const vistos = new Set<string>();
  const saida: Destinatario[] = [];
  for (const d of lista) {
    const k = `${normalizarEmail(d.email) ?? ""}|${normalizarTelefone(d.telefone) ?? ""}`;
    if (k === "|" || vistos.has(k)) continue;
    vistos.add(k);
    saida.push(d);
  }
  return saida;
}

/** Silêncio do WhatsApp: das 21h às 8h no fuso da organização. */
export function horaDeSilencio(agora: Date, fuso: string): boolean {
  let h: number;
  try {
    h = Number(new Intl.DateTimeFormat("en-US", { timeZone: fuso, hour: "numeric", hourCycle: "h23" }).format(agora));
  } catch {
    h = agora.getUTCHours() - 3;
  }
  return h >= 21 || h < 8;
}

const br = (d: string) => d.split("-").reverse().join("/");

export function textoDoAviso(
  a: Pick<AvisoPlanejado, "motivo" | "dias" | "passo">,
  projeto: string,
): { assunto: string; corpo: string } {
  if (a.motivo === "concluido") {
    return {
      assunto: `${projeto}: ${a.passo.titulo} ✓`,
      corpo: `Boa notícia! No projeto *${projeto}*, a etapa "${a.passo.titulo}" foi concluída.`,
    };
  }
  return {
    assunto: `${projeto}: ${a.passo.titulo} em ${a.dias} dia(s)`,
    corpo: `Lembrete do projeto *${projeto}*: "${a.passo.titulo}" está previsto para ${a.passo.prazo ? br(a.passo.prazo) : "breve"}.`,
  };
}
