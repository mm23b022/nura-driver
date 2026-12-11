import { ChevronDown, Route } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, XAxis } from 'recharts';
import { AppHeader, EmptyState, Pill } from '../components/ui';
import type { Trip } from '../data/types';
import { useI18n } from '../i18n';
import { INCENTIVE_TRIPS, earningsBetween, earningsByTimeOfDay, earningsOn, tripsOn } from '../lib/engine';
import { dayKey, startOfDay } from '../lib/format';
import { useStore } from '../store/AppStore';

function TripRow({ trip }: { trip: Trip }) {
  const { t, tx, time, km, inr } = useI18n();
  const [open, setOpen] = useState(false);
  const cancelled = trip.status === 'Cancelled';
  return (
    <li>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
        <span className="min-w-0 flex-1">
          <span className={`block text-[16px] font-bold leading-snug ${cancelled ? 'text-slate-400 line-through' : ''}`}>
            {tx(trip.pickup)} → {tx(trip.drop)}
          </span>
          <span className="num mt-0.5 block text-[14px] text-slate-500">{time(trip.completedAt ?? trip.bookedAt)}</span>
          {cancelled && (
            <span className="mt-1 inline-block">
              <Pill tone="grey">{t('trips.cancelled')}</Pill>
            </span>
          )}
        </span>
        <span className={`num shrink-0 text-[18px] font-extrabold ${cancelled ? 'text-slate-400' : ''}`}>{inr(trip.fare + trip.tip)}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <dl className="mx-4 mb-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-2xl bg-slate-50 p-3 text-[14px]">
          <div>
            <dt className="text-slate-500">{t('trips.distance')}</dt>
            <dd className="font-semibold">{km(trip.distanceKm)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('trips.paidBy')}</dt>
            <dd className="font-semibold">
              {trip.payment === 'Cash' ? t('trips.cash') : t('trips.upi')}
              {trip.tip > 0 && <span className="block text-brand-700">{t('trips.tip', { n: trip.tip })}</span>}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('trips.booked')}</dt>
            <dd className="font-semibold">{time(trip.bookedAt)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('trips.finished')}</dt>
            <dd className="font-semibold">{trip.completedAt ? time(trip.completedAt) : '—'}</dd>
          </div>
        </dl>
      )}
    </li>
  );
}

function DayTrips({ day }: { day: Date }) {
  const { state } = useStore();
  const { t } = useI18n();
  const [limit, setLimit] = useState(12);
  const list = tripsOn(state, day);
  if (list.length === 0) {
    const isToday = dayKey(day) === dayKey(new Date());
    return <EmptyState icon={<Route className="h-6 w-6" />} title={isToday ? t('trips.empty.t') : t('trips.dayOff')} body={isToday ? t('trips.empty.b') : t('trips.dayOffBody')} />;
  }
  return (
    <>
      <ul className="card divide-y divide-slate-100">
        {list.slice(0, limit).map((trip) => (
          <TripRow key={trip.id} trip={trip} />
        ))}
      </ul>
      {list.length > limit && (
        <button onClick={() => setLimit((l) => l + 20)} className="mt-2 min-h-[48px] w-full text-[16px] font-semibold text-brand-800">
          {t('trips.showMore', { n: list.length - limit })}
        </button>
      )}
    </>
  );
}

export default function TripsScreen() {
  const { state } = useStore();
  const { t, inr, weekday, relDay } = useI18n();
  const [tab, setTab] = useState<'today' | 'week'>('today');
  const today = startOfDay(new Date());
  const [picked, setPicked] = useState(dayKey(today));

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today.getTime() - (6 - i) * 86400000);
        return { d, key: dayKey(d), ...earningsOn(state, d) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.trips],
  );
  const tomorrow = new Date(today.getTime() + 86400000);
  const week = earningsBetween(state, new Date(today.getTime() - 6 * 86400000), tomorrow);
  const prevWeek = earningsBetween(state, new Date(today.getTime() - 13 * 86400000), new Date(today.getTime() - 6 * 86400000));
  const weekAmt = week.fares + week.tips;
  const weekDiff = weekAmt - (prevWeek.fares + prevWeek.tips);
  const best = [...days].sort((a, b) => b.amount - a.amount)[0];

  const selDay = tab === 'today' ? today : days.find((x) => x.key === picked)?.d ?? today;
  const sel = earningsOn(state, selDay);
  const yesterday = earningsByTimeOfDay(state, new Date(today.getTime() - 86400000));
  const diff = sel.amount - yesterday.amount;
  const isToday = dayKey(selDay) === dayKey(today);

  return (
    <>
      <AppHeader title={t('trips.title')} />
      <div className="mb-4 grid grid-cols-2 rounded-2xl bg-slate-200/80 p-1" role="tablist">
        {(['today', 'week'] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => {
              setTab(k);
              if (k === 'today') setPicked(dayKey(today));
            }}
            className={`min-h-[48px] rounded-xl text-[16px] font-bold ${tab === k ? 'bg-white shadow' : 'text-slate-600'}`}
          >
            {k === 'today' ? t('trips.today') : t('trips.week')}
          </button>
        ))}
      </div>

      {tab === 'week' && (
        <section className="card mb-4 p-4">
          <p className="text-[15px] font-semibold text-slate-600">{t('trips.weekTotal')}</p>
          <p className="num text-[36px] font-extrabold leading-tight">{inr(weekAmt)}</p>
          <p className={`text-[15px] font-semibold ${weekDiff >= 0 ? 'text-brand-700' : 'text-orange-700'}`}>
            {weekDiff >= 0 ? `▲ ${t('trips.weekUp', { n: weekDiff.toLocaleString('en-IN') })}` : `▼ ${t('trips.weekDown', { n: Math.abs(weekDiff).toLocaleString('en-IN') })}`}
          </p>
          <div className="mt-3 h-[150px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days.map((x) => ({ ...x, label: weekday(x.d, true) }))} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 13, fill: '#475569' }} tickLine={false} axisLine={false} interval={0} />
                <Bar dataKey="amount" radius={[6, 6, 2, 2]} onClick={(d) => setPicked((d as unknown as { key: string }).key)} cursor="pointer">
                  {days.map((x) => (
                    <Cell key={x.key} fill={x.key === picked ? '#065f46' : '#a7f3d0'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {best.amount > 0 && <p className="mt-1 text-[15px] text-slate-600">{t('trips.bestDay', { day: weekday(best.d), n: best.amount.toLocaleString('en-IN') })}</p>}
          <p className="mb-2 mt-3 text-[14px] text-slate-500">{t('trips.pickDay')}</p>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar">
            {days.map((x) => (
              <button
                key={x.key}
                onClick={() => setPicked(x.key)}
                aria-pressed={picked === x.key}
                className={`flex min-h-[56px] min-w-[52px] flex-1 flex-col items-center justify-center rounded-2xl px-2 text-[13px] font-bold ${picked === x.key ? 'bg-brand-800 text-white' : 'bg-slate-100 text-slate-700'}`}
              >
                <span>{weekday(x.d, true)}</span>
                <span className="num text-[15px]">{x.d.getDate()}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Day summary */}
      <section className="rounded-3xl bg-brand-800 p-5 text-white">
        <p className="text-[16px] font-semibold text-white/80">{isToday ? t('trips.earnedToday') : t('trips.earnedOn', { day: relDay(selDay) })}</p>
        <p className="num mt-1 text-[44px] font-extrabold leading-none tracking-tight">{inr(sel.amount)}</p>
        <p className="mt-2 text-[17px] font-semibold">{sel.trips === 1 ? t('trips.countOne') : t('trips.count', { n: sel.trips })}</p>
        {isToday && yesterday.amount > 0 && (
          <p className="mt-1 text-[15px] text-white/85">{diff > 0 ? `▲ ${t('home.vsUp', { n: diff })}` : diff < 0 ? `▼ ${t('home.vsDown', { n: Math.abs(diff) })}` : t('home.vsSame')}</p>
        )}
        {isToday && <p className="mt-1 text-[15px] text-white/85">{sel.trips >= INCENTIVE_TRIPS ? t('home.bonusDone') : t('home.bonusLeft', { n: INCENTIVE_TRIPS - sel.trips })}</p>}
      </section>

      <h2 className="mb-2.5 mt-6 px-1 text-[19px] font-extrabold">{t('trips.list')}</h2>
      <DayTrips key={dayKey(selDay)} day={selDay} />
    </>
  );
}
