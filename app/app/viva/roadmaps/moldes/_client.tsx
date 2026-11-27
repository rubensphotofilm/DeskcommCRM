"use client";
/**
 * VIVA — ROADMAP DOS PLANOS: para cada Plano de tarefa, as fases do roadmap e o
 * que o cliente vê de cada passo. Montado UMA vez por plano; vale para todo
 * negócio em que o plano for aplicado.
 *
 * O plano em si (passos, prazos, responsáveis) continua sendo editado em
 * Tarefas › Planos de tarefa. Esta tela só lê os planos.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";
import { randomId } from "@/lib/random-id";
import { ArrowBendUpLeft, Plus, Trash } from "@/lib/ui/icons";
import type { FaseDoMolde, MoldeDoPlano, PassoDoMolde } from "@/lib/viva/roadmap/montar";

interface PlanoComMolde {
  plano: { id: string; nome: string; descricao: string | null; passos: Array<{ passo: number; titulo: string }> };
  molde: MoldeDoPlano | null;
}

const SEM_FASE = "__sem_fase__";

/** Fases sugeridas para uma produção audiovisual, quando o plano ainda não tem molde. */
function fasesSugeridas(t: (s: string) => string): FaseDoMolde[] {
  return [
    { id: "pre", nome: t("Pré-produção") },
    { id: "filmagem", nome: t("Filmagem") },
    { id: "edicao", nome: t("Edição") },
    { id: "revisao", nome: t("Revisão do cliente") },
    { id: "entrega", nome: t("Entrega") },
  ];
}

export function MoldesDosPlanos() {
  const t = useT();
  const q = useQuery({
    queryKey: ["viva", "moldes"],
    queryFn: async () => (await apiClient.get<{ data: PlanoComMolde[] }>("/api/v1/viva/moldes")).data,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <Link href="/app/viva/roadmaps" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowBendUpLeft size={14} aria-hidden />
        {t("Roadmaps")}
      </Link>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("Roadmap dos planos")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("Para cada plano de tarefa, diga em que fase cada passo fica e o que o cliente vê. Os passos e prazos continuam em Tarefas › Planos de tarefa.")}
        </p>
      </header>

      {q.isLoading ? <Skeleton className="h-40 w-full" /> : null}
      {q.isError ? (
        <Card role="alert" className="p-4 text-sm">
          {t("Não foi possível carregar os planos.")}
        </Card>
      ) : null}
      {q.data && q.data.length === 0 ? (
        <Card className="space-y-2 p-4 text-sm text-muted-foreground">
          <p>{t("Nenhum plano de tarefa ainda.")}</p>
          <Button asChild variant="outline" size="sm">
            <Link href="/app/tasks/planos">{t("Criar um plano de tarefa")}</Link>
          </Button>
        </Card>
      ) : null}

      {(q.data ?? []).map((p) => (
        <EditorDoMolde key={p.plano.id} item={p} />
      ))}
    </div>
  );
}

function EditorDoMolde({ item }: { item: PlanoComMolde }) {
  const t = useT();
  const qc = useQueryClient();
  const [fases, setFases] = useState<FaseDoMolde[]>([]);
  const [passos, setPassos] = useState<PassoDoMolde[]>([]);
  const [mudou, setMudou] = useState(false);

  useEffect(() => {
    const m = item.molde;
    const fs = m?.fases.length ? m.fases : fasesSugeridas(t);
    setFases(fs);
    setPassos(
      item.plano.passos.map((s) => {
        const atual = m?.passos.find((x) => x.passo === s.passo);
        return atual ?? { passo: s.passo, fase_id: null, visivel: true, titulo_cliente: null, entrega: false };
      }),
    );
    setMudou(false);
  }, [item, t]);

  const salvar = useMutation({
    mutationFn: async () =>
      apiClient.put(`/api/v1/viva/moldes/${encodeURIComponent(item.plano.id)}`, {
        fases: fases.map((f) => ({ id: f.id, nome: f.nome.trim() || t("Fase") })),
        passos: passos.map((p) => ({ ...p, titulo_cliente: p.titulo_cliente?.trim() || null })),
      }),
    onSuccess: () => {
      toast.success(t("Roadmap do plano salvo."));
      setMudou(false);
      void qc.invalidateQueries({ queryKey: ["viva"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : t("Não foi possível salvar.")),
  });

  const mudarPasso = (passo: number, d: Partial<PassoDoMolde>) => {
    setPassos((ps) => ps.map((p) => (p.passo === passo ? { ...p, ...d } : p)));
    setMudou(true);
  };

  return (
    <Card className="space-y-4 p-4">
      <div>
        <h2 className="font-medium">{item.plano.nome}</h2>
        {!item.molde ? <p className="text-xs text-muted-foreground">{t("Ainda sem roadmap: as fases abaixo são uma sugestão.")}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>{t("Fases")}</Label>
        <div className="flex flex-wrap gap-2">
          {fases.map((f, i) => (
            <div key={f.id} className="flex items-center gap-1">
              <Input
                aria-label={t("Nome da fase")}
                className="h-8 w-40"
                value={f.nome}
                onChange={(e) => {
                  setFases((fs) => fs.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)));
                  setMudou(true);
                }}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t("Remover fase")}
                onClick={() => {
                  setFases((fs) => fs.filter((_, j) => j !== i));
                  setPassos((ps) => ps.map((p) => (p.fase_id === f.id ? { ...p, fase_id: null } : p)));
                  setMudou(true);
                }}
              >
                <Trash size={14} aria-hidden />
              </Button>
            </div>
          ))}
          {fases.length < 20 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setFases((fs) => [...fs, { id: randomId().slice(0, 12), nome: t("Nova fase") }]);
                setMudou(true);
              }}
            >
              <Plus size={14} aria-hidden />
              {t("Fase")}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t("Passos do plano")}</Label>
        <ul className="divide-y rounded-md border">
          {item.plano.passos.map((s) => {
            const p = passos.find((x) => x.passo === s.passo);
            if (!p) return null;
            return (
              <li key={s.passo} className="grid items-center gap-2 p-2 sm:grid-cols-[1.2fr_1fr_1.2fr_auto_auto]">
                <span className="text-sm">
                  <span className="mr-1 text-xs text-muted-foreground">{s.passo}.</span>
                  {s.titulo}
                </span>
                <Select value={p.fase_id ?? SEM_FASE} onValueChange={(v) => mudarPasso(s.passo, { fase_id: v === SEM_FASE ? null : v })}>
                  <SelectTrigger className="h-8" aria-label={t("Fase")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SEM_FASE}>{t("Sem fase")}</SelectItem>
                    {fases.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  className="h-8"
                  aria-label={t("Nome para o cliente")}
                  placeholder={t("Nome para o cliente")}
                  value={p.titulo_cliente ?? ""}
                  maxLength={160}
                  onChange={(e) => mudarPasso(s.passo, { titulo_cliente: e.target.value })}
                />
                <label className="flex items-center gap-2 text-xs">
                  <Switch checked={p.visivel} onCheckedChange={(v) => mudarPasso(s.passo, { visivel: v })} />
                  {t("Cliente vê")}
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <Switch checked={p.entrega} onCheckedChange={(v) => mudarPasso(s.passo, { entrega: v })} />
                  {t("Entrega")}
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex justify-end">
        <Button type="button" disabled={salvar.isPending || (!mudou && item.molde !== null)} onClick={() => salvar.mutate()}>
          {t("Salvar")}
        </Button>
      </div>
    </Card>
  );
}
