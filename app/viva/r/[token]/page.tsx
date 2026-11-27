/**
 * VIVA — O ROADMAP QUE O CLIENTE ABRE, sem login.
 *
 * O token de 144 bits no endereço é a única credencial: a página lê pelo admin
 * client filtrando pelo token, e só mostra o que está marcado como visível, com
 * o nome para o cliente. Roadmap pausado ou apagado = 404. Nada aqui escreve.
 *
 * Fora de `app/app/**` de propósito: lá toda rota exige sessão. A entrada em
 * `lib/auth/public-paths.ts` deixa o proxy passar só este formato de endereço.
 * O idioma vem de `?lang=es` (padrão: português) — os idiomas visíveis do CRM.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { tagDeIdioma } from "@/lib/i18n/datas";
import { traduzir } from "@/lib/i18n/dicionario";
import type { Idioma } from "@/lib/i18n/idiomas";
import { createAdminClient } from "@/lib/supabase/admin";
import { lerRoadmapPorToken, montarVisao, tituloDoProjeto } from "@/lib/viva/roadmap/dados";
import type { FaseMontada } from "@/lib/viva/roadmap/montar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Acompanhe o seu projeto",
  robots: { index: false, follow: false },
};

function idiomaDoPedido(lang: string | undefined): Idioma {
  if (lang === "es") return "es";
  return "pt-BR";
}

function dataLocal(iso: string, idioma: Idioma): string {
  const d = new Date(iso + "T12:00:00Z");
  return d.toLocaleDateString(tagDeIdioma(idioma), {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

export default async function RoadmapDoCliente({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { token } = await params;
  const { lang } = await searchParams;
  const idioma = idiomaDoPedido(lang);
  const t = (s: string) => traduzir(s, idioma);

  const db = createAdminClient();
  const roadmap = await lerRoadmapPorToken(db, token);
  if (!roadmap) notFound();
  const v = await montarVisao(db, roadmap, { paraCliente: true });
  const m = v.montado;
  const titulo = tituloDoProjeto(v);

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="space-y-1">
          {v.empresa ? <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{v.empresa}</p> : null}
          <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
          <p className="text-sm text-muted-foreground">{t("Acompanhe aqui o andamento do seu projeto.")}</p>
        </header>

        <section className="space-y-2 rounded-xl border bg-card p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium">{t("Andamento")}</span>
            <span className="text-2xl font-semibold tabular-nums">{m.percentual}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${m.percentual}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            {m.feitos}/{m.total} {t("etapas concluídas")}
            {m.entregasDoMes ? ` · ${m.entregasDoMes.feitas}/${m.entregasDoMes.meta} ${t("entregas no mês")}` : ""}
          </p>
          {m.proximo ? (
            <p className="text-sm">
              <span className="text-muted-foreground">{t("Próxima etapa")}: </span>
              {m.proximo.titulo}
              {m.proximo.prazo ? ` · ${dataLocal(m.proximo.prazo, idioma)}` : ""}
            </p>
          ) : m.total > 0 ? (
            <p className="text-sm font-medium">{t("Projeto concluído. Obrigado!")}</p>
          ) : null}
        </section>

        {m.fases.map((f) => (
          <Fase key={f.id} fase={f} t={t} idioma={idioma} />
        ))}
        {m.semFase.length > 0 ? (
          <Fase
            fase={{ id: "outras", nome: t("Outras etapas"), passos: m.semFase, inicio: null, fim: null, feitos: 0, total: 0, situacao: "futura" }}
            t={t}
            idioma={idioma}
          />
        ) : null}

        {m.total === 0 ? (
          <p className="rounded-xl border p-5 text-sm text-muted-foreground">{t("As etapas do projeto aparecem aqui em breve.")}</p>
        ) : null}

        <footer className="pt-4 text-center text-xs text-muted-foreground">
          {t("Esta página se atualiza sozinha conforme o projeto avança.")}
        </footer>
      </div>
    </main>
  );
}

function Fase({ fase, t, idioma }: { fase: FaseMontada; t: (s: string) => string; idioma: Idioma }) {
  const selo =
    fase.situacao === "feita" ? t("Concluída") : fase.situacao === "andamento" ? t("Em andamento") : t("A seguir");
  return (
    <section className="rounded-xl border bg-card p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-medium">{fase.nome}</h2>
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            fase.situacao === "feita"
              ? "bg-primary text-primary-foreground"
              : fase.situacao === "andamento"
                ? "border border-primary text-foreground"
                : "bg-muted text-muted-foreground"
          }`}
        >
          {selo}
        </span>
      </div>
      <ol className="space-y-2">
        {fase.passos.map((p) => (
          <li key={p.taskId} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden
              className={`inline-block h-3 w-3 shrink-0 rounded-full ${p.feito ? "bg-primary" : "border-2 border-muted-foreground/40"}`}
            />
            <span className={`flex-1 ${p.feito ? "text-muted-foreground" : ""}`}>{p.titulo}</span>
            <span className="text-xs tabular-nums text-muted-foreground">
              {p.feito ? t("feito") : p.prazo ? dataLocal(p.prazo, idioma) : ""}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
