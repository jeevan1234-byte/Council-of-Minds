import { motion } from 'framer-motion';
import { ArrowRight, PlayCircle, ShieldCheck, Sparkles, Waypoints } from 'lucide-react';
import { AGENT_META, ROLE_ORDER } from '../../config/agents';
import { HeroCouncil } from './HeroCouncil';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-10 pt-10 sm:pb-16 sm:pt-16" aria-labelledby="hero-heading">
      {/* ambient background */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="bg-grid absolute inset-0 opacity-70" />
        <div className="absolute -top-40 left-1/2 h-[560px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.34),transparent)] blur-2xl" />
        <div className="absolute right-[-10%] top-[22%] h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(34,211,238,0.16),transparent)] blur-2xl" />
        <div className="absolute bottom-[-10%] left-[-8%] h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(251,191,36,0.1),transparent)] blur-2xl" />
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8">
        <div className="text-center lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-2 pr-3.5 text-xs font-medium text-slate-300 backdrop-blur"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ion-500/20 text-ion-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
            </span>
            Five specialised AI agents
            <span className="text-slate-600" aria-hidden="true">·</span>
            one reasoned verdict
          </motion.div>

          <motion.h1
            id="hero-heading"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.06, ease: EASE }}
            className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-6xl lg:text-[4.15rem]"
          >
            Five Minds. One Decision.{' '}
            <span className="text-gradient block pb-1">A Council of Intelligence.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: EASE }}
            className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg lg:mx-0"
          >
            Bring a hard decision. Five AI agents — an Optimist, a Critic, a Scientist, an
            Economist and a Strategist — analyse it independently, challenge each other’s
            reasoning and return one clear verdict with confidence, dissent and next steps.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18, ease: EASE }}
            className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start"
          >
            <a href="#/council" className="btn btn-primary px-6 py-3.5 text-[15px]">
              Convene the Council
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a href="#/council?demo=1&autostart=1" className="btn btn-ghost px-6 py-3.5 text-[15px]">
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Watch Demo
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.28 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 lg:justify-start"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400/80" aria-hidden="true" />
              No sign-up · no API keys in the browser
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Waypoints className="h-3.5 w-3.5 text-ion-300/80" aria-hidden="true" />
              Live backend or clearly-labelled Demo Mode
            </span>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.34, ease: EASE }}
            className="mt-10 hidden grid-cols-3 gap-3 border-t border-white/[0.07] pt-6 text-left sm:grid"
          >
            {[
              { value: '5', label: 'Independent agent lenses' },
              { value: '3', label: 'Rounds of structured debate' },
              { value: '1', label: 'Verdict with reasons & next steps' },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd className="font-display text-3xl font-semibold tracking-[-0.03em] text-white">
                  {stat.value}
                </dd>
                <dd className="mt-1 text-xs leading-relaxed text-slate-500">{stat.label}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
          className="relative mx-auto w-full max-w-[540px] px-4 sm:px-8 lg:px-2"
        >
          <HeroCouncil />
        </motion.div>
      </div>

      {/* agent colour strip */}
      <div className="mx-auto mt-12 w-full max-w-7xl px-5 sm:mt-16 sm:px-8">
        <div className="glass flex flex-col items-stretch gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <p className="eyebrow shrink-0 px-1">In session</p>
          <ul className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
            {ROLE_ORDER.map((role) => {
              const meta = AGENT_META[role];
              return (
                <li
                  key={role}
                  className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2"
                >
                  <span
                    className="h-2 w-2 flex-none rounded-full"
                    style={{ backgroundColor: meta.accent, boxShadow: `0 0 10px ${meta.accent}` }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-slate-300">
                    {meta.shortName}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
