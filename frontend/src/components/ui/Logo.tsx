import { useId } from 'react';
import { cx } from '../../lib/council';

/** The Council emblem: five agent nodes gathered around one shared core. */
export function LogoMark({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-ion`} x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a5b0ff" />
          <stop offset="1" stopColor="#67e8f9" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="21" stroke={`url(#${uid}-ion)`} strokeOpacity="0.3" />
      <path
        d="M24 9 38.3 19.4 32.8 36.1 15.2 36.1 9.7 19.4Z"
        stroke={`url(#${uid}-ion)`}
        strokeOpacity="0.55"
        strokeLinejoin="round"
      />
      <path
        d="M24 24 24 9M24 24 38.3 19.4M24 24 32.8 36.1M24 24 15.2 36.1M24 24 9.7 19.4"
        stroke="#ffffff"
        strokeOpacity="0.2"
      />
      <circle cx="24" cy="9" r="2.7" fill="#f6b73c" />
      <circle cx="38.3" cy="19.4" r="2.7" fill="#fb6478" />
      <circle cx="32.8" cy="36.1" r="2.7" fill="#38d3f5" />
      <circle cx="15.2" cy="36.1" r="2.7" fill="#36d99a" />
      <circle cx="9.7" cy="19.4" r="2.7" fill="#a78bfa" />
      <circle cx="24" cy="24" r="5.6" stroke={`url(#${uid}-ion)`} strokeOpacity="0.55" />
      <circle cx="24" cy="24" r="3.3" fill={`url(#${uid}-ion)`} />
    </svg>
  );
}

export function Logo({
  size = 36,
  showSubtitle = true,
  className,
}: {
  size?: number;
  showSubtitle?: boolean;
  className?: string;
}) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} className="shrink-0 drop-shadow-[0_0_12px_rgba(139,155,255,0.35)]" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-white sm:text-base">
          Council of Minds
        </span>
        {showSubtitle && (
          <span className="mt-1 font-mono text-[8px] font-medium uppercase tracking-[0.26em] text-slate-400">
            Decision Intelligence
          </span>
        )}
      </span>
    </span>
  );
}
