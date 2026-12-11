import { BatteryLow, Bell, BellOff, CheckCheck, Route, Wrench, Zap } from 'lucide-react';
import { AppHeader, EmptyState } from '../components/ui';
import type { NotificationCategory } from '../data/types';
import { useI18n } from '../i18n';
import { useStore } from '../store/AppStore';

const style: Record<NotificationCategory, { icon: typeof Bell; cls: string }> = {
  battery: { icon: BatteryLow, cls: 'bg-red-50 text-red-600' },
  charging: { icon: Zap, cls: 'bg-amber-50 text-amber-700' },
  maintenance: { icon: Wrench, cls: 'bg-sky-50 text-sky-700' },
  trips: { icon: Route, cls: 'bg-brand-50 text-brand-700' },
  general: { icon: Bell, cls: 'bg-slate-100 text-slate-600' },
};

export default function NotificationsScreen() {
  const { state, actions } = useStore();
  const { t, tv, ago } = useI18n();
  const unread = state.notifications.filter((n) => !n.read).length;

  return (
    <>
      <AppHeader
        back
        title={
          <div>
            <h1 className="text-[24px] font-extrabold leading-tight">{t('notif.title')}</h1>
            <p className="text-[14px] text-slate-500">{unread ? t('notif.new', { n: unread }) : t('notif.allRead')}</p>
          </div>
        }
      />
      {unread > 0 && (
        <button onClick={actions.markAllRead} className="btn-secondary mb-3 w-full">
          <CheckCheck className="h-5 w-5" /> {t('notif.readAll')}
        </button>
      )}
      {state.notifications.length === 0 ? (
        <EmptyState icon={<BellOff className="h-6 w-6" />} title={t('notif.empty.t')} body={t('notif.empty.b')} />
      ) : (
        <>
          <ul className="space-y-2.5">
            {state.notifications.map((n) => {
              const S = style[n.category];
              return (
                <li key={n.id}>
                  <button
                    onClick={() => actions.markRead(n.id)}
                    className={`flex w-full items-start gap-3 rounded-3xl p-4 text-left ${n.read ? 'bg-white/60 ring-1 ring-slate-200/70' : 'bg-white shadow-card ring-1 ring-slate-200'}`}
                  >
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${S.cls}`}>
                      <S.icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className={`text-[16px] leading-snug ${n.read ? 'font-semibold text-slate-600' : 'font-extrabold'}`}>{tv(n.titleKey, n.vars)}</span>
                        {!n.read && <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-brand-600" aria-label="new" />}
                      </span>
                      <span className={`mt-0.5 block text-[15px] leading-snug ${n.read ? 'text-slate-500' : 'text-slate-700'}`}>{tv(n.bodyKey, n.vars)}</span>
                      <span className="mt-1.5 block text-[13px] text-slate-400">{ago(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {unread > 0 && <p className="mt-3 text-center text-[14px] text-slate-500">{t('notif.tapHint')}</p>}
        </>
      )}
    </>
  );
}
