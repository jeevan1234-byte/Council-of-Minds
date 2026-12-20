import {
  ArrowRight,
  ChevronRight,
  FlaskConical,
  Layers,
  Sparkles,
} from 'lucide-react';
import { AGENT_ORDER, AGENTS_META, PROCESS_STEPS } from '../config/agents';
import { DEMO_SCENARIOS } from '../data/demoSessions';
import type { DebateRequest } from '../types/council';
import { AgentAvatar } from '../components/common/AgentAvatar';

interface LandingPageProps {
  onStartSession: (prefill?: DebateRequest) => void;
  onLaunchDemoScenario: (scenarioId: string) => void;
}

export function LandingPage({
  onStartSession,
  onLaunchDemoScenario,
}: LandingPageProps) {
  return (
    <div className="relative overflow-hidden">
      {/* Subtle architectural background grid */}
      <div
        className="bg-grid-subtle pointer-events-none absolute inset-x-0 top-0 h-[620px] [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]"
        aria-hidden="true"
      />

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="space-y-7 lg:col-span-7 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>Multi-Agent Adversarial Decision Intelligence</span>
            </div>

            <div className="space-y-4">
              <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.75rem]">
                Don’t ask one AI.
                <span className="mt-1 block bg-gradient-to-r from-cyan-300 via-sky-300 to-violet-300 bg-clip-text text-transparent">
                  Convene the Council.
                </span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Council of Minds pits five distinct AI intelligences against each other — challenging
                assumptions, quantifying trade-offs, and exposing blind spots — to deliver one
                calibrated, battle-tested verdict for high-stakes decisions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => onStartSession()}
                className="btn-primary !px-6 !py-3.5 !text-sm sm:!text-base"
              >
                <span>Start a Council Session</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onLaunchDemoScenario('startup-50k')}
                className="btn-secondary !px-6 !py-3.5 !text-sm sm:!text-base"
              >
                <FlaskConical className="h-4 w-4 text-amber-300" />
                <span>Explore Interactive Demo</span>
              </button>
            </div>

            {/* Quick-start scenario pills */}
            <div className="space-y-2.5 pt-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-slate-500">
                Try a sample decision
              </p>
              <div className="flex flex-wrap gap-2">
                {DEMO_SCENARIOS.map((scenario) => (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => onStartSession(scenario.request)}
                    className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-obsidian-900/75 px-3.5 py-2 text-xs text-slate-300 transition hover:border-cyan-500/45 hover:bg-slate-800/80 hover:text-white"
                  >
                    <span className="truncate max-w-[260px] sm:max-w-none">
                      “{scenario.request.decision}”
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-cyan-300" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Orbital Council Visualization */}
          <div className="relative flex items-center justify-center lg:col-span-5">
            <div className="relative h-[320px] w-[320px] sm:h-[380px] sm:w-[380px]">
              {/* Ambient halo */}
              <div className="absolute inset-8 rounded-full bg-gradient-to-tr from-cyan-500/20 via-violet-500/15 to-emerald-500/15 blur-3xl" />

              {/* Outer dashed orbit */}
              <div className="absolute inset-2 animate-spin-slow rounded-full border border-dashed border-slate-700/70" />
              {/* Inner orbit */}
              <div className="absolute inset-14 animate-spin-reverse rounded-full border border-cyan-500/20" />

              {/* Connecting radial SVG spokes */}
              <svg
                viewBox="0 0 380 380"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                {AGENT_ORDER.map((id, idx) => {
                  const angle = (Math.PI * 2 * idx) / AGENT_ORDER.length - Math.PI / 2;
                  const x2 = 190 + Math.cos(angle) * 145;
                  const y2 = 190 + Math.sin(angle) * 145;
                  return (
                    <line
                      key={id}
                      x1="190"
                      y1="190"
                      x2={x2}
                      y2={y2}
                      stroke={AGENTS_META[id].color}
                      strokeOpacity="0.28"
                      strokeWidth="1.4"
                      strokeDasharray="4 4"
                    />
                  );
                })}
              </svg>

              {/* Central Verdict Core */}
              <div className="glass-panel absolute left-1/2 top-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-cyan-400/35 text-center shadow-glow sm:h-32 sm:w-32">
                <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-cyan-300">
                  Synthesis
                </span>
                <span className="mt-1 font-display text-sm font-bold text-white sm:text-base">
                  Final Verdict
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-slate-400">
                  5 Minds · 1 Brief
                </span>
              </div>

              {/* Orbiting 5 Agent Badges */}
              {AGENT_ORDER.map((id, idx) => {
                const meta = AGENTS_META[id];
                const angle = (Math.PI * 2 * idx) / AGENT_ORDER.length - Math.PI / 2;
                const leftPct = 50 + Math.cos(angle) * 38;
                const topPct = 50 + Math.sin(angle) * 38;
                return (
                  <div
                    key={id}
                    className="glass-panel absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl p-2.5 text-center transition-transform duration-300 hover:scale-105 animate-float-slow"
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      animationDelay: `${idx * 0.55}s`,
                      boxShadow: meta.glowShadow,
                    }}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <AgentAvatar agentId={id} size="sm" />
                      <span className="whitespace-nowrap text-[10px] font-semibold text-slate-100">
                        {meta.shortName}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Five AI Agent Profiles */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
              The Five Council Seats
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
              Engineered for Productive Disagreement
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-400">
            Every decision passes through five distinct analytical lenses designed to counter
            sycophancy and single-perspective blind spots.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {AGENT_ORDER.map((id) => {
            const meta = AGENTS_META[id];
            return (
              <article
                key={id}
                className="glass-panel glass-panel-hover group relative flex h-full flex-col rounded-2xl p-5"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-0.5 rounded-t-2xl opacity-80"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${meta.color}, transparent)`,
                  }}
                />
                <div className="flex items-center gap-3">
                  <AgentAvatar agentId={id} size="md" />
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold text-white">
                      {meta.name}
                    </h3>
                    <p className={`truncate text-[11px] font-medium ${meta.text}`}>
                      {meta.archetype}
                    </p>
                  </div>
                </div>

                <p className="mt-4 flex-1 text-xs leading-relaxed text-slate-300">
                  {meta.description}
                </p>

                <div className="mt-4 border-t border-slate-800/80 pt-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Core Question
                  </p>
                  <p className="mt-1 text-[11px] italic leading-relaxed text-slate-400">
                    “{meta.signatureQuestion}”
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Decision-Making Process Explainer */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-10">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
                <Layers className="h-3.5 w-3.5" />
                Decision Protocol
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                How a Verdict Is Forged
              </h2>
            </div>
            <span className="inline-flex w-fit items-center rounded-full border border-slate-700/80 bg-obsidian-950/70 px-3 py-1 font-mono text-[11px] text-slate-400">
              POST /api/debate → structured JSON
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((item, idx) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-800/80 bg-obsidian-950/55 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-cyan-300">
                    STEP {item.step}
                  </span>
                  {idx < PROCESS_STEPS.length - 1 && (
                    <ChevronRight className="hidden h-4 w-4 text-slate-600 lg:block" />
                  )}
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-6 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-300">
              Ready to stress-test a real choice or inspect a simulated council debate?
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onLaunchDemoScenario('startup-50k')}
                className="btn-secondary !text-xs sm:!text-sm"
              >
                <FlaskConical className="h-4 w-4 text-amber-300" />
                View Demo Session
              </button>
              <button
                type="button"
                onClick={() => onStartSession()}
                className="btn-primary !text-xs sm:!text-sm"
              >
                Convene the Council
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
