import { useId, type CSSProperties } from 'react';
import { AGENT_META } from '../../config/agents';
import { cx } from '../../lib/council';
import type { AgentRole } from '../../types/council';

interface AgentAvatarProps {
  role: AgentRole | null;
  size?: number;
  speaking?: boolean;
  className?: string;
}

const FALLBACK = { accent: '#9aa8c7', rgb: '154 168 199', soft: '#dbe4f5' };

/**
 * Hand-drawn SVG robot identities — one silhouette per council persona.
 * Purely decorative; the agent's name is always rendered next to it.
 */
export function AgentAvatar({ role, size = 48, speaking = false, className }: AgentAvatarProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const meta = role ? AGENT_META[role] : null;
  const accent = meta?.accent ?? FALLBACK.accent;
  const rgb = meta?.rgb ?? FALLBACK.rgb;
  const soft = meta?.soft ?? FALLBACK.soft;

  const shell = `url(#${uid}-shell)`;
  const glow = `url(#${uid}-glow)`;

  return (
    <span
      className={cx('agent-avatar', speaking && 'is-speaking', className)}
      style={
        {
          width: size,
          height: size,
          '--accent': accent,
          '--accent-rgb': rgb,
          '--accent-soft': soft,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="h-full w-full">
        <defs>
          <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.4" />
            <stop offset="55%" stopColor="#0e1529" />
            <stop offset="100%" stopColor="#070b16" />
          </linearGradient>
          <filter id={`${uid}-glow`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="1.3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* shared shoulders + collar + neck */}
        <path
          d="M9 61c1.9-8.8 10.8-13 23-13s21.1 4.2 23 13z"
          fill={shell}
          stroke={accent}
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
        <path
          d="M25 51.5 32 56l7-4.5"
          stroke={accent}
          strokeOpacity="0.65"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="27.5"
          y="41"
          width="9"
          height="7"
          rx="2.5"
          fill="#0a1020"
          stroke={accent}
          strokeOpacity="0.4"
        />

        {role === 'optimist' && (
          <g>
            <path
              d="M13.5 22c2.7-8.7 10-13.5 18.5-13.5S47.8 13.3 50.5 22"
              stroke={accent}
              strokeOpacity="0.5"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line x1="32" y1="10.5" x2="32" y2="16.5" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="32" cy="7.6" r="2.5" fill={accent} filter={glow} />
            <rect x="13.2" y="24.5" width="5.4" height="9" rx="2.7" fill="#0b1224" stroke={accent} strokeOpacity="0.55" />
            <rect x="45.4" y="24.5" width="5.4" height="9" rx="2.7" fill="#0b1224" stroke={accent} strokeOpacity="0.55" />
            <rect x="18" y="15.5" width="28" height="27.5" rx="11.5" fill={shell} stroke={accent} strokeOpacity="0.72" strokeWidth="1.4" />
            <rect x="22" y="22.8" width="20" height="11.4" rx="5.7" fill="#081020" stroke={accent} strokeOpacity="0.65" />
            <path d="M26.2 29.8c1.2-2.7 3.2-2.7 4.4 0" stroke={soft} strokeWidth="2" strokeLinecap="round" filter={glow} />
            <path d="M33.4 29.8c1.2-2.7 3.2-2.7 4.4 0" stroke={soft} strokeWidth="2" strokeLinecap="round" filter={glow} />
            <path d="M29 36.4c1.9 1.8 4.1 1.8 6 0" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="24" cy="37.4" r="1" fill={accent} fillOpacity="0.75" />
            <circle cx="40" cy="37.4" r="1" fill={accent} fillOpacity="0.75" />
          </g>
        )}

        {role === 'critic' && (
          <g>
            <path d="M21 15 17.2 8.8" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M43 15 46.8 8.8" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="16.8" cy="8.2" r="1.7" fill={accent} filter={glow} />
            <circle cx="47.2" cy="8.2" r="1.7" fill={accent} filter={glow} />
            <path
              d="M32 10.5 49 19v16.8L32 44.5 15 35.8V19z"
              fill={shell}
              stroke={accent}
              strokeOpacity="0.72"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M18.4 25.5v6M45.6 25.5v6" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M26 19.5h12" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
            <path
              d="M21 23.5h22l-1.8 9.3c-.4 1.9-2 3.2-3.9 3.2H26.7c-1.9 0-3.5-1.3-3.9-3.2z"
              fill="#0b0814"
              stroke={accent}
              strokeOpacity="0.7"
              strokeLinejoin="round"
            />
            <path d="M24.8 27.4l5.4 2.9" stroke={soft} strokeWidth="2.3" strokeLinecap="round" filter={glow} />
            <path d="M39.2 27.4l-5.4 2.9" stroke={soft} strokeWidth="2.3" strokeLinecap="round" filter={glow} />
            <path d="M32 38.2l1.8 1.8-1.8 1.8-1.8-1.8z" fill={accent} fillOpacity="0.8" />
          </g>
        )}

        {role === 'scientist' && (
          <g>
            <ellipse
              cx="32"
              cy="29"
              rx="25"
              ry="7.5"
              transform="rotate(-24 32 29)"
              stroke={accent}
              strokeOpacity="0.4"
              strokeWidth="1.1"
              strokeDasharray="2.5 4.5"
              strokeLinecap="round"
            />
            <circle cx="54.8" cy="18.8" r="2.1" fill={accent} filter={glow} />
            <line x1="32" y1="14" x2="32" y2="9.8" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="32" cy="7.8" r="2.1" fill={accent} filter={glow} />
            <circle cx="32" cy="29" r="15" fill={shell} stroke={accent} strokeOpacity="0.72" strokeWidth="1.5" />
            <path d="M32 16.2v2.2M32 39.6v2.2M19.2 29h2.2M42.6 29h2.2" stroke={accent} strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="32" cy="29" r="9" fill="#06111d" stroke={accent} strokeOpacity="0.85" strokeWidth="1.3" />
            <circle cx="32" cy="29" r="4.3" fill={accent} filter={glow} />
            <circle cx="32" cy="29" r="1.8" fill="#04121a" />
            <circle cx="34" cy="27" r="1.1" fill="#ffffff" fillOpacity="0.9" />
            <circle cx="30.2" cy="31" r="0.7" fill="#ffffff" fillOpacity="0.5" />
          </g>
        )}

        {role === 'economist' && (
          <g>
            <line x1="32" y1="13.8" x2="32" y2="16.2" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="32" cy="9.4" r="4.3" fill="#07130f" stroke={accent} strokeWidth="1.4" />
            <circle cx="32" cy="9.4" r="2.2" stroke={accent} strokeOpacity="0.55" />
            <path d="M32 7.8v3.2" stroke={accent} strokeWidth="1.2" strokeLinecap="round" />
            <rect x="11.8" y="25" width="5.4" height="10" rx="2.6" fill="#08130f" stroke={accent} strokeOpacity="0.55" />
            <rect x="46.8" y="25" width="5.4" height="10" rx="2.6" fill="#08130f" stroke={accent} strokeOpacity="0.55" />
            <rect x="16.5" y="16" width="31" height="28" rx="7.5" fill={shell} stroke={accent} strokeOpacity="0.72" strokeWidth="1.5" />
            <rect x="21" y="22.5" width="22" height="15" rx="3.6" fill="#05110d" stroke={accent} strokeOpacity="0.65" />
            <rect x="24.8" y="29.5" width="3.2" height="5" rx="1" fill={accent} fillOpacity="0.55" />
            <rect x="30.4" y="26.2" width="3.2" height="8.3" rx="1" fill={accent} fillOpacity="0.8" />
            <rect x="36" y="23.7" width="3.2" height="10.8" rx="1" fill={accent} filter={glow} />
            <path d="M27 40.4h10" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        )}

        {role === 'strategist' && (
          <g>
            <path d="M18.5 12.5 23 18M32 7v8.5M45.5 12.5 41 18" stroke={accent} strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
            <circle cx="18" cy="12" r="2.1" fill={accent} filter={glow} />
            <circle cx="32" cy="6.6" r="2.4" fill={accent} filter={glow} />
            <circle cx="46" cy="12" r="2.1" fill={accent} filter={glow} />
            <path
              d="M32 14.5 47.2 24 41.8 41.5 32 45.8 22.2 41.5 16.8 24z"
              fill={shell}
              stroke={accent}
              strokeOpacity="0.72"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M32 14.5V22M16.8 24l6.4 4M47.2 24l-6.4 4" stroke={accent} strokeOpacity="0.3" strokeWidth="1" strokeLinecap="round" />
            <path
              d="M21.3 26.3h21.4l-4.6 9.2H25.9z"
              fill="#0a0716"
              stroke={accent}
              strokeOpacity="0.72"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <path d="M28.2 30.6l1.9 1.9-1.9 1.9-1.9-1.9z" fill={soft} filter={glow} />
            <path d="M35.8 30.6l1.9 1.9-1.9 1.9-1.9-1.9z" fill={soft} filter={glow} />
            <path d="M32 39v2.8" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}

        {!role && (
          <g>
            <rect x="18" y="16" width="28" height="27" rx="12" fill={shell} stroke={accent} strokeOpacity="0.6" strokeWidth="1.4" />
            <rect x="22.5" y="24" width="19" height="10" rx="5" fill="#0a1020" stroke={accent} strokeOpacity="0.5" />
            <circle cx="28" cy="29" r="1.7" fill={soft} />
            <circle cx="36" cy="29" r="1.7" fill={soft} />
          </g>
        )}

      </svg>
    </span>
  );
}
