/**
 * VIVA — peças pequenas das telas da Viva, no estilo do CRM.
 */
export function BarraDeProgresso({ percentual, rotulo }: { percentual: number; rotulo?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(percentual)));
  return (
    <div className="flex items-center gap-2" aria-label={rotulo} role="img">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${p}%` }} />
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{p}%</span>
    </div>
  );
}

/** AAAA-MM-DD → DD/MM (ou DD/MM/AAAA fora do ano corrente). */
export function dataCurta(iso: string): string {
  const [a, m, d] = iso.split("-");
  if (!a || !m || !d) return iso;
  return a === String(new Date().getFullYear()) ? `${d}/${m}` : `${d}/${m}/${a}`;
}
