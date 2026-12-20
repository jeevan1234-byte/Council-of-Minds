import { cx } from '../../lib/council';

export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  align = 'center',
  className,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  id?: string;
  align?: 'center' | 'left';
  className?: string;
}) {
  return (
    <div
      className={cx(
        'max-w-2xl',
        align === 'center' ? 'mx-auto text-center' : 'text-left',
        className,
      )}
    >
      <p className="eyebrow inline-flex items-center gap-2">
        <span className="h-px w-6 bg-gradient-to-r from-transparent to-ion-400/80" aria-hidden="true" />
        {eyebrow}
        <span className="h-px w-6 bg-gradient-to-l from-transparent to-ion-400/80" aria-hidden="true" />
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]"
      >
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-slate-400">{description}</p>
      )}
    </div>
  );
}
