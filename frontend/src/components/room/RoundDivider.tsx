export function RoundDivider({
  round,
  title,
  count,
}: {
  round: number;
  title: string;
  count: number;
}) {
  return (
    <div className="round-divider" role="separator" aria-label={`Round ${round}: ${title}`}>
      <span className="flex flex-none items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">
        <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-ion-200">
          Round {round}
        </span>
        <span className="h-3 w-px bg-white/15" aria-hidden="true" />
        <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-slate-400">
          {title}
        </span>
      </span>
      <span className="flex flex-none items-center font-mono text-[9.5px] tabular-nums text-slate-600">
        {count} {count === 1 ? 'turn' : 'turns'}
      </span>
    </div>
  );
}
