import { Bell, BatteryCharging, CalendarClock, CircleCheck, MapPin, Navigation, Siren, TriangleAlert, Wrench, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DemoTag, LangSwitch } from '../components/ui';
import { batteryLevel, demandArea, earningsByTimeOfDay, earningsOn, homeAction, INCENTIVE_TRIPS, rangeKm, type HomeAction } from '../lib/engine';
import { useI18n } from '../i18n';
import { useNow, useStore } from '../store/AppStore';

const levelText = { healthy: 'text-brand-700', low: 'text-orange-600', critical: 'text-red-600' } as const;
const levelBar = { healthy: 'bg-brand-600', low: 'bg-orange-500', critical: 'bg-red-600' } as const;

function Tile({ to, label, value, sub, valueClass = '' }: { to: string; label: string; value: ReactNode; sub?: ReactNode; valueClass?: string }) {
  return (
    <Link to={to} className="card flex min-h-[132px] flex-col justify-between p-4 active:scale-[0.99]">
      <p className="text-[15px] font-semibold leading-snug text-slate-600">{label}</p>
      <p className={`num mt-1 text-[34px] font-extrabold leading-none tracking-tight ${valueClass}`}>{value}</p>
      {sub && <div className="mt-2 text-[13px] font-semibold leading-snug">{sub}</div>}
    </Link>
  );
}

function ActionCard({ action }: { action: HomeAction }) {
  const { t, tx, time, km } = useI18n();
  const { actions, state } = useStore();
  const navigate = useNavigate();
  const goStation = (stationId: string) => {
    actions.startNavigation(stationId);
    navigate('/vehicle#stations');
  };

  let tone = 'bg-brand-50 ring-brand-200';
  let icon: ReactNode = <CircleCheck className="h-7 w-7" />;
  let iconBg = 'bg-brand-700';
  let title = '';
  let body: ReactNode = null;
  let buttons: ReactNode = null;

  switch (action.kind) {
    case 'charging':
      icon = <BatteryCharging className="h-7 w-7" />;
      title = t('act.charging.t', { pct: Math.round(state.battery) });
      body = t('act.charging.b', { station: tx(action.station.name), time: time(action.readyAt) });
      buttons = (
        <Link to="/vehicle#battery" className="btn-primary w-full">
          {t('act.charging.btn')}
        </Link>
      );
      break;
    case 'navigating':
      tone = 'bg-white ring-slate-200';
      iconBg = 'bg-charcoal-900';
      icon = <Navigation className="h-7 w-7" />;
      title = t('act.nav.t');
      body = t('act.nav.b', { station: tx(action.station.name), dist: km(action.distanceKm) });
      buttons = (
        <Link to="/vehicle#stations" className="btn-primary w-full">
          {t('act.nav.btn')}
        </Link>
      );
      break;
    case 'critical': {
      const o = action.rec.option;
      tone = 'bg-red-50 ring-red-200';
      iconBg = 'bg-red-600';
      icon = <Siren className="h-7 w-7" />;
      title = t('act.critical.t');
      body = o ? t('act.critical.b', { km: km(action.rec.rangeKm), station: tx(o.station.name), dist: km(o.distanceKm) }) : t('why.noStation');
      buttons = o && (
        <button onClick={() => goStation(o.station.id)} className="btn-danger w-full">
          <MapPin className="h-5 w-5" /> {t('act.critical.btn')}
        </button>
      );
      break;
    }
    case 'low': {
      const o = action.rec.option;
      tone = 'bg-orange-50 ring-orange-200';
      iconBg = 'bg-orange-500';
      icon = <TriangleAlert className="h-7 w-7" />;
      title = t('act.low.t');
      body = (
        <>
          {o ? t('act.low.b', { km: km(action.rec.rangeKm), station: tx(o.station.name), dist: km(o.distanceKm) }) : null}
          {action.rec.waitForQuiet && <span className="mt-1 block">{t('act.low.wait', { time: time(action.rec.suggestedAt) })}</span>}
        </>
      );
      buttons = (
        <div className="grid gap-2">
          <Link to="/vehicle#stations" className="btn w-full bg-orange-500 text-white hover:bg-orange-600">
            <MapPin className="h-5 w-5" /> {t('act.low.btn')}
          </Link>
          {action.rec.waitForQuiet && o && (
            <button
              onClick={() => actions.scheduleSession({ stationId: o.station.id, scheduledFor: action.rec.suggestedAt, targetPct: action.rec.targetPct, source: 'recommendation' })}
              className="btn-ghost w-full"
            >
              <CalendarClock className="h-5 w-5" /> {t('act.plan.btn', { time: time(action.rec.suggestedAt) })}
            </button>
          )}
        </div>
      );
      break;
    }
    case 'service':
      tone = 'bg-orange-50 ring-orange-200';
      iconBg = 'bg-orange-500';
      icon = <Wrench className="h-7 w-7" />;
      title = t('act.service.t');
      body = action.kmLeft > 0 ? t('act.service.b', { km: km(action.kmLeft) }) : t('act.service.over', { km: km(Math.abs(action.kmLeft)) });
      buttons = (
        <Link to="/vehicle/service" className="btn w-full bg-orange-500 text-white hover:bg-orange-600">
          {t('act.service.btn')}
        </Link>
      );
      break;
    case 'planned':
      icon = <CalendarClock className="h-7 w-7" />;
      title = t('act.planned.t', { time: time(action.session.scheduledFor) });
      body = t('act.planned.b', { station: tx(action.station.name) });
      buttons = (
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => actions.cancelSession(action.session.id)} className="btn-ghost">
            {t('plan.cancel')}
          </button>
          <button onClick={() => goStation(action.station.id)} className="btn-primary">
            {t('act.planned.btn')}
          </button>
        </div>
      );
      break;
    case 'plan': {
      const o = action.rec.option!;
      tone = 'bg-amber-50 ring-amber-200';
      iconBg = 'bg-amber-500';
      icon = <Zap className="h-7 w-7" />;
      title = t('act.plan.t');
      body = t('act.plan.b', { time: time(action.rec.suggestedAt), station: tx(o.station.name) });
      buttons = (
        <button onClick={() => actions.scheduleSession({ stationId: o.station.id, scheduledFor: action.rec.suggestedAt, targetPct: action.rec.targetPct, source: 'recommendation' })} className="btn-primary w-full">
          <CalendarClock className="h-5 w-5" /> {t('act.plan.btn', { time: time(action.rec.suggestedAt) })}
        </button>
      );
      break;
    }
    case 'ok':
      title = t('act.ok.t');
      body = (
        <>
          {t('act.ok.b')}
          {action.serviceDays !== null && <span className="mt-1 block text-[15px] text-slate-600">{t('act.ok.service', { days: action.serviceDays })}</span>}
        </>
      );
      break;
  }

  return (
    <section className={`rounded-3xl p-4 ring-1 ${tone}`} role={action.kind === 'critical' ? 'alert' : undefined}>
      <div className="flex gap-3">
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white ${iconBg}`}>{icon}</div>
        <div className="min-w-0 flex-1">
          <p className="text-[19px] font-extrabold leading-snug">{title}</p>
          {body && <p className="mt-1 text-[16px] leading-snug text-slate-700">{body}</p>}
        </div>
      </div>
      {buttons && <div className="mt-4">{buttons}</div>}
    </section>
  );
}

export default function HomeScreen() {
  const { state, actions } = useStore();
  const { t, tx, inr, km, longDate } = useI18n();
  const now = useNow(20000);
  const today = earningsOn(state, now);
  const yesterday = earningsByTimeOfDay(state, new Date(now.getTime() - 86400000), now);
  const diff = today.amount - yesterday.amount;
  const level = batteryLevel(state);
  const charging = state.sessions.some((s) => s.status === 'Charging');
  const action = homeAction(state, now);
  const unread = state.notifications.filter((n) => !n.read).length;
  const showTip = ['ok', 'plan', 'planned', 'service'].includes(action.kind) && state.online;

  return (
    <div className="pt-[max(14px,env(safe-area-inset-top))]">
      {/* Header */}
      <header className="flex items-center gap-2">
        <button
          onClick={actions.toggleOnline}
          aria-pressed={state.online}
          className={`flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[14px] font-bold ${state.online ? 'bg-brand-100 text-brand-800' : 'bg-slate-200 text-slate-600'}`}
        >
          <span className={`h-2.5 w-2.5 rounded-full ${state.online ? 'bg-brand-600' : 'bg-slate-400'}`} />
          {state.online ? t('home.onDuty') : t('home.offDuty')}
        </button>
        <div className="flex-1" />
        <Link to="/notifications" aria-label={t('common.notifications', { n: unread })} className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-card ring-1 ring-slate-200">
          <Bell className="h-[22px] w-[22px]" />
          {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{unread}</span>}
        </Link>
        <LangSwitch />
      </header>
      <h1 className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight">{t('home.greet', { name: tx(state.driver.name) })}</h1>
      <p className="text-[15px] text-slate-500">{longDate(now)}</p>

      {/* The four answers */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tile
          to="/trips"
          label={t('home.earnings')}
          value={inr(today.amount)}
          sub={
            yesterday.amount > 0 && (
              <span className={diff > 0 ? 'text-brand-700' : diff < 0 ? 'text-orange-700' : 'text-slate-500'}>
                {diff > 0 ? `▲ ${t('home.vsUp', { n: Math.abs(diff) })}` : diff < 0 ? `▼ ${t('home.vsDown', { n: Math.abs(diff) })}` : t('home.vsSame')}
              </span>
            )
          }
        />
        <Tile
          to="/trips"
          label={t('home.trips')}
          value={today.trips}
          sub={<span className="text-slate-500">{today.trips >= INCENTIVE_TRIPS ? t('home.bonusDone') : t('home.bonusLeft', { n: INCENTIVE_TRIPS - today.trips })}</span>}
        />
        <Tile
          to="/vehicle#battery"
          label={t('home.battery')}
          value={`${Math.round(state.battery)}%`}
          valueClass={levelText[level]}
          sub={
            <div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${charging ? 'bg-brand-500' : levelBar[level]}`} style={{ width: `${state.battery}%` }} />
              </div>
              <span className={`mt-1.5 block ${charging ? 'text-brand-700' : levelText[level]}`}>{charging ? t('bat.charging') : t(level === 'healthy' ? 'bat.good' : level === 'low' ? 'bat.low' : 'bat.critical')}</span>
            </div>
          }
        />
        <Tile
          to="/vehicle#stations"
          label={t('home.range')}
          value={
            <span className="whitespace-nowrap">
              {rangeKm(state)}
              <span className="ml-1 text-[18px] font-bold text-slate-600">{km(rangeKm(state)).replace(/^[\d,.]+\s*/, '')}</span>
            </span>
          }
        />
      </div>

      {/* One thing to do next */}
      <h2 className="mb-2.5 mt-6 px-1 text-[19px] font-extrabold">{t('home.next')}</h2>
      <ActionCard action={action} />

      {showTip && (
        <div className="card mt-3 flex items-start gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700">
            <MapPin className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold leading-snug">{t('tip.demand', { area: tx(demandArea(now)) })}</p>
            <div className="mt-1.5">
              <DemoTag>{t('tip.demo')}</DemoTag>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
