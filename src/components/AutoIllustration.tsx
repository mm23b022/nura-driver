/** An original side-view illustration of an electric auto-rickshaw. */
export function AutoIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 190" className={className} aria-hidden>
      <defs>
        <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10b981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b3640" />
          <stop offset="1" stopColor="#111827" />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d1fae5" stopOpacity="0.95" />
          <stop offset="1" stopColor="#a7f3d0" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="172" rx="135" ry="10" fill="#000" opacity="0.12" />
      {/* roof canopy */}
      <path d="M70 46 Q74 22 110 20 L248 20 Q268 22 270 44 L270 58 L70 58 Z" fill="url(#roof)" />
      {/* pillars */}
      <rect x="86" y="56" width="8" height="58" fill="#1f2933" />
      <rect x="252" y="56" width="8" height="70" fill="#1f2933" />
      {/* windscreen */}
      <path d="M72 58 L96 58 L92 108 L60 108 Q60 80 72 58 Z" fill="url(#glass)" />
      {/* body */}
      <path d="M40 120 Q44 104 62 106 L246 106 Q284 106 292 124 L298 146 L36 146 Z" fill="url(#body)" />
      <path d="M40 120 Q44 104 62 106 L120 106 L112 146 L36 146 Z" fill="#065f46" />
      {/* passenger opening */}
      <path d="M150 60 L238 60 Q246 60 246 70 L246 106 L150 106 Z" fill="#0b1f19" opacity="0.88" />
      <rect x="166" y="84" width="66" height="22" rx="6" fill="#323f4b" />
      {/* stripe */}
      <rect x="120" y="124" width="170" height="6" rx="3" fill="#d1fae5" opacity="0.75" />
      {/* headlight */}
      <circle cx="46" cy="124" r="6" fill="#fef3c7" />
      <circle cx="46" cy="124" r="3" fill="#fff" />
      {/* charging port */}
      <rect x="272" y="112" width="14" height="10" rx="3" fill="#064e3b" />
      <path d="M279 113 l-3 5 h3 l-1 4 4-6 h-3 l1-3z" fill="#6ee7b7" />
      {/* wheels */}
      {[{ x: 74 }, { x: 236 }].map(({ x }) => (
        <g key={x}>
          <circle cx={x} cy="150" r="22" fill="#111827" />
          <circle cx={x} cy="150" r="11" fill="#9ca3af" />
          <circle cx={x} cy="150" r="4" fill="#374151" />
        </g>
      ))}
      {/* brand mark */}
      <text x="190" y="142" fontSize="11" fontWeight="800" fill="#ecfdf5" fontFamily="Plus Jakarta Sans, sans-serif" letterSpacing="1.5">
        NURA
      </text>
    </svg>
  );
}
