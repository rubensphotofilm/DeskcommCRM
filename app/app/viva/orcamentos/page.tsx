import type { Metadata } from "next";

import { OrcamentosDaViva } from "./_client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orçamentos" };

/** VIVA — Orçamentos e Contratos (camada da Viva Films, `lib/viva/`). */
export default function PaginaDeOrcamentos() {
  return <OrcamentosDaViva />;
}
