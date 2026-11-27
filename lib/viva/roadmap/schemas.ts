/**
 * VIVA — forma dos dados do roadmap que entram pela API (Zod) e saem do banco.
 */
import { z } from "zod";

export const faseSchema = z.object({
  id: z.string().trim().min(1).max(40),
  nome: z.string().trim().min(1).max(80),
});

export const passoDoMoldeSchema = z.object({
  passo: z.number().int().min(1).max(500),
  fase_id: z.string().trim().min(1).max(40).nullable(),
  visivel: z.boolean(),
  titulo_cliente: z.string().trim().max(160).nullable(),
  entrega: z.boolean().default(false),
});

export const moldeSchema = z
  .object({
    fases: z.array(faseSchema).max(20),
    passos: z.array(passoDoMoldeSchema).max(200),
  })
  .refine((m) => new Set(m.fases.map((f) => f.id)).size === m.fases.length, {
    message: "Duas fases com o mesmo id.",
  })
  .refine((m) => m.passos.every((p) => p.fase_id === null || m.fases.some((f) => f.id === p.fase_id)), {
    message: "Um passo aponta para uma fase que não existe.",
  });

export const destinatarioSchema = z.object({
  nome: z.string().trim().max(120).default(""),
  email: z.string().trim().max(254).nullable().default(null),
  telefone: z.string().trim().max(30).nullable().default(null),
});

export const criarRoadmapSchema = z.object({
  lead_id: z.string().uuid(),
  /** Plano de tarefa a aplicar no negócio ao criar. Null = só mostrar as tarefas que já existem. */
  plano_id: z.string().trim().min(1).max(64).nullable().default(null),
  titulo: z.string().trim().max(160).nullable().default(null),
  meta_entregas: z.number().int().min(1).max(500).nullable().default(null),
});

export const editarRoadmapSchema = z
  .object({
    titulo: z.string().trim().max(160).nullable(),
    ativo: z.boolean(),
    avisar_email: z.boolean(),
    avisar_whatsapp: z.boolean(),
    avisar_contato: z.boolean(),
    lembrar_dias: z.number().int().min(0).max(30),
    destinatarios: z.array(destinatarioSchema).max(10),
    meta_entregas: z.number().int().min(1).max(500).nullable(),
    /** true = troca o link do cliente (o antigo deixa de abrir). */
    novo_link: z.boolean(),
  })
  .partial();

export const ajusteDaTarefaSchema = z.object({
  visivel: z.boolean().nullable(),
  titulo_cliente: z.string().trim().max(160).nullable(),
  fase_id: z.string().trim().max(40).nullable(),
  entrega: z.boolean().nullable(),
});

export interface LinhaDoRoadmap {
  id: string;
  organization_id: string;
  lead_id: string;
  plano_id: string | null;
  titulo: string | null;
  token: string;
  ativo: boolean;
  avisar_email: boolean;
  avisar_whatsapp: boolean;
  avisar_contato: boolean;
  lembrar_dias: number;
  destinatarios: Array<z.infer<typeof destinatarioSchema>>;
  meta_entregas: number | null;
  created_at: string;
  updated_at: string;
}

export const COLUNAS_DO_ROADMAP =
  "id, organization_id, lead_id, plano_id, titulo, token, ativo, avisar_email, avisar_whatsapp, avisar_contato, lembrar_dias, destinatarios, meta_entregas, created_at, updated_at";
