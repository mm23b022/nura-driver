import type { AppState, ChargingSession, HealthIndicator, Station, Trip } from '../data/types';
import { DEMAND_BY_HOUR, HOTSPOT_BY_HOUR, kmPerPercent } from '../data/seed';
import type { Key, Vars } from '../i18n';
import { dayKey, roadKm, startOfDay } from './format';

/* ------------------------------------------------------------------ */
/* Battery                                                             */
/* ------------------------------------------------------------------ */

export type BatteryLevel = 'healthy' | 'low' | 'critical';

export const kpp = (s: AppState) => kmPerPercent(s.vehicle, s.batteryHealth);
export const rangeKm = (s: AppState, pct = s.battery) => Math.max(0, Math.round(pct * kpp(s)));

export function batteryLevel(s: AppState, pct = s.battery): BatteryLevel {
  if (pct < s.settings.criticalBelow) return 'critical';
  if (pct <= s.settings.healthyAbove) return 'low';
  return 'healthy';
}

export const levelColor: Record<BatteryLevel, { text: string; bg: string; fill: string; ring: string; label: string }> = {
  healthy: { text: 'text-brand-700', bg: 'bg-brand-50', fill: '#10b981', ring: 'ring-brand-200', label: 'Healthy' },
  low: { text: 'text-orange-600', bg: 'bg-orange-50', fill: '#f59e0b', ring: 'ring-orange-200', label: 'Low battery' },
  critical: { text: 'text-red-600', bg: 'bg-red-50', fill: '#ef4444', ring: 'ring-red-200', label: 'Critical' },
};

/* ------------------------------------------------------------------ */
/* Vehicle & trips                                                     */
/* ------------------------------------------------------------------ */

export const tripKm = (t: Trip) => t.distanceKm + t.approachKm;

export function odometer(s: AppState) {
  return Math.round(s.vehicle.baseOdometerKm + s.trips.reduce((sum, t) => sum + tripKm(t), 0));
}

export function kmToService(s: AppState) {
  return s.lastServiceOdometer + s.serviceIntervalKm - odometer(s);
}

export function avgDailyKm(s: AppState) {
  const days = new Set(s.trips.map((t) => dayKey(new Date(t.bookedAt))));
  const total = s.trips.reduce((sum, t) => sum + tripKm(t), 0);
  return days.size ? total / days.size : 0;
}

/** Estimated date of the next service, from km left and average daily km. */
export function nextServiceDate(s: AppState) {
  const perDay = avgDailyKm(s) * (6 / 7) || 70;
  const days = Math.max(0, kmToService(s) / perDay);
  return new Date(Date.now() + days * 86400000);
}

export const whPerKm = (s: AppState) => Math.round((s.vehicle.batteryCapacityKwh * 1000) / s.vehicle.ratedRangeKm);

export function chargingCycles(s: AppState) {
  return Math.round(s.vehicle.chargingCyclesBase + s.chargingHistory.reduce((sum, c) => sum + (c.endPct - c.startPct) / 100, 0));
}

export function energyConsumedKwh(s: AppState) {
  const windowKm = s.trips.reduce((sum, t) => sum + tripKm(t), 0);
  return Math.round(s.vehicle.energyConsumedBaseKwh + (windowKm * whPerKm(s)) / 1000);
}

export function vehicleAge(purchasedOn: string) {
  const p = new Date(purchasedOn);
  const n = new Date();
  let months = (n.getFullYear() - p.getFullYear()) * 12 + (n.getMonth() - p.getMonth());
  if (n.getDate() < p.getDate()) months -= 1;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return y ? `${y} yr ${m} mo` : `${m} months`;
}

export function tripsOn(s: AppState, day: Date) {
  const k = dayKey(day);
  return s.trips.filter((t) => dayKey(new Date(t.bookedAt)) === k);
}

export function workedMs(s: AppState, now = Date.now()) {
  const live = s.online && s.workLog.onlineSince ? now - new Date(s.workLog.onlineSince).getTime() : 0;
  return s.workLog.accumulatedMs + Math.max(0, live);
}

export function todayStats(s: AppState) {
  const list = tripsOn(s, new Date());
  const done = list.filter((t) => t.status === 'Completed');
  return {
    trips: done.length,
    cancelled: list.length - done.length,
    earnings: done.reduce((sum, t) => sum + t.fare + t.tip, 0),
    distance: Math.round(list.reduce((sum, t) => sum + tripKm(t), 0) * 10) / 10,
    workedMs: workedMs(s),
  };
}

/** How often each check is due, in km. Shared by health indicators and reminders. */
export const SERVICE_INTERVALS: Record<string, number> = {
  'Periodic servicing': 5000,
  'Brake inspection': 8000,
  'Tyre inspection': 18000,
  'Battery inspection': 6000,
  'Motor inspection': 10000,
};

export function dueStatus(dueKm: number): HealthIndicator['status'] {
  return dueKm <= 300 ? 'Service due' : dueKm <= 1000 ? 'Attention required' : 'Good';
}

/** km left until a check of this type is due (negative = overdue). */
export function dueInKm(s: AppState, type: string) {
  if (type === 'Periodic servicing') return kmToService(s);
  const last = s.maintenance.find((m) => m.type === type);
  return (last?.odometerKm ?? 0) + (SERVICE_INTERVALS[type] ?? 5000) - odometer(s);
}

const dueText = (d: number) => (d > 0 ? `Check due in ${d.toLocaleString('en-IN')} km` : `Check overdue by ${Math.abs(d).toLocaleString('en-IN')} km`);

export function healthIndicators(s: AppState): HealthIndicator[] {
  const tyres = dueInKm(s, 'Tyre inspection');
  const brakes = dueInKm(s, 'Brake inspection');
  const motor = dueInKm(s, 'Motor inspection');
  const left = kmToService(s);
  return [
    {
      key: 'battery',
      label: 'Battery',
      status: s.batteryHealth >= 90 ? 'Good' : s.batteryHealth >= 80 ? 'Attention required' : 'Service due',
      detail: `Health ${s.batteryHealth}% · cells balanced`,
    },
    { key: 'tyres', label: 'Tyres', status: dueStatus(tyres), detail: dueText(tyres) },
    { key: 'brakes', label: 'Brakes', status: dueStatus(brakes), detail: dueText(brakes) },
    { key: 'motor', label: 'Motor', status: dueStatus(motor), detail: 'Temperature normal · no fault codes' },
    {
      key: 'servicing',
      label: 'General servicing',
      status: dueStatus(left),
      detail: left > 0 ? `Due in ${left.toLocaleString('en-IN')} km` : `Overdue by ${Math.abs(left).toLocaleString('en-IN')} km`,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Earnings                                                            */
/* ------------------------------------------------------------------ */

export const INCENTIVE_TRIPS = 12;
export const INCENTIVE_AMOUNT = 150;

export function earningsBetween(s: AppState, from: Date, to: Date) {
  const list = s.trips.filter((t) => {
    const d = new Date(t.bookedAt);
    return d >= from && d < to;
  });
  const done = list.filter((t) => t.status === 'Completed');
  const fares = done.reduce((sum, t) => sum + t.fare, 0);
  const tips = done.reduce((sum, t) => sum + t.tip, 0);
  const byDay = new Map<string, number>();
  done.forEach((t) => {
    const k = dayKey(new Date(t.bookedAt));
    byDay.set(k, (byDay.get(k) ?? 0) + 1);
  });
  const incentiveDays = [...byDay.values()].filter((n) => n >= INCENTIVE_TRIPS).length;
  const incentives = incentiveDays * INCENTIVE_AMOUNT;
  const charging = s.chargingHistory
    .filter((c) => {
      const d = new Date(c.date);
      return d >= from && d < to;
    })
    .reduce((sum, c) => sum + c.cost, 0);
  const cash = done.filter((t) => t.payment === 'Cash').reduce((sum, t) => sum + t.fare + t.tip, 0);
  const upi = fares + tips - cash;
  return {
    list,
    trips: done.length,
    cancelled: list.length - done.length,
    fares,
    tips,
    incentives,
    incentiveDays,
    charging,
    gross: fares + tips + incentives,
    net: fares + tips + incentives - charging,
    cash,
    upi,
    distance: list.reduce((sum, t) => sum + tripKm(t), 0),
    activeDays: byDay.size,
  };
}

export function dailySeries(s: AppState, days: number) {
  const today = startOfDay(new Date());
  const out: { key: string; label: string; earnings: number; trips: number; km: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const list = tripsOn(s, d).filter((t) => t.status === 'Completed');
    out.push({
      key: dayKey(d),
      label: days <= 7 ? d.toLocaleDateString('en-IN', { weekday: 'short' }) : String(d.getDate()),
      earnings: list.reduce((sum, t) => sum + t.fare + t.tip, 0),
      trips: list.length,
      km: Math.round(list.reduce((sum, t) => sum + tripKm(t), 0)),
    });
  }
  return out;
}

export function weeklySeries(s: AppState) {
  const today = startOfDay(new Date());
  const out: { label: string; earnings: number; trips: number }[] = [];
  for (let w = 3; w >= 0; w--) {
    const to = new Date(today.getTime() + 86400000 - w * 7 * 86400000);
    const from = new Date(to.getTime() - 7 * 86400000);
    const e = earningsBetween(s, from, to);
    out.push({
      label: w === 0 ? 'This week' : `${from.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
      earnings: e.fares + e.tips,
      trips: e.trips,
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Smart charging recommendation engine (rule-based)                   */
/* The engine returns codes + values; screens turn them into sentences */
/* in the driver's language.                                           */
/* ------------------------------------------------------------------ */

export const SHIFT_END_HOUR = 21;
const RESERVE_PCT = 8; // never plan to go below this
const SAFETY_BUFFER_KM = 10;
const CITY_SPEED_KMH = 16;
const HIGH_DEMAND = 60;
const LOW_DEMAND = 45;

/** Expected km driven per hour, based on demand at that hour. */
const kmPerHour = (h: number) => 4 + (DEMAND_BY_HOUR[h % 24] / 100) * 10;

export function expectedKmBetween(fromH: number, toH: number) {
  let total = 0;
  for (let t = fromH; t < toH; t += 0.25) total += kmPerHour(Math.floor(t)) * 0.25;
  return Math.round(total);
}

export interface StationOption {
  station: Station;
  distanceKm: number;
  travelMin: number;
  waitMin: number;
  chargeMin: number;
  arrivalPct: number;
  totalMin: number;
  reachable: boolean;
}

export function chargeMinutes(s: AppState, st: Station, fromPct: number, toPct: number) {
  const kwh = (Math.max(0, toPct - fromPct) / 100) * s.vehicle.batteryCapacityKwh * (s.batteryHealth / 100);
  return Math.max(5, Math.round((kwh / (st.powerKw * 0.9)) * 60));
}

export function stationOptions(s: AppState, targetPct = 90): StationOption[] {
  const usable = Math.max(0, (s.battery - RESERVE_PCT / 2) * kpp(s));
  return s.stations
    .map((st) => {
      const distanceKm = roadKm(s.driverLocation, st);
      const travelMin = Math.max(2, Math.round((distanceKm / CITY_SPEED_KMH) * 60));
      const arrivalPct = Math.max(0, s.battery - distanceKm / kpp(s));
      const chargeMin = chargeMinutes(s, st, arrivalPct, targetPct);
      const waitMin = st.status === 'Offline' ? 0 : st.waitMin;
      return {
        station: st,
        distanceKm,
        travelMin,
        waitMin,
        chargeMin,
        arrivalPct,
        totalMin: travelMin + waitMin + chargeMin,
        reachable: st.status !== 'Offline' && distanceKm <= usable,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Sort for "best station for me": shortest total time, prefer free chargers. */
export function rankStations(options: StationOption[], critical = false) {
  return [...options].sort((a, b) => {
    const score = (o: StationOption) =>
      (o.reachable ? 0 : 10000) + (critical ? o.distanceKm * 4 + o.waitMin : o.totalMin + o.distanceKm * 3 + (o.station.availableSlots ? 0 : 15));
    return score(a) - score(b);
  });
}

export type RecLevel = 'none' | 'plan' | 'soon' | 'now';
export interface Reason {
  k: Key;
  v?: Vars;
}

export interface Recommendation {
  level: RecLevel;
  option: StationOption | null;
  targetPct: number;
  suggestedAt: Date;
  /** true when we suggest waiting for a quieter hour */
  waitForQuiet: boolean;
  reasons: Reason[];
  rangeKm: number;
  kmRestOfShift: number;
  demandNow: number;
}

function nextLowDemandHour(fromHour: number) {
  for (let h = Math.ceil(fromHour); h < SHIFT_END_HOUR; h++) {
    if (DEMAND_BY_HOUR[h] < LOW_DEMAND) return h;
  }
  return null;
}

function roundUpQuarter(d: Date) {
  const x = new Date(d);
  x.setMinutes(Math.ceil((x.getMinutes() + 1) / 15) * 15, 0, 0);
  return x;
}

/** Values in reasons: `station` is a station name, `time` an ISO string, `km`/`mins` raw numbers. */
export function recommend(s: AppState, now = new Date()): Recommendation {
  const hourNow = now.getHours() + now.getMinutes() / 60;
  const range = rangeKm(s);
  const usable = Math.max(0, (s.battery - RESERVE_PCT) * kpp(s));
  const demandNow = DEMAND_BY_HOUR[now.getHours()];
  const kmRestOfShift = hourNow < SHIFT_END_HOUR ? expectedKmBetween(hourNow, SHIFT_END_HOUR) : 0;
  const workedH = workedMs(s, now.getTime()) / 3600000;
  const { criticalBelow, recommendBelow, healthyAbove } = s.settings;
  const critical = s.battery < criticalBelow;
  const target = critical ? 80 : 90;
  const best = rankStations(stationOptions(s, target), critical).find((o) => o.reachable) ?? null;
  const lowHour = nextLowDemandHour(hourNow);
  const atHour = (h: number) => {
    const d = new Date(now);
    d.setHours(h, 0, 0, 0);
    return d;
  };
  const base = { option: best, targetPct: target, rangeKm: range, kmRestOfShift, demandNow };
  const rangeReason: Reason = { k: 'why.range', v: { km: range } };
  const stationReason: Reason | null = best ? { k: 'why.station', v: { station: best.station.name, free: best.station.availableSlots } } : null;
  const chargeReason: Reason | null = best ? { k: 'why.charge', v: { pct: target, mins: best.chargeMin } } : null;

  if (!best) {
    return { ...base, level: 'now', suggestedAt: now, waitForQuiet: false, reasons: [rangeReason, { k: 'why.noStation' }] };
  }

  // 1. Very low — safety first, ignore busy hours
  if (critical) {
    return { ...base, level: 'now', suggestedAt: now, waitForQuiet: false, reasons: [rangeReason, { k: 'why.critical' }, stationReason!, chargeReason!] };
  }

  // 2. Low — wait for a quieter hour only if it's safe
  if (s.battery < recommendBelow) {
    if (lowHour !== null && demandNow >= HIGH_DEMAND && lowHour > hourNow) {
      const kmUntil = expectedKmBetween(hourNow, lowHour);
      if (usable - kmUntil - best.distanceKm >= SAFETY_BUFFER_KM) {
        const when = atHour(lowHour);
        return {
          ...base,
          level: 'plan',
          suggestedAt: when,
          waitForQuiet: true,
          reasons: [rangeReason, { k: 'why.busyWait', v: { time: when.toISOString() } }, stationReason!],
        };
      }
    }
    return { ...base, level: 'soon', suggestedAt: roundUpQuarter(new Date(now.getTime() + 15 * 60000)), waitForQuiet: false, reasons: [rangeReason, stationReason!, chargeReason!] };
  }

  // 3. Getting low, or not enough for the rest of the shift — plan a top-up in a quiet hour
  const needsMore = kmRestOfShift + SAFETY_BUFFER_KM > usable;
  if (s.battery <= healthyAbove || needsMore) {
    const h = lowHour ?? Math.min(SHIFT_END_HOUR, Math.ceil(hourNow));
    const kmUntil = expectedKmBetween(hourNow, Math.max(hourNow, h));
    const canWait = lowHour !== null && usable - kmUntil - best.distanceKm >= SAFETY_BUFFER_KM;
    const when = canWait ? atHour(h) : roundUpQuarter(new Date(now.getTime() + 30 * 60000));
    const reasons: Reason[] = [rangeReason];
    if (needsMore) reasons.push({ k: 'why.shift', v: { km: kmRestOfShift } });
    if (canWait) reasons.push({ k: 'why.quiet', v: { time: when.toISOString() } });
    if (workedH >= 9) reasons.push({ k: 'why.tired', v: { h: Math.round(workedH) } });
    reasons.push(stationReason!);
    return { ...base, level: 'plan', suggestedAt: when, waitForQuiet: canWait, reasons };
  }

  // 4. Healthy — nothing to do
  return { ...base, level: 'none', targetPct: 100, suggestedAt: atHour(SHIFT_END_HOUR + 1), waitForQuiet: false, reasons: [rangeReason, { k: 'why.enough' }] };
}

/* ------------------------------------------------------------------ */
/* Simple helpers the screens use                                      */
/* ------------------------------------------------------------------ */

/** Area where trips are more likely right now (from synthetic past bookings). */
export function demandArea(now = new Date()) {
  const h = now.getHours() < 5 ? now.getHours() + 24 : now.getHours();
  return HOTSPOT_BY_HOUR.find((x) => h >= x.from && h < x.to)?.area ?? 'T. Nagar';
}

/** Days until the next periodic service, from km left and how much the driver drives. */
export function serviceDays(s: AppState) {
  const perDay = avgDailyKm(s) * (6 / 7) || 80;
  return Math.max(0, Math.round(kmToService(s) / perDay));
}

export function batteryCondition(s: AppState): 'good' | 'ok' | 'check' {
  return s.batteryHealth >= 90 ? 'good' : s.batteryHealth >= 80 ? 'ok' : 'check';
}

export function earningsOn(s: AppState, day: Date) {
  const list = tripsOn(s, day).filter((t) => t.status === 'Completed');
  return { trips: list.length, amount: list.reduce((sum, t) => sum + t.fare + t.tip, 0) };
}

/** Earnings on a day, counting only trips finished before the given time of day (fair comparison with today). */
export function earningsByTimeOfDay(s: AppState, day: Date, now = new Date()) {
  const cutoff = new Date(day);
  cutoff.setHours(now.getHours(), now.getMinutes(), 0, 0);
  const list = tripsOn(s, day).filter((t) => t.status === 'Completed' && t.completedAt && new Date(t.completedAt) <= cutoff);
  return { trips: list.length, amount: list.reduce((sum, t) => sum + t.fare + t.tip, 0) };
}

/** When a charging session will reach its target. */
export function chargeReadyAt(s: AppState, sess: ChargingSession, now = new Date()) {
  const st = s.stations.find((x) => x.id === sess.stationId);
  if (!st) return now;
  return new Date(now.getTime() + chargeMinutes(s, st, s.battery, sess.targetPct) * 60000);
}

export type HomeAction =
  | { kind: 'charging'; session: ChargingSession; station: Station; readyAt: Date }
  | { kind: 'navigating'; station: Station; distanceKm: number }
  | { kind: 'critical' | 'low'; rec: Recommendation }
  | { kind: 'service'; kmLeft: number }
  | { kind: 'planned'; session: ChargingSession; station: Station }
  | { kind: 'plan'; rec: Recommendation }
  | { kind: 'ok'; serviceDays: number | null };

/** Picks the ONE most important thing for the driver to see on Home. */
export function homeAction(s: AppState, now = new Date()): HomeAction {
  const charging = s.sessions.find((x) => x.status === 'Charging');
  if (charging) return { kind: 'charging', session: charging, station: s.stations.find((x) => x.id === charging.stationId)!, readyAt: chargeReadyAt(s, charging, now) };
  if (s.nav.stationId && s.nav.phase !== 'idle') {
    const st = s.stations.find((x) => x.id === s.nav.stationId)!;
    return { kind: 'navigating', station: st, distanceKm: roadKm(s.driverLocation, st) };
  }
  const rec = recommend(s, now);
  if (s.battery < s.settings.criticalBelow) return { kind: 'critical', rec };
  const planned = s.sessions.filter((x) => x.status === 'Upcoming').sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor))[0];
  if (s.battery < s.settings.recommendBelow && !planned) return { kind: 'low', rec };
  const left = kmToService(s);
  if (left <= 300) return { kind: 'service', kmLeft: left };
  if (planned) return { kind: 'planned', session: planned, station: s.stations.find((x) => x.id === planned.stationId)! };
  if (rec.level === 'plan') return { kind: 'plan', rec };
  return { kind: 'ok', serviceDays: left <= 1000 ? serviceDays(s) : null };
}
