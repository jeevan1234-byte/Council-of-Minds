import { motion } from 'framer-motion';
import { AGENT_META, ROLE_ORDER } from '../../config/agents';
import { accentVars, cx } from '../../lib/council';
import { AgentAvatar } from '../ui/AgentAvatar';
import { SectionHeading } from './SectionHeading';

export function AgentShowcase({ className }: { className?: string }) {
  return (
    <section id="council" className={cx('scroll-mt-24 py-20 sm:py-28', className)} aria-labelledby="council-heading">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="The Council"
          title="Meet the five minds"
          description="Five distinct personalities with five different lenses. Together they cover the blind spots a single assistant misses."
          id="council-heading"
        />

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          {ROLE_ORDER.map((role, index) => {
            const meta = AGENT_META[role];
            return (
              <motion.article
                key={role}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                style={accentVars(meta)}
                className="group relative flex w-full flex-col gap-4 overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 transition-[background-color,border-color,transform] duration-300 hover:-translate-y-1 hover:border-white/[0.14] hover:bg-white/[0.045] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)] xl:w-[calc(20%-0.8rem)]"
              >
                <span
                  className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background: 'linear-gradient(90deg, transparent, var(--accent), transparent)',
                  }}
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                  style={{ background: `radial-gradient(circle, rgb(${meta.rgb} / 0.3), transparent 70%)` }}
                  aria-hidden="true"
                />

                <div className="flex items-center justify-between">
                  <AgentAvatar role={role} size={64} />
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-white">
                    {meta.name}
                  </h3>
                  <p
                    className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em]"
                    style={{ color: 'var(--accent)' }}
                  >
                    {meta.archetype}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-slate-300">{meta.description}</p>

                <div className="mt-auto rounded-xl border border-white/[0.06] bg-black/25 p-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
                    Signature question
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                    &ldquo;{meta.lens}&rdquo;
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
