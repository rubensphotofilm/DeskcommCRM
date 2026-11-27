import type { Metadata } from "next";

import { MoldesDosPlanos } from "./_client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Roadmap dos planos" };

/** VIVA — como cada Plano de tarefa aparece no roadmap (camada da Viva Films). */
export default function PaginaDosMoldes() {
  return <MoldesDosPlanos />;
}
