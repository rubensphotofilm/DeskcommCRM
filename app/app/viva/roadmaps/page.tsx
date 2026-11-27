import type { Metadata } from "next";

import { RoadmapsDaViva } from "./_client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Roadmaps" };

/** VIVA — a lista de roadmaps (camada da Viva Films, `lib/viva/`). */
export default function PaginaDeRoadmaps() {
  return <RoadmapsDaViva />;
}
