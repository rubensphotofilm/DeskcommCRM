import type { Metadata } from "next";

import { RoadmapDoProjeto } from "./_client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Roadmap" };

/** VIVA — o roadmap de um projeto (camada da Viva Films, `lib/viva/`). */
export default async function PaginaDoRoadmap({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoadmapDoProjeto id={id} />;
}
