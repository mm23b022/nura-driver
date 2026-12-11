import { AnimatePresence, motion } from 'framer-motion';
import { BatteryCharging, CalendarClock, ChevronDown, ChevronRight, CircleCheck, Clock, Flag, Info, MapPin, Navigation, PlugZap, Sparkles, TriangleAlert, Wrench, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BatteryBar } from '../components/BatteryVisual';
import { StationMap, statusColor } from '../components/StationMap';
import { AppHeader, DemoTag, Pill, SectionTitle, Sheet } from '../components/ui';
import type { Station } from '../data/types';
import { useI18n } from '../i18n';
import {
  batteryCondition,
  batteryLevel,
  chargeReadyAt,
  chargingCycles,
  healthIndicators,
  kmToService,
  odometer,
  rangeKm,
  rankStations,
  recommend,
  serviceDays,
  stationOptions,
  type StationOption,
} from '../lib/engine';
import { useNow, useStore } from '../store/AppStore';

const fill = { healthy: '#059669', low: '#f59e0b', critical: '#dc2626' } as const;

/* ------------------------------------------------------------------ */
/* Battery                                                             */
/* ------------------------------------------------------------------ */

function TimeSheet({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (d: Date) => void }) {
  const { t, time } = useI18n();
  const at = (h: number, m = 0) => {
    const d = new Date();
    d.setHours(h, m, 0, 0);
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    return d;
  };
  const choices = [{ l: t('plan.in30'), d: new Date(Date.now() + 30 * 60000) }, ...[at(14), at(15, 30), at(22)].map((d) => ({ l: time(d), d }))];
  return (
    <Sheet open={open} onClose={onClose} title={t('plan.when')}>
      <div className="grid grid-cols-2 gap-2">
        {choices.map((c) => (
          <button
            key={c.l}
            onClick={() => {
              onPick(c.d);
              onClose();
            }}
            className="btn-ghost min-h-[60px] text-[17px]"
          >
            {c.l}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function BatterySection({ onGo }: { onGo: (stationId: string) => void }) {
  const { state, actions } = useStore();
  const { t, tv, tx, km, mins, time } = useI18n();
  const now = useNow(15000);
  const [why, setWhy] = useState(false);
  const [more, setMore] = useState(false);
  const [timeFor, setTimeFor] = useState<string | null>(null);
  const level = batteryLevel(state);
  const charging = state.sessions.find((s) => s.status === 'Charging');
  const planned = state.sessions.filter((s) => s.status === 'Upcoming').sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor))[0];
  const rec = recommend(state, now);
  const o = rec.option;
  const stationName = (id: string) => tx(state.stations.find((s) => s.id === id)?.name ?? '');
  const statusKey = charging ? 'veh.s.charging' : level === 'healthy' ? 'veh.s.good' : level === 'low' ? 'veh.s.low' : 'veh.s.critical';
  const statusColor = charging ? 'text-brand-700' : level === 'healthy' ? 'text-brand-700' : level === 'low' ? 'text-orange-600' : 'text-red-600';
  const cond = batteryCondition(state);

  const recText =
    rec.level === 'none'
      ? t('rec.none')
      : o
        ? rec.level === 'now'
          ? t('rec.now', { station: tx(o.station.name) })
          : rec.level === 'soon'
            ? t('rec.soon', { station: tx(o.station.name) })
            : t('rec.later', { station: tx(o.station.name), time: time(rec.suggestedAt) })
        : t('why.noStation');

  return (
    <section className="card p-5">
      <p className={`num text-[56px] font-extrabold leading-none tracking-tight ${charging ? 'text-brand-700' : statusColor}`}>{Math.round(state.battery)}%</p>
      <p className={`mt-2 text-[20px] font-extrabold leading-snug ${statusColor}`}>{t(statusKey)}</p>
      <p className="mt-0.5 text-[16px] font-semibold leading-snug text-slate-600">{t('veh.canGo', { km: km(rangeKm(state)) })}</p>
      <div className="mt-4">
        <BatteryBar pct={state.battery} color={charging ? '#10b981' : fill[level]} charging={!!charging} height={48} />
      </div>

      {/* Charging now */}
      {charging && (
        <div className="mt-4 rounded-2xl bg-brand-50 p-4">
          <p className="text-[16px] font-bold text-brand-900">{stationName(charging.stationId)}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[16px] text-brand-900">
            <Clock className="h-4 w-4" /> {t('veh.readyBy', { pct: charging.targetPct, time: time(chargeReadyAt(state, charging, now)) })}
          </p>
          <button onClick={() => actions.completeSession(charging.id)} className="btn-primary mt-3 w-full">
            <CircleCheck className="h-5 w-5" /> {t('veh.chargeDone')}
          </button>
        </div>
      )}

      {/* Planned charge */}
      {!charging && planned && (
        <div className="mt-4 rounded-2xl bg-brand-50 p-4">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-brand-800">
            <CalendarClock className="h-4 w-4" /> {t('plan.label')}
          </p>
          <p className="mt-1 text-[17px] font-bold leading-snug">
            {time(planned.scheduledFor)} · {stationName(planned.stationId)}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => setTimeFor(planned.id)} className="btn-ghost min-h-[48px] text-[15px]">
              {t('plan.change')}
            </button>
            <button onClick={() => onGo(planned.stationId)} className="btn-primary min-h-[48px] text-[15px]">
              {t('rec.go')}
            </button>
          </div>
          <button onClick={() => actions.cancelSession(planned.id)} className="mt-2 w-full py-2 text-[15px] font-semibold text-red-600">
            {t('plan.cancel')}
          </button>
        </div>
      )}

      {/* One suggestion */}
      {!charging && !planned && (
        <div className={`mt-4 rounded-2xl p-4 ${rec.level === 'now' ? 'bg-red-50' : rec.level === 'soon' ? 'bg-orange-50' : rec.level === 'plan' ? 'bg-amber-50' : 'bg-slate-50'}`}>
          <p className="flex items-center gap-1.5 text-[14px] font-semibold text-slate-600">
            <Sparkles className="h-4 w-4 text-brand-600" /> {t('rec.title')}
          </p>
          <p className="mt-1 text-[18px] font-extrabold leading-snug">{recText}</p>
          {o && rec.level !== 'none' && <p className="mt-1 text-[15px] text-slate-600">{t('rec.facts', { dist: km(o.distanceKm), mins: mins(o.chargeMin) })}</p>}
          {o && rec.level !== 'none' && (
            <div className="mt-3 grid gap-2">
              <button onClick={() => onGo(o.station.id)} className={rec.level === 'now' ? 'btn-danger' : 'btn-primary'}>
                <Navigation className="h-5 w-5" /> {t('rec.go')}
              </button>
              {rec.level !== 'now' && (
                <button
                  onClick={() => actions.scheduleSession({ stationId: o.station.id, scheduledFor: rec.suggestedAt, targetPct: rec.targetPct, source: 'recommendation' })}
                  className="btn-ghost"
                >
                  <CalendarClock className="h-5 w-5" /> {t('rec.remind', { time: time(rec.suggestedAt) })}
                </button>
              )}
            </div>
          )}
          <button onClick={() => setWhy((v) => !v)} aria-expanded={why} className="mt-2 flex min-h-[44px] items-center gap-1 text-[15px] font-semibold text-brand-800">
            {t('rec.why')} <ChevronDown className={`h-4 w-4 transition ${why ? 'rotate-180' : ''}`} />
          </button>
          {why && (
            <ul className="space-y-1.5 pb-1">
              {rec.reasons.map((r, i) => (
                <li key={i} className="flex gap-2 text-[15px] text-slate-700">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                  {tv(r.k, r.v)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Condition, details on request */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-slate-100 pt-4">
        <span className="text-[16px] text-slate-600">{t('veh.condition')}</span>
        <Pill tone={cond === 'good' ? 'green' : cond === 'ok' ? 'orange' : 'red'}>{t(`veh.cond.${cond}`)}</Pill>
      </div>
      <button onClick={() => setMore((v) => !v)} aria-expanded={more} className="mt-2 flex min-h-[44px] w-full items-center justify-between text-[15px] font-semibold text-brand-800">
        {more ? t('veh.less') : t('veh.more')}
        <ChevronDown className={`h-5 w-5 transition ${more ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {more && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="grid grid-cols-2 gap-2 pt-1">
              {[
                { l: t('bd.health'), v: `${state.batteryHealth}%` },
                { l: t('bd.cycles'), v: String(chargingCycles(state)) },
                { l: t('bd.size'), v: `${state.vehicle.batteryCapacityKwh} kWh` },
                { l: t('bd.odo'), v: km(Math.round(odometer(state))) },
              ].map((x) => (
                <div key={x.l} className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-[13px] text-slate-500">{x.l}</p>
                  <p className="num text-[17px] font-bold">{x.v}</p>
                </div>
              ))}
            </div>
            <p className="mb-1 mt-3 text-[14px] font-semibold text-slate-600">{t('bd.last')}</p>
            <ul className="divide-y divide-slate-100 rounded-2xl bg-slate-50 px-3">
              {state.chargingHistory.slice(0, 3).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2.5 text-[14px]">
                  <span className="min-w-0 truncate">{stationName(c.stationId)}</span>
                  <span className="num shrink-0 font-semibold">
                    {c.startPct}% → {c.endPct}%
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <TimeSheet open={!!timeFor} onClose={() => setTimeFor(null)} onPick={(d) => timeFor && actions.updateSession(timeFor, { scheduledFor: d.toISOString() })} />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Stations                                                            */
/* ------------------------------------------------------------------ */

function StationRow({ o, best, onOpen, onGo }: { o: StationOption; best: boolean; onOpen: () => void; onGo: () => void }) {
  const { t, tx, km, mins } = useI18n();
  const st = o.station;
  const disabled = !o.reachable;
  return (
    <div className={`card p-4 ${best ? 'ring-2 ring-brand-500' : ''}`}>
      <button onClick={onOpen} className="block w-full text-left">
        {best && (
          <span className="mb-1.5 inline-block">
            <Pill tone="green">{t('st.best')}</Pill>
          </span>
        )}
        <p className="text-[17px] font-bold leading-snug">{tx(st.name)}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-slate-600">
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" /> {km(o.distanceKm)}
          </span>
          <span className="flex items-center gap-1.5 font-semibold" style={{ color: statusColor[st.status] }}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: statusColor[st.status] }} />
            {st.status === 'Available' || st.status === 'Busy' ? t('st.free', { n: st.availableSlots }) : t(`st.${st.status}`)}
          </span>
          {st.status !== 'Offline' && <span>{t('st.charge', { mins: mins(o.chargeMin) })}</span>}
        </p>
      </button>
      <button onClick={onGo} disabled={disabled} className="btn-primary mt-3 w-full min-h-[48px]">
        <Navigation className="h-5 w-5" /> {t('st.go')}
      </button>
    </div>
  );
}

function StationSheet({ o, onClose, onGo, onLater }: { o: StationOption | null; onClose: () => void; onGo: () => void; onLater: () => void }) {
  const { t, tx, km, mins } = useI18n();
  const st = o?.station;
  return (
    <Sheet open={!!o} onClose={onClose} title={st ? tx(st.name) : ''}>
      {o && st && (
        <>
          <div className="-mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full px-2.5 py-1 text-[13px] font-bold text-white" style={{ background: statusColor[st.status] }}>
              {t(`st.${st.status}`)}
            </span>
            <DemoTag>{t('st.demoTag')}</DemoTag>
          </div>
          <p className="mt-2 text-[15px] text-slate-600">{tx(st.address)}</p>
          <p className="text-[14px] text-slate-500">{st.open24h ? t('st.open24') : t('st.openDay')}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              { l: t('st.distance'), v: km(o.distanceKm) },
              { l: t('st.chargers'), v: `${st.availableSlots} / ${st.totalPoints}` },
              { l: t('st.waiting'), v: st.status === 'Offline' ? '—' : st.waitMin ? mins(st.waitMin) : t('st.noWait') },
              { l: t('st.toFull'), v: st.status === 'Offline' ? '—' : mins(o.chargeMin) },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-slate-50 p-3">
                <p className="text-[13px] text-slate-500">{x.l}</p>
                <p className="num text-[18px] font-extrabold leading-snug">{x.v}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[14px] text-slate-500">{t('st.price', { n: st.pricePerKwh })}</p>
          {st.status === 'Offline' ? (
            <p className="mt-3 rounded-2xl bg-slate-100 p-3 text-[15px] text-slate-700">{t('st.closedNow')}</p>
          ) : !o.reachable ? (
            <p className="mt-3 rounded-2xl bg-red-50 p-3 text-[15px] text-red-700">{t('st.tooFar')}</p>
          ) : null}
          <button onClick={onGo} disabled={!o.reachable} className="btn-primary mt-4 w-full">
            <Navigation className="h-5 w-5" /> {t('st.navigate')}
          </button>
          <button onClick={onLater} disabled={!o.reachable} className="btn-ghost mt-2 w-full">
            <CalendarClock className="h-5 w-5" /> {t('st.later')}
          </button>
        </>
      )}
    </Sheet>
  );
}

function NavBanner({ station, option, reached }: { station: Station; option: StationOption | undefined; reached: boolean }) {
  const { state, actions } = useStore();
  const { t, tx, km, mins } = useI18n();
  const arrived = state.nav.phase === 'arrived';

  const startHere = () => {
    const existing = state.sessions.find((u) => u.status === 'Upcoming' && u.stationId === station.id);
    const sess = existing ?? actions.scheduleSession({ stationId: station.id, scheduledFor: new Date(), targetPct: 90, source: 'manual', silent: true });
    actions.startSession(sess.id);
    document.getElementById('battery')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="mb-3 rounded-3xl bg-[#111827] p-4 text-white">
      <div className="flex items-center gap-3">
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${arrived ? 'bg-brand-500' : 'bg-brand-600'}`}>{arrived ? <Flag className="h-6 w-6" /> : <Navigation className="h-6 w-6" />}</div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-white/70">{arrived || reached ? t('nav.reached') : t('nav.going')}</p>
          <p className="text-[17px] font-bold leading-snug">{tx(station.name)}</p>
        </div>
        {!arrived && option && (
          <div className="shrink-0 text-right">
            <p className="num font-bold">{km(option.distanceKm)}</p>
            <p className="text-[13px] text-white/70">{mins(option.travelMin)}</p>
          </div>
        )}
      </div>
      {arrived ? (
        <>
          <p className="mt-3 text-[15px] text-white/85">{station.availableSlots > 0 ? t('nav.freeNow', { n: station.availableSlots }) : t('nav.waitNow', { mins: mins(station.waitMin) })}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={actions.endNavigation} className="btn bg-white/10 text-white">
              <X className="h-5 w-5" /> {t('nav.stop')}
            </button>
            <button onClick={startHere} className="btn bg-brand-500 text-white">
              <PlugZap className="h-5 w-5" /> {t('nav.start')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-[13px] text-white/55">{t('nav.sim')}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={actions.endNavigation} className="btn bg-white/10 text-white">
              <X className="h-5 w-5" /> {t('nav.stop')}
            </button>
            <button onClick={actions.arrive} className="btn bg-brand-600 text-white">
              <Flag className="h-5 w-5" /> {t('nav.arrived')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Health                                                              */
/* ------------------------------------------------------------------ */

function HealthSection() {
  const { state } = useStore();
  const { t, km } = useI18n();
  const items = healthIndicators(state).filter((h) => h.key !== 'servicing' && h.status !== 'Good');
  const left = kmToService(state);
  const days = serviceDays(state);
  const due = left <= 300;
  const summary = due ? t('health.attention') : items.length === 0 ? t('health.allGood') : items.length === 1 ? t('health.someCheck') : t('health.manyCheck', { n: items.length });
  const nextText = left <= 0 ? t('health.late', { km: km(Math.abs(left)) }) : days <= 0 ? t('health.todayDue') : days === 1 ? t('health.tomorrow') : t('health.inDays', { days });

  return (
    <section className="card p-5">
      <div className="flex items-start gap-3">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${due || items.length ? 'bg-orange-50 text-orange-600' : 'bg-brand-50 text-brand-700'}`}>
          {due || items.length ? <TriangleAlert className="h-6 w-6" /> : <CircleCheck className="h-6 w-6" />}
        </span>
        <p className="pt-1 text-[18px] font-extrabold leading-snug">{summary}</p>
      </div>

      {(items.length > 0 || due) && (
        <ul className="mt-3 space-y-2">
          {due && (
            <li className="flex items-center gap-2 rounded-2xl bg-orange-50 px-3 py-3 text-[16px] font-semibold text-orange-900">
              <Wrench className="h-5 w-5 shrink-0" /> {t('health.serviceDue')}
            </li>
          )}
          {items.map((h) => (
            <li key={h.key} className="flex items-center gap-2 rounded-2xl bg-orange-50 px-3 py-3 text-[16px] font-semibold text-orange-900">
              <Info className="h-5 w-5 shrink-0" /> {t(`health.${h.key}` as 'health.tyres')}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 rounded-2xl bg-slate-50 p-4">
        <p className="text-[14px] text-slate-500">{t('health.next')}</p>
        <p className={`text-[19px] font-extrabold leading-snug ${due ? 'text-orange-700' : ''}`}>{nextText}</p>
        {left > 0 && <p className="num text-[15px] font-semibold text-slate-600">{t('health.kmLeft', { km: km(left) })}</p>}
      </div>

      <Link to="/vehicle/service" className="btn-secondary mt-3 w-full">
        {t('health.details')} <ChevronRight className="h-5 w-5" />
      </Link>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export default function VehicleScreen() {
  const { state, actions } = useStore();
  const { t } = useI18n();
  const [sheetFor, setSheetFor] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [reached, setReached] = useState(false);
  const [laterFor, setLaterFor] = useState<string | null>(null);

  const ranked = useMemo(() => rankStations(stationOptions(state, 90), state.battery < state.settings.criticalBelow), [state]);
  const list = showAll ? ranked : ranked.filter((o) => o.reachable).slice(0, 3);
  const navStation = state.nav.stationId ? state.stations.find((s) => s.id === state.nav.stationId) ?? null : null;
  const sheetOption = sheetFor ? ranked.find((o) => o.station.id === sheetFor) ?? null : null;

  const go = (stationId: string) => {
    setSheetFor(null);
    setReached(false);
    actions.startNavigation(stationId);
    setTimeout(() => document.getElementById('stations')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <>
      <AppHeader title={t('veh.title')} />
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar" aria-label={t('veh.title')}>
        {[
          { id: 'battery', l: t('veh.battery'), icon: BatteryCharging },
          { id: 'stations', l: t('veh.stations'), icon: MapPin },
          { id: 'health', l: t('veh.health'), icon: Wrench },
        ].map(({ id, l, icon: Icon }) => (
          <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="chip shrink-0 bg-white text-[15px] text-slate-700 shadow-card ring-1 ring-slate-200">
            <Icon className="h-4 w-4 text-brand-700" /> {l}
          </button>
        ))}
      </nav>

      <SectionTitle id="battery">{t('veh.battery')}</SectionTitle>
      <BatterySection onGo={go} />

      <SectionTitle id="stations">{t('veh.stations')}</SectionTitle>
      <p className="mb-3 flex items-start gap-2 px-1 text-[14px] text-slate-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0" /> {t('st.demoNote')}
      </p>
      {navStation && state.nav.phase !== 'idle' && <NavBanner station={navStation} option={ranked.find((o) => o.station.id === navStation.id)} reached={reached} />}
      <StationMap
        stations={ranked.map((o) => o.station)}
        driver={state.driverLocation}
        selectedId={sheetFor ?? state.nav.stationId}
        onSelect={setSheetFor}
        routeTo={state.nav.phase !== 'idle' ? navStation : null}
        navigating={state.nav.phase === 'navigating'}
        onReachedEnd={() => setReached(true)}
        height={300}
      />
      <p className="mb-3 mt-2 px-1 text-[14px] text-slate-500">{t('st.tapPin')}</p>
      <div className="space-y-3">
        {list.map((o, i) => (
          <StationRow key={o.station.id} o={o} best={i === 0 && o.reachable} onOpen={() => setSheetFor(o.station.id)} onGo={() => go(o.station.id)} />
        ))}
      </div>
      <button onClick={() => setShowAll((v) => !v)} className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-1 text-[16px] font-semibold text-brand-800">
        {showAll ? t('st.showLess') : t('st.showAll', { n: ranked.length })}
      </button>

      <SectionTitle id="health">{t('veh.health')}</SectionTitle>
      <HealthSection />

      <StationSheet
        o={sheetOption}
        onClose={() => setSheetFor(null)}
        onGo={() => sheetOption && go(sheetOption.station.id)}
        onLater={() => {
          if (!sheetOption) return;
          setLaterFor(sheetOption.station.id);
          setSheetFor(null);
        }}
      />
      <TimeSheet
        open={!!laterFor}
        onClose={() => setLaterFor(null)}
        onPick={(d) => laterFor && actions.scheduleSession({ stationId: laterFor, scheduledFor: d, targetPct: 90, source: 'manual' })}
      />
    </>
  );
}
