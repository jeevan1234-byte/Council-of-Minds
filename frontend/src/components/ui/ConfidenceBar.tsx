import { motion } from 'framer-motion';
import { Gauge, ListChecks, MessageSquareQuote, Target } from 'lucide-react';
import type { Verdict } from '../../types/council';
import { confidenceBand, cx, toPercent } from '../../lib/council';

export function ConfidenceRing({
  confidence,
  size = 120,
  label = 'Confidence',
}: {
  confidence: number;
  size?: number;
  label?: string;
}) {
  const percent = toPercent(confidence);
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const dash = (percent / 100) * circumference;
  return (
    <div
      className="relative inline-flex flex-none items-center justify-center"
      role="img"
      aria-label={`${label}: ${percent} percent`}
    >
      <svg width={size} height={size} viewBox="0 0 120 120" className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="confidence-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8b9bff" />
            <stop offset="55%" stopColor="#67e8f9" />
            <stop offset="100%" stopColor="#6ee7b7" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <motion.circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="url(#confidence-gradient)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          initial={{ strokeDasharray: `0 ${circumference}` }}
          animate={{ strokeDasharray: `${dash} ${circumference - dash}` }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.03em] text-white">
          {percent}%
        </span>
        <span className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.16em] text-slate-500">
          {label}
        </span>
      </span>
    </div>
  );
}

export function ConfidenceBar({
  confidence,
  className,
}: {
  confidence: number;
  className?: string;
}) {
  const percent = toPercent(confidence);
  return (
    <div
      className={cx('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label="Confidence"
    >
      <span
        className="block h-full rounded-full bg-gradient-to-r from-ion-400 to-cyan-300"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

/** Compact verdict summary used outside the verdict dashboard (e.g. landing). */
export function VerdictHighlights({ verdict }: { verdict: Verdict }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-ion-300" aria-hidden="true" />
          <p className="eyebrow">Recommendation</p>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-100">{verdict.recommendation}</p>
      </div>
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          <p className="eyebrow">Key reasons</p>
        </div>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
          {verdict.key_reasons.slice(0, 3).map((reason) => (
            <li key={reason} className="flex gap-2">
              <span className="mt-2 h-1 w-1 flex-none rounded-full bg-emerald-300/80" aria-hidden="true" />
              {reason}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:col-span-2">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          <p className="eyebrow">{confidenceBand(verdict.confidence)}</p>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{verdict.summary}</p>
        <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
          <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 flex-none text-rose-300" aria-hidden="true" />
          <span>
            <span className="font-medium text-slate-300">Dissent: </span>
            {verdict.dissent ?? 'No dissenting view recorded.'}
          </span>
        </div>
      </div>
    </div>
  );
}
