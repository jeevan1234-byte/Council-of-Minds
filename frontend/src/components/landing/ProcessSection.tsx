import { motion } from 'framer-motion';
import {
  BrainCircuit,
  FileText,
  Footprints,
  Gauge,
  ListChecks,
  MessageSquareQuote,
  Scale,
  Swords,
  Target,
  Users,
} from 'lucide-react';
import { SectionHeading } from './SectionHeading';

const VALUE_CARDS = [
  {
    icon: Users,
    tint: 'text-sky-300 bg-sky-400/10 border-sky-400/20',
    title: 'Five independent lenses',
    body: 'Each agent commits to a stance, an argument and a confidence score on its own — before it sees what the others think.',
  },
  {
    icon: Swords,
    tint: 'text-rose-300 bg-rose-400/10 border-rose-400/20',
    title: 'Adversarial by design',
    body: 'Every agent challenges another, and every challenged agent must respond. Weak reasoning gets tested in the open.',
  },
  {
    icon: Scale,
    tint: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20',
    title: 'A verdict, not a wall of text',
    body: 'A neutral synthesis weighs the debate and returns a recommendation with reasons, a dissenting view and concrete next steps.',
  },
];

export function ValueSection() {
  return (
    <section className="py-6 sm:py-10" aria-labelledby="value-heading">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Why a council"
          title="One model can be persuasive. Five can be proven wrong."
          description="Council of Minds is built around structured disagreement, not consensus-seeking. Each agent has a different lens, a different bias and permission to push back."
          id="value-heading"
        />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {VALUE_CARDS.map((card, index) => {
            const Icon = card.icon;
            return (
              <motion.article
                key={card.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="glass group relative overflow-hidden rounded-3xl p-6 transition-colors duration-300 hover:border-white/[0.16]"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                  <Icon className="h-5 w-5 text-ion-300" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold tracking-[-0.01em] text-white">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{card.body}</p>
                <span
                  className="pointer-events-none absolute -bottom-20 -right-16 h-44 w-44 rounded-full bg-ion-500/10 blur-3xl transition-opacity duration-500 group-hover:bg-ion-500/20"
                  aria-hidden="true"
                />
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    icon: BrainCircuit,
    title: 'Frame the decision',
    body: 'You state the decision, the context around it and any constraints that cannot move. The brief is sent to the council API.',
  },
  {
    icon: Users,
    title: 'Independent analysis',
    body: 'All five agents analyse the brief in parallel, each from its own lens. None of them sees the others’ answers.',
  },
  {
    icon: Swords,
    title: 'Challenge & rebuttal',
    body: 'Every agent challenges another’s assumption, then every challenged agent responds — defending or revising its position.',
  },
  {
    icon: Scale,
    title: 'The verdict',
    body: 'A neutral synthesizer weighs the arguments and returns a recommendation, confidence, key reasons, dissent and next steps.',
  },
];

const VERDICT_FIELDS = [
  { icon: Target, label: 'Recommendation', note: 'The concrete course of action the council advises.' },
  { icon: Gauge, label: 'Confidence', note: 'A 0–100% score reflecting evidence quality and disagreement.' },
  { icon: FileText, label: 'Summary', note: 'Why the council landed where it did.' },
  { icon: ListChecks, label: 'Key reasons', note: 'The main arguments that carried the decision.' },
  { icon: MessageSquareQuote, label: 'Dissenting view', note: 'The strongest minority position, or none when the council agrees.' },
  { icon: Footprints, label: 'Next steps', note: 'Concrete, low-cost actions to test or implement the verdict.' },
];

export function ProcessSection({ className }: { className?: string }) {
  return (
    <section id="process" className={`scroll-mt-24 py-20 sm:py-28 ${className ?? ''}`} aria-labelledby="process-heading">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From a hard question to a reasoned verdict"
          description="One request triggers a full deliberation. Here is what happens inside the council — and exactly what comes back."
          id="process-heading"
        />

        <div className="mt-14 grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
          <ol className="relative space-y-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.li
                  key={step.title}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.5, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 sm:gap-5 sm:p-5"
                >
                  <div className="relative flex flex-col items-center">
                    <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl border border-ion-400/25 bg-ion-500/10 text-ion-300">
                      <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    {index < STEPS.length - 1 && (
                      <span
                        className="absolute top-12 hidden h-[calc(100%-0.5rem)] w-px bg-gradient-to-b from-ion-400/30 to-transparent sm:block"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[10px] font-medium tracking-[0.18em] text-slate-500">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-white">
                        {step.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{step.body}</p>
                  </div>
                </motion.li>
              );
            })}
          </ol>

          <motion.aside
            id="verdict-anatomy"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="glass-deep relative scroll-mt-24 overflow-hidden rounded-3xl p-5 sm:p-7"
            aria-labelledby="anatomy-heading"
          >
            <span
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ion-400/70 to-transparent"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Anatomy of a verdict</p>
                <h3 id="anatomy-heading" className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-white">
                  What you walk away with
                </h3>
              </div>
              <span className="hidden h-11 w-11 flex-none place-items-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300 sm:grid">
                <Scale className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
            </div>

            <ul className="mt-6 space-y-1">
              {VERDICT_FIELDS.map((field) => {
                const Icon = field.icon;
                return (
                  <li
                    key={field.label}
                    className="flex gap-3.5 rounded-2xl px-2 py-3 transition-colors duration-200 hover:bg-white/[0.035]"
                  >
                    <span className="mt-0.5 grid h-8 w-8 flex-none place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-ion-300">
                      <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-100">{field.label}</p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-slate-400">{field.note}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="mt-4 border-t border-white/[0.07] pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
              Every field comes straight from the API response.
            </p>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
