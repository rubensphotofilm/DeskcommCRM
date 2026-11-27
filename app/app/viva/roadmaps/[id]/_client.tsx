"use client";
/**
 * VIVA — O ROADMAP DE UM PROJETO, na visão da equipe.
 *
 * Quem marca uma etapa como feita é a tela de Tarefas do CRM, como sempre. Aqui
 * se decide o que o CLIENTE vê (cada etapa pode fugir do molde do plano), quem
 * recebe os avisos e por qual canal. Nada nesta tela altera a tarefa.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";
import { copyToClipboard } from "@/lib/clipboard";
import {
  ArrowBendUpLeft,
  ArrowSquareOut,
  CheckCircle,
  Copy,
  Eye,
  EyeSlash,
  PencilSimple,
  Plus,
  Trash,
  Warning,
} from "@/lib/ui/icons";
import type { FaseMontada, PassoMontado, RoadmapMontado } from "@/lib/viva/roadmap/montar";
import type { LinhaDoRoadmap } from "@/lib/viva/roadmap/schemas";

import { BarraDeProgresso, dataCurta } from "../../_components/comum";

interface Aviso {
  id: string;
  task_id: string | null;
  motivo: string;
  canal: string;
  destino: string;
  status: string;
  detalhe: string | null;
  created_at: string;
}

interface Visao {
  roadmap: LinhaDoRoadmap;
  negocio: { id: string; title: string; status: string; contato: { nome: string; email: string | null; telefone: string | null } | null } | null;
  montado: RoadmapMontado;
  link: string;
  fases_disponiveis: Array<{ id: string; nome: string }>;
  avisos: Aviso[];
}

const SEM_FASE = "__sem_fase__";

export function RoadmapDoProjeto({ id }: { id: string }) {
  const t = useT();
  const chave = ["viva", "roadmap", id];
  const q = useQuery({
    queryKey: chave,
    queryFn: async () => (await apiClient.get<{ data: Visao }>(`/api/v1/viva/roadmaps/${id}`)).data,
  });
  const [editando, setEditando] = useState<PassoMontado | null>(null);

  if (q.isLoading) return <div className="mx-auto max-w-5xl p-6"><Skeleton className="h-64 w-full" /></div>;
  if (q.isError || !q.data) {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <Card role="alert" className="space-y-2 p-4 text-sm">
          <p>{t("Não foi possível carregar este roadmap.")}</p>
          <Button type="button" variant="outline" onClick={() => void q.refetch()}>
            {t("Tentar de novo")}
          </Button>
        </Card>
      </div>
    );
  }
  const v = q.data;
  const titulo = (v.roadmap.titulo ?? "").trim() || v.negocio?.title || t("Projeto");

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <Link href="/app/viva/roadmaps" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowBendUpLeft size={14} aria-hidden />
        {t("Roadmaps")}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
          <p className="text-sm text-muted-foreground">
            {v.negocio?.contato?.nome ?? t("Sem contato")}
            {v.negocio ? (
              <>
                {" · "}
                <Link className="underline underline-offset-2" href={`/app/leads/${v.negocio.id}`}>
                  {t("abrir o negócio")}
                </Link>
              </>
            ) : null}
          </p>
        </div>
        <LinkDoCliente link={v.link} ativo={v.roadmap.ativo} />
      </header>

      <Card className="space-y-2 p-4">
        <BarraDeProgresso percentual={v.montado.percentual} rotulo={t("Andamento")} />
        <p className="text-xs text-muted-foreground">
          {v.montado.feitos}/{v.montado.total} {t("etapas concluídas")}
          {v.montado.entregasDoMes
            ? ` · ${v.montado.entregasDoMes.feitas}/${v.montado.entregasDoMes.meta} ${t("entregas no mês")}`
            : ""}
          {" · "}
          {t("Para concluir uma etapa, marque a tarefa como feita em Tarefas.")}
        </p>
      </Card>

      {v.montado.total === 0 ? (
        <Card className="p-4 text-sm text-muted-foreground">
          {t("Este negócio ainda não tem tarefas. Aplique um plano de tarefa ou crie tarefas no negócio.")}
        </Card>
      ) : null}

      {v.montado.fases.map((f) => (
        <BlocoDaFase key={f.id} fase={f} onEditar={setEditando} />
      ))}
      {v.montado.semFase.length > 0 ? (
        <BlocoDaFase
          fase={{ id: SEM_FASE, nome: t("Sem fase"), passos: v.montado.semFase, inicio: null, fim: null, feitos: 0, total: 0, situacao: "futura" }}
          onEditar={setEditando}
          semResumo
        />
      ) : null}

      <ConfigDosAvisos visao={v} />
      <HistoricoDeAvisos avisos={v.avisos} />
      <ZonaDeRisco id={id} />

      <EditarEtapa passo={editando} fases={v.fases_disponiveis} onFechar={() => setEditando(null)} chave={chave} />
    </div>
  );
}

function LinkDoCliente({ link, ativo }: { link: string; ativo: boolean }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!ativo ? <Badge variant="neutral">{t("Link pausado")}</Badge> : null}
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          void copyToClipboard(link).then((copiou) =>
            copiou ? toast.success(t("Link do cliente copiado.")) : toast.error(t("Não foi possível copiar.")),
          );
        }}
      >
        <Copy size={16} aria-hidden />
        {t("Copiar link do cliente")}
      </Button>
      <Button asChild variant="ghost">
        <a href={link} target="_blank" rel="noopener noreferrer">
          <ArrowSquareOut size={16} aria-hidden />
          {t("Ver como o cliente")}
        </a>
      </Button>
    </div>
  );
}

function BlocoDaFase({
  fase,
  onEditar,
  semResumo,
}: {
  fase: FaseMontada;
  onEditar: (p: PassoMontado) => void;
  semResumo?: boolean;
}) {
  const t = useT();
  return (
    <Card className="p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">{fase.nome}</h2>
        {!semResumo ? (
          <span className="text-xs text-muted-foreground">
            {fase.inicio ? dataCurta(fase.inicio) : ""}
            {fase.fim && fase.fim !== fase.inicio ? ` – ${dataCurta(fase.fim)}` : ""}
            {" · "}
            {fase.feitos}/{fase.total}
          </span>
        ) : null}
      </div>
      <ul className="divide-y">
        {fase.passos.map((p) => (
          <li key={p.taskId} className="flex items-center gap-3 py-2">
            {p.feito ? (
              <CheckCircle size={18} weight="fill" className="shrink-0 text-primary" aria-label={t("Feita")} />
            ) : p.atrasado ? (
              <Warning size={18} className="shrink-0 text-destructive" aria-label={t("Atrasada")} />
            ) : (
              <span className="inline-block h-[18px] w-[18px] shrink-0 rounded-full border-2" aria-label={t("Em aberto")} />
            )}
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm ${p.feito ? "text-muted-foreground line-through" : ""}`}>{p.tituloInterno}</p>
              {p.visivel && p.titulo !== p.tituloInterno ? (
                <p className="truncate text-xs text-muted-foreground">
                  {t("O cliente vê")}: {p.titulo}
                </p>
              ) : null}
            </div>
            {p.entrega ? <Badge variant="info">{t("Entrega")}</Badge> : null}
            <span className={`w-14 shrink-0 text-right text-xs tabular-nums ${p.atrasado ? "text-destructive" : "text-muted-foreground"}`}>
              {p.prazo ? dataCurta(p.prazo) : "—"}
            </span>
            <span className="shrink-0 text-muted-foreground" title={p.visivel ? t("O cliente vê esta etapa") : t("Só a equipe vê esta etapa")}>
              {p.visivel ? <Eye size={16} aria-label={t("Visível ao cliente")} /> : <EyeSlash size={16} aria-label={t("Interna")} />}
            </span>
            <Button type="button" size="icon" variant="ghost" aria-label={t("Editar etapa")} onClick={() => onEditar(p)}>
              <PencilSimple size={16} aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function EditarEtapa({
  passo,
  fases,
  onFechar,
  chave,
}: {
  passo: PassoMontado | null;
  fases: Array<{ id: string; nome: string }>;
  onFechar: () => void;
  chave: string[];
}) {
  const t = useT();
  const qc = useQueryClient();
  const [visivel, setVisivel] = useState(false);
  const [nome, setNome] = useState("");
  const [fase, setFase] = useState(SEM_FASE);
  const [entrega, setEntrega] = useState(false);

  useEffect(() => {
    if (!passo) return;
    setVisivel(passo.visivel);
    setNome(passo.titulo === passo.tituloInterno ? "" : passo.titulo);
    setFase(passo.faseId ?? SEM_FASE);
    setEntrega(passo.entrega);
  }, [passo]);

  const salvar = useMutation({
    mutationFn: async (corpo: Record<string, unknown>) =>
      apiClient.put(`/api/v1/viva/tarefas/${passo!.taskId}`, corpo),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chave });
      onFechar();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : t("Não foi possível salvar.")),
  });

  return (
    <Dialog open={passo !== null} onOpenChange={(v) => (!v ? onFechar() : undefined)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Etapa no roadmap")}</DialogTitle>
          <DialogDescription>{passo?.tituloInterno}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="viva-etapa-visivel">{t("O cliente vê esta etapa")}</Label>
            <Switch id="viva-etapa-visivel" checked={visivel} onCheckedChange={setVisivel} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="viva-etapa-nome">{t("Nome para o cliente")}</Label>
            <Input
              id="viva-etapa-nome"
              value={nome}
              maxLength={160}
              placeholder={passo?.tituloInterno}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("Fase")}</Label>
            <Select value={fase} onValueChange={setFase}>
              <SelectTrigger>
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
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="viva-etapa-entrega">{t("Conta como entrega do mês")}</Label>
            <Switch id="viva-etapa-entrega" checked={entrega} onCheckedChange={setEntrega} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={salvar.isPending}
            onClick={() => salvar.mutate({ visivel: null, titulo_cliente: null, fase_id: null, entrega: null })}
          >
            {t("Voltar ao padrão do plano")}
          </Button>
          <Button
            type="button"
            disabled={salvar.isPending}
            onClick={() =>
              salvar.mutate({
                visivel,
                titulo_cliente: nome.trim() || null,
                fase_id: fase === SEM_FASE ? null : fase,
                entrega,
              })
            }
          >
            {t("Salvar")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface Pessoa {
  nome: string;
  email: string | null;
  telefone: string | null;
}

function ConfigDosAvisos({ visao }: { visao: Visao }) {
  const t = useT();
  const qc = useQueryClient();
  const r = visao.roadmap;
  const [estado, setEstado] = useState({
    ativo: r.ativo,
    avisar_email: r.avisar_email,
    avisar_whatsapp: r.avisar_whatsapp,
    avisar_contato: r.avisar_contato,
    lembrar_dias: String(r.lembrar_dias),
    titulo: r.titulo ?? "",
    meta_entregas: r.meta_entregas ? String(r.meta_entregas) : "",
    destinatarios: (r.destinatarios ?? []) as Pessoa[],
  });

  const salvar = useMutation({
    mutationFn: async () => {
      const meta = Number(estado.meta_entregas);
      return apiClient.patch(`/api/v1/viva/roadmaps/${r.id}`, {
        ativo: estado.ativo,
        avisar_email: estado.avisar_email,
        avisar_whatsapp: estado.avisar_whatsapp,
        avisar_contato: estado.avisar_contato,
        lembrar_dias: Math.max(0, Math.min(30, Number(estado.lembrar_dias) || 0)),
        titulo: estado.titulo.trim() || null,
        meta_entregas: Number.isInteger(meta) && meta > 0 ? meta : null,
        destinatarios: estado.destinatarios
          .map((d) => ({ nome: d.nome.trim(), email: d.email?.trim() || null, telefone: d.telefone?.trim() || null }))
          .filter((d) => d.email || d.telefone),
      });
    },
    onSuccess: () => {
      toast.success(t("Configuração salva."));
      void qc.invalidateQueries({ queryKey: ["viva", "roadmap", r.id] });
      void qc.invalidateQueries({ queryKey: ["viva", "roadmaps"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : t("Não foi possível salvar.")),
  });

  const contato = visao.negocio?.contato;
  const set = <K extends keyof typeof estado>(k: K, valor: (typeof estado)[K]) => setEstado((s) => ({ ...s, [k]: valor }));

  return (
    <Card className="space-y-4 p-4">
      <div>
        <h2 className="font-medium">{t("Avisos ao cliente")}</h2>
        <p className="text-xs text-muted-foreground">
          {t("O cliente recebe um aviso quando uma etapa visível é concluída e um lembrete antes do prazo. O WhatsApp sai pelo número conectado no CRM e não sai entre 21h e 8h.")}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Linha rotulo={t("Roadmap ativo (link e avisos)")} id="viva-ativo" valor={estado.ativo} onChange={(x) => set("ativo", x)} />
        <Linha rotulo={t("Avisar por e-mail")} id="viva-email" valor={estado.avisar_email} onChange={(x) => set("avisar_email", x)} />
        <Linha rotulo={t("Avisar por WhatsApp")} id="viva-wpp" valor={estado.avisar_whatsapp} onChange={(x) => set("avisar_whatsapp", x)} />
        <Linha
          rotulo={contato ? `${t("Avisar o contato do negócio")} (${contato.nome})` : t("Avisar o contato do negócio")}
          id="viva-contato"
          valor={estado.avisar_contato}
          onChange={(x) => set("avisar_contato", x)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="viva-titulo">{t("Nome do projeto para o cliente")}</Label>
          <Input id="viva-titulo" value={estado.titulo} placeholder={visao.negocio?.title} onChange={(e) => set("titulo", e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="viva-lembrar">{t("Lembrete (dias antes do prazo)")}</Label>
          <Input
            id="viva-lembrar"
            inputMode="numeric"
            value={estado.lembrar_dias}
            onChange={(e) => set("lembrar_dias", e.target.value.replace(/\D/g, "").slice(0, 2))}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="viva-meta-ed">{t("Entregas por mês (pacote mensal)")}</Label>
          <Input
            id="viva-meta-ed"
            inputMode="numeric"
            value={estado.meta_entregas}
            onChange={(e) => set("meta_entregas", e.target.value.replace(/\D/g, "").slice(0, 3))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t("Outras pessoas que recebem os avisos")}</Label>
        {estado.destinatarios.map((d, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <Input
              aria-label={t("Nome")}
              placeholder={t("Nome")}
              value={d.nome}
              onChange={(e) => set("destinatarios", estado.destinatarios.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))}
            />
            <Input
              aria-label={t("E-mail")}
              placeholder={t("E-mail")}
              value={d.email ?? ""}
              onChange={(e) => set("destinatarios", estado.destinatarios.map((x, j) => (j === i ? { ...x, email: e.target.value } : x)))}
            />
            <Input
              aria-label={t("WhatsApp com DDI")}
              placeholder={t("WhatsApp com DDI")}
              value={d.telefone ?? ""}
              onChange={(e) => set("destinatarios", estado.destinatarios.map((x, j) => (j === i ? { ...x, telefone: e.target.value } : x)))}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={t("Remover")}
              onClick={() => set("destinatarios", estado.destinatarios.filter((_, j) => j !== i))}
            >
              <Trash size={16} aria-hidden />
            </Button>
          </div>
        ))}
        {estado.destinatarios.length < 10 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => set("destinatarios", [...estado.destinatarios, { nome: "", email: "", telefone: "" }])}
          >
            <Plus size={14} aria-hidden />
            {t("Adicionar pessoa")}
          </Button>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button type="button" disabled={salvar.isPending} onClick={() => salvar.mutate()}>
          {t("Salvar configuração")}
        </Button>
      </div>
    </Card>
  );
}

function Linha({ rotulo, id, valor, onChange }: { rotulo: string; id: string; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-3">
      <Label htmlFor={id} className="text-sm font-normal">
        {rotulo}
      </Label>
      <Switch id={id} checked={valor} onCheckedChange={onChange} />
    </div>
  );
}

function HistoricoDeAvisos({ avisos }: { avisos: Aviso[] }) {
  const t = useT();
  const tagIdioma = useTagDeIdioma();
  const motivo: Record<string, string> = {
    concluido: t("Etapa concluída"),
    lembrete: t("Lembrete"),
    manual: t("Manual"),
    atraso: t("Atraso"),
  };
  const status: Record<string, string> = {
    enviado: t("Enviado"),
    falhou: t("Falhou"),
    simulado: t("Não enviado: canal sem configuração"),
  };
  return (
    <Card className="p-4">
      <h2 className="mb-2 font-medium">{t("Avisos enviados")}</h2>
      {avisos.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("Nenhum aviso ainda.")}</p>
      ) : (
        <ul className="divide-y text-sm">
          {avisos.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {motivo[a.motivo] ?? a.motivo} · {a.canal === "email" ? t("E-mail") : "WhatsApp"} · {a.destino}
              </span>
              <span className={`text-xs ${a.status === "falhou" ? "text-destructive" : "text-muted-foreground"}`}>
                {status[a.status] ?? a.status} · {new Date(a.created_at).toLocaleString(tagIdioma)}
                {a.status === "falhou" && a.detalhe ? ` · ${a.detalhe}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function ZonaDeRisco({ id }: { id: string }) {
  const t = useT();
  const qc = useQueryClient();
  const router = useRouter();
  const [confirmar, setConfirmar] = useState<"link" | "apagar" | null>(null);

  const novoLink = useMutation({
    mutationFn: async () => apiClient.patch(`/api/v1/viva/roadmaps/${id}`, { novo_link: true }),
    onSuccess: () => {
      toast.success(t("Link trocado. O endereço antigo deixou de abrir."));
      void qc.invalidateQueries({ queryKey: ["viva", "roadmap", id] });
      setConfirmar(null);
    },
  });
  const apagar = useMutation({
    mutationFn: async () => apiClient.delete(`/api/v1/viva/roadmaps/${id}`),
    onSuccess: () => {
      toast.success(t("Roadmap apagado. As tarefas do negócio continuam lá."));
      void qc.invalidateQueries({ queryKey: ["viva", "roadmaps"] });
      router.push("/app/viva/roadmaps");
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : t("Não foi possível apagar.")),
  });

  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="text-sm text-muted-foreground">
        {t("Trocar o link faz o endereço antigo parar de abrir. Apagar o roadmap não apaga nenhuma tarefa.")}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => setConfirmar("link")}>
          {t("Trocar link")}
        </Button>
        <Button type="button" variant="destructive" onClick={() => setConfirmar("apagar")}>
          {t("Apagar roadmap")}
        </Button>
      </div>
      <Dialog open={confirmar !== null} onOpenChange={(v) => (!v ? setConfirmar(null) : undefined)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{confirmar === "link" ? t("Trocar o link do cliente?") : t("Apagar este roadmap?")}</DialogTitle>
            <DialogDescription>
              {confirmar === "link"
                ? t("Quem tem o link antigo deixa de ver o projeto. Envie o novo link ao cliente.")
                : t("O link do cliente para de abrir e os avisos param. As tarefas do negócio não mudam.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmar(null)}>
              {t("Cancelar")}
            </Button>
            <Button
              type="button"
              variant={confirmar === "apagar" ? "destructive" : "default"}
              disabled={novoLink.isPending || apagar.isPending}
              onClick={() => (confirmar === "link" ? novoLink.mutate() : apagar.mutate())}
            >
              {confirmar === "link" ? t("Trocar link") : t("Apagar")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
