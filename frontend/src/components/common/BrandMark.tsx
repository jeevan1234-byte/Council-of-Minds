interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-8 w-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="cm-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.15" />
        </radialGradient>
      </defs>
      <circle
        cx="20"
        cy="20"
        r="14.5"
        stroke="rgba(148,163,184,0.28)"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <circle cx="20" cy="20" r="8" fill="url(#cm-core)" />
      <circle cx="20" cy="20" r="3.2" fill="#f8fafc" />
      {/* Five agent nodes */}
      <circle cx="20" cy="5.5" r="2.7" fill="#10b981" />
      <circle cx="33.8" cy="15.5" r="2.7" fill="#f43f5e" />
      <circle cx="28.5" cy="31.7" r="2.7" fill="#06b6d4" />
      <circle cx="11.5" cy="31.7" r="2.7" fill="#f59e0b" />
      <circle cx="6.2" cy="15.5" r="2.7" fill="#8b5cf6" />
    </svg>
  );
}
