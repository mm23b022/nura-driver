import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronLeft, CircleAlert, Info, TriangleAlert, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { useStore } from '../store/AppStore';

/** English / Tamil switch. Both options are always visible; the selected one is filled. */
export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t('lang.switch')} className={`flex shrink-0 rounded-full p-1 ${dark ? 'bg-white/15' : 'bg-white shadow-card ring-1 ring-slate-200'}`}>
      {(['en', 'ta'] as const).map((l) => {
        const on = lang === l;
        return (
          <button
            key={l}
            onClick={() => setLang(l)}
            aria-pressed={on}
            lang={l}
            className={`min-h-[36px] min-w-[44px] rounded-full px-3 text-[14px] font-bold transition ${
              on ? (dark ? 'bg-white text-brand-800' : 'bg-brand-700 text-white') : dark ? 'text-white/80' : 'text-slate-600'
            }`}
          >
            {l === 'en' ? 'EN' : 'தமிழ்'}
          </button>
        );
      })}
    </div>
  );
}

/** Header used on every main screen: title on the left, language switch top-right. */
export function AppHeader({ title, back, extra }: { title: ReactNode; back?: string | boolean; extra?: ReactNode }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 -mx-4 mb-3 flex items-center gap-2 bg-[#f6f8f7]/95 px-4 pb-3 pt-[max(14px,env(safe-area-inset-top))] backdrop-blur">
      {back && (
        <button
          aria-label={t('common.back')}
          onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white shadow-card ring-1 ring-slate-200"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}
      <div className="min-w-0 flex-1">{typeof title === 'string' ? <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">{title}</h1> : title}</div>
      {extra}
      <LangSwitch />
    </header>
  );
}

export function SectionTitle({ id, children, action }: { id?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div id={id} className="mb-3 mt-7 flex scroll-mt-20 items-center justify-between gap-3 px-1">
      <h2 className="text-[19px] font-extrabold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function Pill({ tone = 'green', children }: { tone?: 'green' | 'orange' | 'red' | 'grey' | 'blue'; children: ReactNode }) {
  const map = {
    green: 'bg-brand-50 text-brand-800',
    orange: 'bg-orange-50 text-orange-800',
    red: 'bg-red-50 text-red-700',
    grey: 'bg-slate-100 text-slate-600',
    blue: 'bg-sky-50 text-sky-800',
  } as const;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold leading-snug ${map[tone]}`}>{children}</span>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[32px] w-[56px] shrink-0 rounded-full p-1 transition-colors ${checked ? 'bg-brand-700' : 'bg-slate-300'}`}
    >
      <span className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : ''}`} />
    </button>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[1000] flex items-end justify-center">
          <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'tween', duration: 0.22 }}
            className="relative max-h-[88vh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="mb-4 flex items-start justify-between gap-3">
              <h3 className="text-[20px] font-extrabold leading-snug">{title}</h3>
              <button aria-label={t('common.close')} onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">{icon}</div>
      <p className="text-[17px] font-bold">{title}</p>
      <p className="mt-1 max-w-[280px] text-[15px] text-slate-500">{body}</p>
    </div>
  );
}

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <div className="grid shrink-0 place-items-center rounded-full bg-brand-700 font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden>
      {initials}
    </div>
  );
}

export function Toasts() {
  const { toasts, actions } = useStore();
  const { tv } = useI18n();
  const icon = {
    success: <CheckCircle2 className="h-6 w-6 text-brand-400" />,
    warning: <TriangleAlert className="h-6 w-6 text-orange-400" />,
    danger: <CircleAlert className="h-6 w-6 text-red-400" />,
    info: <Info className="h-6 w-6 text-sky-300" />,
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[2000] mx-auto flex w-full max-w-[440px] flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((x) => (
          <motion.button
            key={x.id}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onClick={() => actions.dismissToast(x.id)}
            className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl bg-[#111827] px-4 py-3 text-left text-white shadow-xl"
          >
            <span className="mt-0.5 shrink-0">{icon[x.tone]}</span>
            <span className="min-w-0">
              <span className="block text-[16px] font-bold leading-snug">{tv(x.title, x.vars)}</span>
              {x.body && <span className="mt-0.5 block text-[14px] leading-snug text-white/75">{tv(x.body, x.vars)}</span>}
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, tone = 'primary', onConfirm, onClose }: { open: boolean; title: string; body: string; confirmLabel: string; tone?: 'primary' | 'danger'; onConfirm: () => void; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-[16px] text-slate-600">{body}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button className="btn-ghost" onClick={onClose}>
          {t('common.cancel')}
        </button>
        <button
          className={tone === 'danger' ? 'btn-danger' : 'btn-primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}

/** Small label that marks synthetic data. */
export function DemoTag({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[12px] font-semibold text-slate-500">{children}</span>;
}
