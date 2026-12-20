interface ConsensusBarProps {
  support: number;
  neutral: number;
  oppose: number;
}

export function ConsensusBar({ support, neutral, oppose }: ConsensusBarProps) {
  const total = Math.max(1, support + neutral + oppose);
  const supportPct = (support / total) * 100;
  const neutralPct = (neutral / total) * 100;
  const opposePct = (oppose / total) * 100;

  return (
    <div className="space-y-2.5">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800/80 ring-1 ring-white/5">
        {support > 0 && (
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700"
            style={{ width: `${supportPct}%` }}
            title={`Support: ${support}`}
          />
        )}
        {neutral > 0 && (
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-700"
            style={{ width: `${neutralPct}%` }}
            title={`Neutral: ${neutral}`}
          />
        )}
        {oppose > 0 && (
          <div
            className="h-full bg-gradient-to-r from-rose-500 to-pink-400 transition-all duration-700"
            style={{ width: `${opposePct}%` }}
            title={`Oppose: ${oppose}`}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Support <strong className="font-mono">{support}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5 text-amber-300">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          Neutral <strong className="font-mono">{neutral}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5 text-rose-300">
          <span className="h-2 w-2 rounded-full bg-rose-400" />
          Oppose <strong className="font-mono">{oppose}</strong>
        </span>
      </div>
    </div>
  );
}
