/**
 * VIVA — as portas da camada da Viva no menu do CRM.
 *
 * Moram aqui, e não escritas dentro de `lib/navigation/catalogo.ts`, para que
 * o arquivo do CRM receba só duas linhas (`...NAV_VIVA_ATENDIMENTO`,
 * `...NAV_VIVA_CRM`) e as atualizações do CRM quase nunca conflitem com a Viva.
 * Só `import type` do catálogo: importar valor criaria um ciclo.
 */
import type { NavMetadata } from "@/lib/navigation/catalogo";

export const NAV_VIVA_ATENDIMENTO = [
  {
    href: "/app/viva/orcamentos",
    label: "Orçamentos",
    description: "Orçamentos e contratos da Viva, com câmbio, pacotes mensais e PDF em três idiomas.",
    icon: "Receipt",
    group: "atendimento",
    sidebar: true,
    minRole: "viewer",
  },
] as const satisfies readonly NavMetadata[];

export const NAV_VIVA_CRM = [
  {
    href: "/app/viva/roadmaps",
    label: "Roadmaps",
    description: "O andamento de cada projeto, montado das tarefas, com o link que o cliente acompanha.",
    icon: "Signpost",
    group: "crm",
    section: "O dia a dia da venda",
    sidebar: true,
    minRole: "viewer",
  },
  {
    href: "/app/viva/roadmaps/moldes",
    label: "Roadmap dos planos",
    description: "Como cada plano de tarefa aparece para o cliente: fases, etapas visíveis e nomes.",
    icon: "FlowArrow",
    group: "crm",
    section: "O dia a dia da venda",
    minRole: "manager",
  },
] as const satisfies readonly NavMetadata[];
