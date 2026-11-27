import { describe, expect, it } from "vitest";

import { planejarAvisos, normalizarTelefone, semRepetidos } from "./avisos";
import { montarRoadmap, type MoldeDoPlano, type TarefaDoRoadmap } from "./montar";

const FUSO = "America/Sao_Paulo";

const molde: MoldeDoPlano = {
  plano_id: "video",
  fases: [
    { id: "pre", nome: "Pré-produção" },
    { id: "film", nome: "Filmagem" },
  ],
  passos: [
    { passo: 1, fase_id: "pre", visivel: true, titulo_cliente: "Briefing aprovado", entrega: false },
    { passo: 2, fase_id: "pre", visivel: false, titulo_cliente: null, entrega: false },
    { passo: 3, fase_id: "film", visivel: true, titulo_cliente: null, entrega: true },
  ],
};

function tarefa(id: string, extra: Partial<TarefaDoRoadmap>): TarefaDoRoadmap {
  return {
    id,
    title: `Tarefa ${id}`,
    due_date: null,
    status: "pending",
    plan_id: "video",
    plan_step: null,
    updated_at: "2026-11-20T12:00:00Z",
    ...extra,
  };
}

const tarefas = [
  tarefa("a", { plan_step: 1, status: "done", due_date: "2026-11-10T15:00:00Z", updated_at: "2026-11-26T12:00:00Z" }),
  tarefa("b", { plan_step: 2, due_date: "2026-11-12T15:00:00Z" }),
  tarefa("c", { plan_step: 3, due_date: "2026-11-29T15:00:00Z" }),
  tarefa("d", { plan_id: null, title: "Tarefa solta", due_date: "2026-11-30T15:00:00Z" }),
  tarefa("e", { plan_step: 3, status: "cancelled" }),
];

describe("montarRoadmap", () => {
  it("equipe vê tudo (menos o cancelado), nas fases do molde", () => {
    const r = montarRoadmap({ tarefas, moldes: [molde], ajustes: [], hoje: "2026-11-27", fuso: FUSO });
    expect(r.total).toBe(4);
    expect(r.fases.map((f) => f.nome)).toEqual(["Pré-produção", "Filmagem"]);
    expect(r.semFase.map((p) => p.taskId)).toEqual(["d"]);
    const b = r.fases[0]!.passos.find((p) => p.taskId === "b")!;
    expect(b.atrasado).toBe(true);
  });

  it("cliente vê só o visível, com o nome para o cliente", () => {
    const r = montarRoadmap({ tarefas, moldes: [molde], ajustes: [], hoje: "2026-11-27", fuso: FUSO, paraCliente: true });
    expect(r.total).toBe(2);
    expect(r.fases[0]!.passos.map((p) => p.titulo)).toEqual(["Briefing aprovado"]);
    expect(r.fases[0]!.situacao).toBe("feita");
    expect(r.fases[1]!.situacao).toBe("andamento");
    expect(r.percentual).toBe(50);
    expect(r.semFase).toEqual([]);
  });

  it("o ajuste da tarefa vence o molde", () => {
    const r = montarRoadmap({
      tarefas,
      moldes: [molde],
      ajustes: [{ task_id: "d", visivel: true, titulo_cliente: "Extra", fase_id: "film", entrega: null }],
      hoje: "2026-11-27",
      fuso: FUSO,
      paraCliente: true,
    });
    expect(r.fases[1]!.passos.map((p) => p.titulo)).toContain("Extra");
  });

  it("conta as entregas do mês com meta", () => {
    const feitas = [tarefa("x", { plan_step: 3, status: "done", updated_at: "2026-11-05T12:00:00Z" })];
    const r = montarRoadmap({ tarefas: feitas, moldes: [molde], ajustes: [], hoje: "2026-11-27", fuso: FUSO, metaEntregas: 8 });
    expect(r.entregasDoMes).toEqual({ feitas: 1, meta: 8 });
  });
});

describe("planejarAvisos", () => {
  const r = montarRoadmap({ tarefas, moldes: [molde], ajustes: [], hoje: "2026-11-27", fuso: FUSO });
  const passos = [...r.fases.flatMap((f) => f.passos), ...r.semFase];
  const base = {
    roadmapId: "rm",
    passos,
    hoje: "2026-11-27",
    agora: new Date("2026-11-27T15:00:00Z"),
    lembrarDias: 2,
    email: true,
    whatsapp: true,
    destinatarios: [{ nome: "Ana", email: "ana@x.com", telefone: "+55 (11) 99999-0000" }],
  };

  it("avisa o concluído depois do nascimento e o lembrete dentro da janela, nos dois canais", () => {
    const a = planejarAvisos({ ...base, criadoEm: "2026-11-25T00:00:00Z" });
    expect(a.map((x) => `${x.taskId}:${x.motivo}:${x.canal}`).sort()).toEqual([
      "a:concluido:email",
      "a:concluido:whatsapp",
      "c:lembrete:email",
      "c:lembrete:whatsapp",
    ]);
  });

  it("não avisa o que foi feito antes do roadmap existir", () => {
    const a = planejarAvisos({ ...base, criadoEm: "2026-11-27T00:00:00Z" });
    expect(a.some((x) => x.motivo === "concluido")).toBe(false);
  });

  it("passo interno nunca avisa", () => {
    const a = planejarAvisos({ ...base, criadoEm: "2026-11-01T00:00:00Z" });
    expect(a.some((x) => x.taskId === "b" || x.taskId === "d")).toBe(false);
  });

  it("chave estável", () => {
    const a = planejarAvisos({ ...base, criadoEm: "2026-11-25T00:00:00Z" });
    const b = planejarAvisos({ ...base, criadoEm: "2026-11-25T00:00:00Z" });
    expect(a.map((x) => x.chave)).toEqual(b.map((x) => x.chave));
  });
});

describe("destinatários", () => {
  it("telefone vira só dígitos e repetidos saem", () => {
    expect(normalizarTelefone("+55 (11) 99999-0000")).toBe("5511999990000");
    expect(normalizarTelefone("123")).toBeNull();
    expect(
      semRepetidos([
        { nome: "A", email: "a@x.com", telefone: null },
        { nome: "B", email: "A@x.com ", telefone: null },
      ]),
    ).toHaveLength(1);
  });
});
