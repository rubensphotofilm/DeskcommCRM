"use client";

/**
 * VIVA — Orçamentos e Contratos: o Precifica Viva embutido no CRM.
 *
 * Primeira versão: o app do Precifica roda numa moldura com as cores e a fonte
 * do CRM (crm-tema.css) e os dados no banco do CRM (`/api/v1/viva/precifica/*`).
 * As telas serão reescritas em React uma a uma; até lá, esta moldura é a porta.
 *
 * Por que `srcDoc` e não `src`: o CRM manda `X-Frame-Options: DENY` em toda
 * página (next.config.ts), e abrir uma exceção ali mexeria num arquivo do CRM
 * vigiado por teste. O documento em `srcDoc` não é navegação HTTP, então o
 * DENY não se aplica; ele herda a origem do CRM (sessão e rotas funcionam), e
 * os scripts e estilos vêm de `/viva/precifica/` pela `<base>`.
 */
import { useEffect, useState } from "react";

import { useT } from "@/hooks/i18n/useT";

const PASTA = "/viva/precifica/";

export function OrcamentosDaViva() {
  const t = useT();
  const [doc, setDoc] = useState<string | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    fetch(`${PASTA}index.html`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((html) => {
        if (vivo) setDoc(html.replace(/<head>/i, `<head><base href="${PASTA}">`));
      })
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
    };
  }, []);

  return (
    <div className="-m-4 flex h-[calc(100%+2rem)] min-h-[560px] flex-col sm:-m-6 sm:h-[calc(100%+3rem)]">
      {erro ? (
        <p className="p-6 text-sm text-muted-foreground">{t("Não foi possível abrir os orçamentos. Recarregue a página.")}</p>
      ) : doc ? (
        <iframe srcDoc={doc} title={t("Orçamentos e contratos")} className="min-h-0 w-full flex-1 border-0 bg-background" />
      ) : null}
    </div>
  );
}
