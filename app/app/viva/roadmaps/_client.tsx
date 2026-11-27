"use client";
/**
 * VIVA — ROADMAPS: todos os projetos com roadmap, o andamento de cada um e o
 * botão de criar um novo a partir de um negócio do funil.
 *
 * O andamento sai das TAREFAS do negócio (Tarefas e Planos de tarefa do CRM);
 * esta tela não guarda progresso próprio.
 */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";
import { FlowArrow, Plus, Signpost } from "@/lib/ui/icons";

import { BarraDeProgresso, dataCurta } from "../_components/comum";

interface ItemDaLista {
  id: string;
  titulo: string;
  ativo: boolean;
  contato: string | null;
  negocio: { id: string; title: string; status: string } | null;
  feitos: number;
  total: number;
  percentual: number;
  proximo: { titulo: string; prazo: string | null; atrasado: boolean } | null;
  atrasados: number;
  entregas: { feitas: number; meta: number } | null;
}

interface Negocio {
  id: string;
  title: string;
  status: string;
  contato: { id: string; nome: string } | null;
}

interface PlanoComMolde {
  plano: { id: string; nome: string; passos: Array<{ passo: number; titulo: string }> };
  molde: unknown | null;
}

const SEM_PLANO = "__nenhum__";

export function RoadmapsDaViva() {
  const t = useT();
  const params = useSearchParams();
  // `?negocio=<id>&titulo=<nome>`: vem do Orçamentos, depois de aprovar — abre o
  // "Novo roadmap" já com o negócio escolhido.
  const negocioPedido = params.get("negocio");
  const [criando, setCriando] = useState(Boolean(negocioPedido));
  const inicial: Negocio | null =
    negocioPedido && /^[0-9a-f-]{36}$/i.test(negocioPedido)
      ? { id: negocioPedido, title: params.get("titulo") ?? "", status: "won", contato: null }
      : null;

  const q = useQuery({
    queryKey: ["viva", "roadmaps"],
    queryFn: async () => (await apiClient.get<{ data: ItemDaLista[] }>("/api/v1/viva/roadmaps")).data,
  });

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("Roadmaps")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("O andamento de cada projeto, montado das tarefas do negócio. O cliente acompanha por um link próprio.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/app/viva/roadmaps/moldes">
              <FlowArrow size={16} aria-hidden />
              {t("Roadmap dos planos")}
            </Link>
          </Button>
          <Button type="button" onClick={() => setCriando(true)}>
            <Plus size={16} aria-hidden />
            {t("Novo roadmap")}
          </Button>
        </div>
      </header>

      {q.isLoading ? <Skeleton className="h-40 w-full" /> : null}
      {q.isError ? (
        <Card role="alert" className="space-y-2 p-4 text-sm">
          <p>{t("Não foi possível carregar os roadmaps.")}</p>
          <Button type="button" variant="outline" onClick={() => void q.refetch()}>
            {t("Tentar de novo")}
          </Button>
        </Card>
      ) : null}

      {q.data && q.data.length === 0 ? (
        <Card className="space-y-2 p-6 text-sm text-muted-foreground">
          <Signpost size={24} aria-hidden />
          <p>{t("Nenhum roadmap ainda. Crie um a partir de um negócio do funil.")}</p>
        </Card>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {(q.data ?? []).map((r) => (
          <Link key={r.id} href={`/app/viva/roadmaps/${r.id}`} className="block">
            <Card className="space-y-3 p-4 transition-colors hover:bg-muted/40">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.titulo}</p>
                  <p className="truncate text-xs text-muted-foreground">{r.contato ?? t("Sem contato")}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {!r.ativo ? <Badge variant="neutral">{t("Pausado")}</Badge> : null}
                  {r.atrasados > 0 ? (
                    <Badge variant="error">
                      {r.atrasados} {t("atrasada(s)")}
                    </Badge>
                  ) : null}
                </div>
              </div>
              <BarraDeProgresso percentual={r.percentual} />
              <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {r.feitos}/{r.total} {t("etapas")}
                  {r.entregas ? ` · ${r.entregas.feitas}/${r.entregas.meta} ${t("entregas no mês")}` : ""}
                </span>
                {r.proximo ? (
                  <span className={r.proximo.atrasado ? "text-destructive" : undefined}>
                    {t("Próximo")}: {r.proximo.titulo}
                    {r.proximo.prazo ? ` · ${dataCurta(r.proximo.prazo)}` : ""}
                  </span>
                ) : (
                  <span>{t("Tudo concluído")}</span>
                )}
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <NovoRoadmap aberto={criando} inicial={inicial} onFechar={() => setCriando(false)} />
    </div>
  );
}

function NovoRoadmap({
  aberto,
  inicial,
  onFechar,
}: {
  aberto: boolean;
  inicial: Negocio | null;
  onFechar: () => void;
}) {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [negocio, setNegocio] = useState<Negocio | null>(inicial);
  const [planoId, setPlanoId] = useState<string>(SEM_PLANO);
  const [mensal, setMensal] = useState("");

  const negocios = useQuery({
    queryKey: ["viva", "negocios", busca],
    enabled: aberto,
    queryFn: async () =>
      (await apiClient.get<{ data: Negocio[] }>(`/api/v1/viva/negocios?busca=${encodeURIComponent(busca)}`)).data,
  });
  const planos = useQuery({
    queryKey: ["viva", "moldes"],
    enabled: aberto,
    queryFn: async () => (await apiClient.get<{ data: PlanoComMolde[] }>("/api/v1/viva/moldes")).data,
  });

  const criar = useMutation({
    mutationFn: async () => {
      const meta = Number(mensal);
      return (
        await apiClient.post<{ data: { id: string; tarefas_criadas: number } }>("/api/v1/viva/roadmaps", {
          lead_id: negocio!.id,
          plano_id: planoId === SEM_PLANO ? null : planoId,
          meta_entregas: Number.isInteger(meta) && meta > 0 ? meta : null,
        })
      ).data;
    },
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ["viva", "roadmaps"] });
      if (r.tarefas_criadas > 0) toast.success(t("Roadmap criado. As tarefas do plano entraram no negócio."));
      else toast.success(t("Roadmap criado."));
      onFechar();
      router.push(`/app/viva/roadmaps/${r.id}`);
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === "conflict") {
        const id = (e.details as { id?: string } | undefined)?.id;
        toast.info(t("Este negócio já tem um roadmap."));
        if (id) router.push(`/app/viva/roadmaps/${id}`);
        return;
      }
      toast.error(e instanceof ApiError ? e.message : t("Não foi possível criar o roadmap."));
    },
  });

  return (
    <Dialog open={aberto} onOpenChange={(v) => (!v ? onFechar() : undefined)}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Novo roadmap")}</DialogTitle>
          <DialogDescription>
            {t("Escolha o negócio (o projeto) e, se quiser, um plano de tarefa para aplicar agora.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="viva-busca-negocio">{t("Negócio")}</Label>
            {negocio ? (
              <div className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
                <span className="min-w-0 truncate">
                  {negocio.title}
                  {negocio.contato ? ` · ${negocio.contato.nome}` : ""}
                </span>
                <Button type="button" size="sm" variant="ghost" onClick={() => setNegocio(null)}>
                  {t("Trocar")}
                </Button>
              </div>
            ) : (
              <>
                <Input
                  id="viva-busca-negocio"
                  value={busca}
                  placeholder={t("Buscar pelo nome do negócio")}
                  onChange={(e) => setBusca(e.target.value)}
                />
                <div className="max-h-56 space-y-1 overflow-y-auto">
                  {(negocios.data ?? []).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                      onClick={() => setNegocio(n)}
                    >
                      <span className="min-w-0 truncate">{n.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{n.contato?.nome ?? ""}</span>
                    </button>
                  ))}
                  {negocios.data && negocios.data.length === 0 ? (
                    <p className="px-2 text-xs text-muted-foreground">{t("Nenhum negócio encontrado.")}</p>
                  ) : null}
                </div>
              </>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t("Plano de tarefa")}</Label>
            <Select value={planoId} onValueChange={setPlanoId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SEM_PLANO}>{t("Nenhum — usar as tarefas que o negócio já tem")}</SelectItem>
                {(planos.data ?? []).map((p) => (
                  <SelectItem key={p.plano.id} value={p.plano.id}>
                    {p.plano.nome}
                    {p.molde ? "" : ` (${t("sem roadmap configurado")})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {t("O plano é aplicado ao negócio como na automação do CRM: se ele já foi aplicado, nada se duplica.")}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="viva-meta">{t("Pacote mensal: entregas por mês (opcional)")}</Label>
            <Input
              id="viva-meta"
              inputMode="numeric"
              value={mensal}
              placeholder={t("Ex.: 8")}
              onChange={(e) => setMensal(e.target.value.replace(/\D/g, "").slice(0, 3))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onFechar}>
            {t("Cancelar")}
          </Button>
          <Button type="button" disabled={!negocio || criar.isPending} onClick={() => criar.mutate()}>
            {t("Criar roadmap")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
