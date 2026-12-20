import { ArrowRight, PlayCircle } from 'lucide-react';
import { AGENT_META, ROLE_ORDER } from '../../config/agents';

export function CtaBand() {
  return (
    <section className="py-16 sm:py-24" aria-labelledby="cta-heading">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="sheen relative overflow-hidden rounded-[32px] border border-ion-400/20 bg-[linear-gradient(150deg,#131c3d_0%,#0a1024_48%,#060913_100%)] px-6 py-12 text-center shadow-[0_50px_120px_-60px_rgba(109,124,255,0.8)] sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_50%_0%,rgba(109,124,255,0.28),transparent_70%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ion-300/70 to-transparent"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-2xl">
            <div className="mb-6 flex items-center justify-center gap-2" aria-hidden="true">
              {ROLE_ORDER.map((role) => (
                <span
                  key={role}
                  className="h-1.5 w-8 rounded-full"
                  style={{ backgroundColor: AGENT_META[role].accent, opacity: 0.85 }}
                />
              ))}
            </div>
            <p className="eyebrow text-ion-200/80">Your decision deserves a debate</p>
            <h2
              id="cta-heading"
              className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl"
            >
              Stop deciding alone.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Put your next hard choice in front of five different minds. State the decision,
              add your context and constraints, and watch the council work.
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <a href="#/council" className="btn btn-primary px-6 py-3.5 text-[15px]">
                Convene the Council
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="#/council?demo=1&autostart=1" className="btn btn-ghost px-6 py-3.5 text-[15px]">
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Watch the Demo
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] py-10">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <p className="font-display text-base font-semibold tracking-[-0.01em] text-white">
            Council of Minds
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Five perspectives. Structured disagreement. One reasoned verdict. Built as a
            transparent interface to the Council of Minds debate API.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm text-slate-400 md:items-end">
          <a href="#council" className="transition-colors hover:text-white">The Council</a>
          <a href="#process" className="transition-colors hover:text-white">How it works</a>
          <a href="#/council?demo=1&autostart=1" className="transition-colors hover:text-white">Watch Demo</a>
        </div>
      </div>
      <div className="mx-auto mt-8 flex w-full max-w-7xl flex-col gap-2 border-t border-white/[0.05] px-5 pt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>Council of Minds · Decision Intelligence</span>
        <span>Live results come from /api/debate · Demo Mode is simulated</span>
      </div>
    </footer>
  );
}
