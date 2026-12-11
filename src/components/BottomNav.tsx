import { CarFront, House, Route, UserRound } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n';
import { useStore } from '../store/AppStore';

export function BottomNav() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const { state } = useStore();
  const vehicleAlert = state.battery < state.settings.recommendBelow || state.sessions.some((s) => s.status === 'Charging');
  const items = [
    { to: '/', label: t('nav.home'), icon: House, active: pathname === '/' || pathname.startsWith('/notifications') },
    { to: '/trips', label: t('nav.trips'), icon: Route, active: pathname.startsWith('/trips') },
    { to: '/vehicle', label: t('nav.vehicle'), icon: CarFront, active: pathname.startsWith('/vehicle'), dot: vehicleAlert },
    { to: '/account', label: t('nav.account'), icon: UserRound, active: pathname.startsWith('/account') },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[900] mx-auto w-full max-w-[440px] border-t border-slate-200 bg-white px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5" aria-label="Main">
      <ul className="grid grid-cols-4">
        {items.map(({ to, label, icon: Icon, active, dot }) => (
          <li key={to}>
            <NavLink to={to} className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl px-1" aria-current={active ? 'page' : undefined}>
              <span className={`relative grid h-8 w-14 place-items-center rounded-full ${active ? 'bg-brand-100' : ''}`}>
                <Icon className={`h-6 w-6 ${active ? 'text-brand-800' : 'text-slate-500'}`} strokeWidth={active ? 2.4 : 2} />
                {dot && <span className="absolute right-2.5 top-0.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white" />}
              </span>
              <span className={`text-center text-[13px] leading-tight ${active ? 'font-bold text-brand-800' : 'font-semibold text-slate-600'}`}>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
