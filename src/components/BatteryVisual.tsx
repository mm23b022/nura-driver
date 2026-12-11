import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';

/** Horizontal battery with a smooth animated fill. */
export function BatteryBar({ pct, color, charging = false, height = 64, dark = false }: { pct: number; color: string; charging?: boolean; height?: number; dark?: boolean }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`Battery ${Math.round(p)} percent`}>
      <div
        className={`relative flex-1 overflow-hidden rounded-[18px] p-[5px] ${dark ? 'bg-white/15 ring-1 ring-white/25' : 'bg-slate-100 ring-1 ring-slate-200'}`}
        style={{ height }}
      >
        {/* segment marks */}
        <div className="pointer-events-none absolute inset-[5px] z-10 grid grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i < 4 ? `border-r ${dark ? 'border-black/10' : 'border-white/70'}` : ''} />
          ))}
        </div>
        <motion.div
          className={`relative h-full rounded-[13px] ${charging ? 'charge-flow' : ''}`}
          style={{ backgroundColor: color, boxShadow: `0 0 24px ${color}66` }}
          initial={{ width: 0 }}
          animate={{ width: `${p}%` }}
          transition={{ type: 'spring', stiffness: 70, damping: 18 }}
        />
        {charging && (
          <div className="absolute inset-0 z-20 grid place-items-center">
            <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>
              <Zap className="h-7 w-7 fill-white text-white drop-shadow" />
            </motion.span>
          </div>
        )}
      </div>
      <div className={`h-[40%] w-[7px] rounded-r-md ${dark ? 'bg-white/30' : 'bg-slate-300'}`} style={{ height: height * 0.38 }} />
    </div>
  );
}

/** Small battery icon used in lists. */
export function MiniBattery({ pct, color }: { pct: number; color: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <svg width="30" height="16" viewBox="0 0 30 16" aria-hidden>
      <rect x="0.75" y="0.75" width="25.5" height="14.5" rx="4" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      <rect x="27.5" y="5" width="2" height="6" rx="1" fill="currentColor" fillOpacity="0.35" />
      <rect x="3" y="3" width={(21.5 * p) / 100} height="10" rx="2.2" fill={color} />
    </svg>
  );
}

/** Circular gauge for battery health. */
export function HealthRing({ value, size = 120, stroke = 12, color = '#10b981', label }: { value: number; size?: number; stroke?: number; color?: string; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e7efe9" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="num text-2xl font-extrabold leading-none">{value}%</p>
          {label && <p className="mt-1 text-[11px] font-medium text-slate-500">{label}</p>}
        </div>
      </div>
    </div>
  );
}
