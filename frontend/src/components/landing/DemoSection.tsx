import { motion } from 'framer-motion';
import { ArrowRight, CircleDot, Clock3, PlayCircle, Sparkles } from 'lucide-react';
import { DEMO_CONSTRAINTS, DEMO_DECISION } from '../../data/demoCouncil';
import { SectionHeading } from './SectionHeading';

export function DemoSection() {
  return (
    <section id="demo" className="scroll-mt-24 py-16 sm:py-24" aria-labelledby="demo-heading">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Demo Mode"
          title="Watch a simulated council deliberate"
          description="No backend running? Demo Mode plays a complete, clearly-labelled scripted debate so you can experience assembly, the arena, the replayed transcript and the verdict."
          id="demo-heading"
        />

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="glass-deep relative mt-12 overflow-hidden rounded-[28px] p-5 sm:p-8 lg:p-10"
        >
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
            <div>
              <span className="badge badge-demo">
                <CircleDot className="h-3 w-3" aria-hidden="true" />
                Demo · Simulated data
              </span>
              <h3 className="mt-5 font-display text-2xl font-semibold tracking-[-0.02em] text-white sm:text-3xl">
                The sample decision
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-300">
                A final-year student with ₹50,000 in savings asks whether to launch a startup.
                The scripted council splits, challenges its own assumptions and converges on a
                small, gated test rather than a full launch.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                {[
                  '5 independent openings, 5 challenges, 5 rebuttals',
                  'Every turn attributed to a named persona with a target',
                  'Final verdict with confidence, key reasons, dissent and next steps',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 flex-none text-amber-300/90" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a href="#/council?demo=1&autostart=1" className="btn btn-demo px-5 py-3">
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  Watch Demo
                </a>
                <a href="#/council" className="btn btn-ghost px-5 py-3">
                  Start with your own decision
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                Demo output is scripted in the browser — never mixed with live results.
              </p>
            </div>

            <div className="rounded-3xl border border-amber-300/15 bg-gradient-to-b from-amber-300/[0.06] to-transparent p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <p className="eyebrow text-amber-200/80">Sample brief</p>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
                  <Clock3 className="h-3 w-3" aria-hidden="true" />
                  ≈ 2 min replay
                </span>
              </div>
              <p className="mt-4 font-display text-xl font-medium leading-snug tracking-[-0.01em] text-white">
                “{DEMO_DECISION}”
              </p>
              <div className="mt-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  Constraints
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {DEMO_CONSTRAINTS.map((constraint) => (
                    <span
                      key={constraint}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300"
                    >
                      {constraint}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-6 rounded-2xl border border-white/[0.07] bg-black/25 p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-200/70">
                  Scripted verdict preview
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Don’t spend the full ₹50,000. Run a 30-day pre-sale pilot capped at ₹7,500
                  and keep the rest in reserve unless five paying strangers commit.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
