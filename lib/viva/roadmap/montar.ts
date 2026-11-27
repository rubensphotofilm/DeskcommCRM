/**
 * VIVA — o roadmap MONTADO a partir das tarefas do negócio. Funções puras.
 *
 * O roadmap não tem dado próprio de andamento: quem diz o que está feito são as
 * TAREFAS do CRM (`crm_tasks`). Esta camada só decide COMO mostrar: em que fase
 * cada tarefa cai, se o cliente vê, e com que nome. A ordem das decisões é:
 *
 *   1. ajuste da própria tarefa (`viva_roadmap_tarefas`), quando existe;
 *   2. o molde do plano de onde a tarefa veio (`plan_id` + `plan_step`);
 *   3. nada disso: tarefa interna, sem fase.
 *
 * Nada aqui escreve em lugar nenhum.
 */

export interface FaseDoMolde {
  id: string;
  nome: string;
}

export interface PassoDoMolde {
  passo: number;
  fase_id: string | null;
  visivel: boolean;
  titulo_cliente: string | null;
  entrega: boolean;
}

export interface MoldeDoPlano {
  plano_id: string;
  fases: FaseDoMolde[];
  passos: PassoDoMolde[];
}

export interface TarefaDoRoadmap {
  id: string;
  title: string;
  due_date: string | null;
  status: string;
  plan_id: string | null;
  plan_step: number | null;
  updated_at: string;
}

export interface AjusteDaTarefa {
  task_id: string;
  visivel: boolean | null;
  titulo_cliente: string | null;
  fase_id: string | null;
  entrega: boolean | null;
}

export interface PassoMontado {
  taskId: string;
  tituloInterno: string;
  titulo: string;
  faseId: string | null;
  visivel: boolean;
  entrega: boolean;
  /** AAAA-MM-DD no fuso da organização, ou null (sem prazo). */
  prazo: string | null;
  feito: boolean;
  atrasado: boolean;
  /** Quando foi marcada como feita (aproximação: `updated_at` da tarefa feita). */
  feitoEm: string | null;
  planoId: string | null;
  passo: number | null;
}

export type SituacaoDaFase = "feita" | "andamento" | "futura";

export interface FaseMontada {
  id: string;
  nome: string;
  passos: PassoMontado[];
  inicio: string | null;
  fim: string | null;
  feitos: number;
  total: number;
  situacao: SituacaoDaFase;
}

export interface RoadmapMontado {
  fases: FaseMontada[];
  /** Tarefas sem fase (fora do molde). Para o cliente, só as visíveis. */
  semFase: PassoMontado[];
  feitos: number;
  total: number;
  /** 0–100, inteiro. */
  percentual: number;
  proximo: PassoMontado | null;
  /** Só com meta mensal: entregas feitas no mês corrente. */
  entregasDoMes: { feitas: number; meta: number } | null;
}

export const FASE_SEM_NOME = "Outras etapas";

/** AAAA-MM-DD do instante no fuso pedido. Fuso inválido cai em America/Sao_Paulo. */
export function dataNoFuso(instante: string | Date, fuso: string): string {
  const d = typeof instante === "string" ? new Date(instante) : instante;
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  }
}

/** Diferença em dias entre duas datas AAAA-MM-DD (b − a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
}

export interface EntradaDaMontagem {
  tarefas: TarefaDoRoadmap[];
  moldes: MoldeDoPlano[];
  ajustes: AjusteDaTarefa[];
  /** AAAA-MM-DD de hoje no fuso da organização. */
  hoje: string;
  fuso: string;
  metaEntregas?: number | null;
  /** true = a visão do cliente: só o visível, com o nome para o cliente. */
  paraCliente?: boolean;
}

export function montarRoadmap(e: EntradaDaMontagem): RoadmapMontado {
  const moldePorPlano = new Map(e.moldes.map((m) => [m.plano_id, m]));
  const ajustePorTarefa = new Map(e.ajustes.map((a) => [a.task_id, a]));

  // A ordem das fases: as do molde de cada plano, na ordem em que aparecem.
  const fasesConhecidas: FaseDoMolde[] = [];
  const idsDeFase = new Set<string>();
  for (const m of e.moldes) {
    for (const f of m.fases) {
      if (!idsDeFase.has(f.id)) {
        idsDeFase.add(f.id);
        fasesConhecidas.push(f);
      }
    }
  }

  const passos: PassoMontado[] = [];
  for (const t of e.tarefas) {
    if (t.status === "cancelled") continue;
    const molde = t.plan_id ? moldePorPlano.get(t.plan_id) : undefined;
    const doMolde = molde && t.plan_step != null ? molde.passos.find((p) => p.passo === t.plan_step) : undefined;
    const aj = ajustePorTarefa.get(t.id);

    const faseId = aj?.fase_id ?? doMolde?.fase_id ?? null;
    const visivel = aj?.visivel ?? doMolde?.visivel ?? false;
    const entrega = aj?.entrega ?? doMolde?.entrega ?? false;
    const tituloCliente = (aj?.titulo_cliente ?? doMolde?.titulo_cliente ?? "").trim();
    const prazo = t.due_date ? dataNoFuso(t.due_date, e.fuso) : null;
    const feito = t.status === "done";

    passos.push({
      taskId: t.id,
      tituloInterno: t.title,
      titulo: tituloCliente || t.title,
      faseId: faseId && idsDeFase.has(faseId) ? faseId : null,
      visivel,
      entrega,
      prazo,
      feito,
      atrasado: !feito && prazo !== null && prazo < e.hoje,
      feitoEm: feito ? t.updated_at : null,
      planoId: t.plan_id,
      passo: t.plan_step,
    });
  }

  const visiveis = e.paraCliente ? passos.filter((p) => p.visivel) : passos;
  visiveis.sort(compararPassos);

  const fases: FaseMontada[] = [];
  for (const f of fasesConhecidas) {
    const daFase = visiveis.filter((p) => p.faseId === f.id);
    if (daFase.length === 0) continue;
    fases.push(resumirFase(f.id, f.nome, daFase));
  }
  const semFase = visiveis.filter((p) => p.faseId === null);

  const feitos = visiveis.filter((p) => p.feito).length;
  const total = visiveis.length;
  const proximo = visiveis.find((p) => !p.feito) ?? null;
  // A fase do próximo passo é a que está "em andamento", mesmo sem nada feito nela ainda.
  if (proximo) {
    const daVez = fases.find((f) => f.passos.includes(proximo));
    if (daVez && daVez.situacao === "futura") daVez.situacao = "andamento";
  }

  let entregasDoMes: RoadmapMontado["entregasDoMes"] = null;
  if (e.metaEntregas && e.metaEntregas > 0) {
    const mes = e.hoje.slice(0, 7);
    const feitas = passos.filter(
      (p) => p.entrega && p.feito && p.feitoEm && dataNoFuso(p.feitoEm, e.fuso).slice(0, 7) === mes,
    ).length;
    entregasDoMes = { feitas, meta: e.metaEntregas };
  }

  return {
    fases,
    semFase,
    feitos,
    total,
    percentual: total === 0 ? 0 : Math.round((feitos / total) * 100),
    proximo,
    entregasDoMes,
  };
}

/** Pelo prazo (sem prazo vai para o fim), depois pela ordem do plano. */
function compararPassos(a: PassoMontado, b: PassoMontado): number {
  if (a.prazo !== b.prazo) {
    if (a.prazo === null) return 1;
    if (b.prazo === null) return -1;
    return a.prazo < b.prazo ? -1 : 1;
  }
  return (a.passo ?? 9999) - (b.passo ?? 9999);
}

function resumirFase(id: string, nome: string, passos: PassoMontado[]): FaseMontada {
  const prazos = passos.map((p) => p.prazo).filter((p): p is string => p !== null).sort();
  const feitos = passos.filter((p) => p.feito).length;
  const situacao: SituacaoDaFase =
    feitos === passos.length ? "feita" : feitos > 0 || passos.some((p) => p.atrasado) ? "andamento" : "futura";
  return {
    id,
    nome,
    passos,
    inicio: prazos[0] ?? null,
    fim: prazos[prazos.length - 1] ?? null,
    feitos,
    total: passos.length,
    situacao,
  };
}
