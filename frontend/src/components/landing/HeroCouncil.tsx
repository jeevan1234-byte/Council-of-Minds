import type { CSSProperties } from 'react';
import { AGENT_META, ROLE_ORDER } from '../../config/agents';
import { accentVars } from '../../lib/council';
import type { AgentRole } from '../../types/council';
import { AgentAvatar } from '../ui/AgentAvatar';
import { LogoMark } from '../ui/Logo';

const RADIUS_PERCENT = 38;
const SEAT_ANGLES: Record<AgentRole, number> = {
  optimist: -90,
  critic: -18,
  scientist: 54,
  economist: 126,
  strategist: 198,
};

function seatPosition(angle: number): CSSProperties {
  const radians = (angle * Math.PI) / 180;
  return {
    left: `${50 + RADIUS_PERCENT * Math.cos(radians)}%`,
    top: `${50 + RADIUS_PERCENT * Math.sin(radians)}%`,
  };
}

/** Decorative hero illustration: the five personas gathered around one core. */
export function HeroCouncil() {
  return (
    <div
      className="hero-visual select-none"
      role="img"
      aria-label="The five Council of Minds agents — Optimist, Critic, Scientist, Economist and Strategist — gathered around a central intelligence core."
    >
      <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(99,102,241,0.28),transparent_62%)] blur-2xl" />
      <div className="hero-ring inset-[4%] border border-white/[0.07]" />
      <div className="hero-ring inset-[15%] border border-dashed border-white/[0.11] hero-orbit" />
      <div className="hero-ring inset-[27%] border border-ion-400/20 hero-orbit-rev" />
      <div className="hero-ring inset-[38%] border border-white/[0.06]" />

      {/* comet markers riding the outer orbit */}
      <div className="hero-ring inset-[4%] hero-orbit" aria-hidden="true">
        <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_14px_3px_rgba(103,232,249,0.7)]" />
        <span className="absolute bottom-[6%] right-[16%] h-1.5 w-1.5 rounded-full bg-ion-300 shadow-[0_0_12px_2px_rgba(139,155,255,0.8)]" />
      </div>

      <div className="hero-core" aria-hidden="true">
        <LogoMark size={62} />
      </div>

      {ROLE_ORDER.map((role, index) => {
        const meta = AGENT_META[role];
        return (
          <div
            key={role}
            className="hero-seat"
            style={{ ...seatPosition(SEAT_ANGLES[role]), ...accentVars(meta), animationDelay: `${index * -1.4}s` }}
          >
            <span className="relative">
              <span
                className="absolute inset-0 -z-10 rounded-[34%] blur-xl opacity-70"
                style={{ background: `radial-gradient(circle, rgb(${meta.rgb} / 0.55), transparent 70%)` }}
                aria-hidden="true"
              />
              <AgentAvatar role={role} size={68} className="shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)]" />
            </span>
            <span
              className="rounded-full border border-white/10 bg-night-900/85 px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.16em] backdrop-blur"
              style={{ color: meta.accent }}
            >
              {meta.shortName}
            </span>
          </div>
        );
      })}

      {/* floating capability chips — only on wide screens where there is room */}
      <div className="glass pointer-events-none absolute left-[-3%] top-[3%] hidden items-center gap-2 rounded-2xl px-3 py-2.5 xl:flex">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-ion-500/15 text-ion-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" strokeLinecap="round" />
          </svg>
        </span>
        <span className="text-xs font-medium text-slate-200">Independent analysis</span>
      </div>
      <div className="glass pointer-events-none absolute right-[-3%] top-[3%] hidden items-center gap-2 rounded-2xl px-3 py-2.5 xl:flex">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-rose-500/15 text-rose-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 6h6l4 6-4 6H4M20 6h-6M20 18h-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="text-xs font-medium text-slate-200">Challenge &amp; rebuttal</span>
      </div>
    </div>
  );
}
