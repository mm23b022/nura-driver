import type { AppNotification, AppState, BatteryDay, ChargingRecord, Driver, IssueReport, MaintenanceRecord, Station, Trip, Vehicle } from './types';
import { dayKey, startOfDay } from '../lib/format';

/* ------------------------------------------------------------------ */
/* Fixed-seed random numbers, so the demo data is the same every time  */
/* ------------------------------------------------------------------ */
export const SEED = 1042;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Rng {
  next: () => number;
  constructor(seed: number) {
    this.next = mulberry32(seed);
  }
  range(min: number, max: number) {
    return min + (max - min) * this.next();
  }
  int(min: number, max: number) {
    return Math.floor(this.range(min, max + 1));
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  chance(p: number) {
    return this.next() < p;
  }
}

/* ------------------------------------------------------------------ */
/* Static reference data (all synthetic)                               */
/* ------------------------------------------------------------------ */

export const DRIVER_LOCATION = { lat: 13.0213, lng: 80.2231, area: 'Saidapet' };

/** Demo charging stations. These are NOT real NURA locations. */
export const STATION_SEED: Omit<Station, 'availableSlots' | 'waitMin' | 'status'>[] = [
  { id: 'st-guindy', name: 'Guindy Charging Point', area: 'Guindy', address: 'Near Guindy Industrial Estate', lat: 13.0105, lng: 80.212, totalPoints: 8, powerKw: 7.4, pricePerKwh: 14, open24h: true },
  { id: 'st-tnagar', name: 'T. Nagar Charging Point', area: 'T. Nagar', address: 'Usman Road, near Pondy Bazaar', lat: 13.0418, lng: 80.2341, totalPoints: 6, powerKw: 7.4, pricePerKwh: 15, open24h: false },
  { id: 'st-velachery', name: 'Velachery Charging Point', area: 'Velachery', address: '100 Feet Road, near Phoenix Mall', lat: 12.9791, lng: 80.2212, totalPoints: 10, powerKw: 12, pricePerKwh: 16, open24h: true },
  { id: 'st-adyar', name: 'Adyar Charging Point', area: 'Adyar', address: 'LB Road, near Adyar Depot', lat: 13.0012, lng: 80.2565, totalPoints: 5, powerKw: 7.4, pricePerKwh: 14, open24h: false },
  { id: 'st-annanagar', name: 'Anna Nagar Charging Point', area: 'Anna Nagar', address: '2nd Avenue, near Tower Park', lat: 13.085, lng: 80.2101, totalPoints: 8, powerKw: 7.4, pricePerKwh: 15, open24h: true },
  { id: 'st-tambaram', name: 'Tambaram Charging Point', area: 'Tambaram', address: 'GST Road, near bus stand', lat: 12.9249, lng: 80.1275, totalPoints: 12, powerKw: 12, pricePerKwh: 13, open24h: true },
  { id: 'st-porur', name: 'Porur Charging Point', area: 'Porur', address: 'Arcot Road, Porur junction', lat: 13.0382, lng: 80.1565, totalPoints: 6, powerKw: 7.4, pricePerKwh: 14, open24h: false },
  { id: 'st-omr', name: 'OMR Perungudi Charging Point', area: 'OMR', address: 'OMR, near Perungudi toll', lat: 12.9654, lng: 80.2461, totalPoints: 10, powerKw: 12, pricePerKwh: 16, open24h: true },
  { id: 'st-sholinganallur', name: 'Sholinganallur Charging Point', area: 'Sholinganallur', address: 'OMR, Sholinganallur signal', lat: 12.901, lng: 80.2279, totalPoints: 8, powerKw: 12, pricePerKwh: 15, open24h: true },
  { id: 'st-vadapalani', name: 'Vadapalani Charging Point', area: 'Vadapalani', address: 'Arcot Road, near Vadapalani metro', lat: 13.05, lng: 80.2121, totalPoints: 4, powerKw: 7.4, pricePerKwh: 15, open24h: false },
  { id: 'st-mylapore', name: 'Mylapore Charging Point', area: 'Mylapore', address: 'Luz Church Road, Mylapore', lat: 13.0368, lng: 80.2676, totalPoints: 4, powerKw: 3.3, pricePerKwh: 12, open24h: false },
  { id: 'st-depot', name: 'Saidapet Depot Charging', area: 'Saidapet', address: 'Jones Road, Saidapet', lat: 13.0236, lng: 80.2196, totalPoints: 14, powerKw: 3.3, pricePerKwh: 11, open24h: true },
];

const AREAS = [
  'Saidapet', 'Guindy', 'T. Nagar', 'Ashok Nagar', 'K.K. Nagar', 'Velachery', 'Adyar', 'Mylapore', 'Nungambakkam',
  'Kotturpuram', 'Nandanam', 'Teynampet', 'Alandur', 'West Mambalam', 'Kodambakkam', 'Anna Nagar',
  'Vadapalani', 'Besant Nagar', 'Thiruvanmiyur', 'Taramani', 'Perungudi', 'Egmore', 'Royapettah',
] as const;

/** Synthetic ride demand profile (0-100) for each hour of the day in the driver's area. */
export const DEMAND_BY_HOUR = [
  6, 4, 3, 3, 5, 12, 34, 62, 88, 92, 74, 58, 52, 40, 30, 33, 55, 84, 95, 90, 70, 48, 28, 14,
];

/** Synthetic "where trips are likely" by time of day (from past bookings in the demo data). */
export const HOTSPOT_BY_HOUR: { from: number; to: number; area: string }[] = [
  { from: 5, to: 10, area: 'Guindy' },
  { from: 10, to: 13, area: 'T. Nagar' },
  { from: 13, to: 16, area: 'Adyar' },
  { from: 16, to: 20, area: 'Velachery' },
  { from: 20, to: 23, area: 'T. Nagar' },
  { from: 23, to: 29, area: 'Egmore' },
];

/* Fares: Chennai-style meter — ₹50 for first 1.8 km, ₹18 / km after */
export function fareFor(distanceKm: number) {
  const raw = distanceKm <= 1.8 ? 50 : 50 + (distanceKm - 1.8) * 18;
  return Math.round(raw / 5) * 5;
}

/** Kaarthik's trips today (fixed so the demo always opens at ₹850 and 8 trips). */
const TODAY_TRIPS: { pickup: string; drop: string; km: number; fare: number; payment: 'Cash' | 'UPI'; tip?: number }[] = [
  { pickup: 'Saidapet', drop: 'Guindy', km: 3.2, fare: 75, payment: 'UPI' },
  { pickup: 'Guindy', drop: 'Velachery', km: 4.6, fare: 100, payment: 'Cash' },
  { pickup: 'Velachery', drop: 'Adyar', km: 5.8, fare: 120, payment: 'UPI' },
  { pickup: 'Adyar', drop: 'Mylapore', km: 3.9, fare: 90, payment: 'UPI' },
  { pickup: 'Mylapore', drop: 'Egmore', km: 5.2, fare: 110, payment: 'Cash' },
  { pickup: 'Anna Nagar', drop: 'Nungambakkam', km: 6.4, fare: 135, payment: 'UPI', tip: 10 },
  { pickup: 'T. Nagar', drop: 'Adyar', km: 5.5, fare: 115, payment: 'UPI' },
  { pickup: 'Saidapet', drop: 'Guindy', km: 3.6, fare: 95, payment: 'Cash' },
];
export const TODAY_BATTERY = 68;

/* ------------------------------------------------------------------ */
/* Generator                                                           */
/* ------------------------------------------------------------------ */

const DAYS = 30;
const HEALTH_NOW = 94;
const HEALTH_30D_AGO = 94.7;

export function kmPerPercent(vehicle: Vehicle, health: number) {
  return (vehicle.ratedRangeKm / 100) * (health / 100);
}

export function generateState(now = new Date()): AppState {
  const rng = new Rng(SEED);
  const today = startOfDay(now);

  const driver: Driver = {
    name: 'Kaarthik',
    fullName: 'Kaarthik Selvam',
    driverId: 'NURA-D1024',
    phone: '+91 98XXX X1024',
    email: 'kaarthik.demo@nura-driver.app',
    hub: 'NURA Saidapet Depot',
    joinedOn: new Date(today.getFullYear() - 1, today.getMonth() - 9, 12).toISOString(),
    language: 'Tamil, English',
    emergencyContact: { name: 'Meena (wife)', phone: '+91 97XXX X5521' },
    rating: 4.8,
    documents: [
      { name: 'Driving licence', number: 'TN09 2015 00XXXXX', status: 'Verified', validTill: '2031-03-14' },
      { name: 'Auto badge', number: 'BDG-CHN-XX4471', status: 'Verified', validTill: '2028-08-01' },
      { name: 'Aadhaar (KYC)', number: 'XXXX XXXX 4410', status: 'Verified' },
      { name: 'Police verification', number: 'PV-2025-XX812', status: 'Verified' },
      { name: 'Medical certificate', number: 'MFC-XX0931', status: 'Expiring soon', validTill: new Date(today.getTime() + 24 * 86400000).toISOString().slice(0, 10) },
      { name: 'Bank account for payouts', number: 'XXXX XXXX 8812', status: 'Pending' },
    ],
  };

  const vehicle: Vehicle = {
    vehicleId: 'NURA-EV1042',
    registration: 'TN XX AB 1234',
    model: 'NURA e-Auto Z1',
    variant: 'Passenger · 8 kWh',
    colour: 'Emerald green / black',
    purchasedOn: new Date(today.getFullYear() - 1, today.getMonth() - 9, 2).toISOString(),
    batteryCapacityKwh: 8,
    ratedRangeKm: 102,
    baseOdometerKm: 31840,
    chargingCyclesBase: 402,
    energyConsumedBaseKwh: 2310,
  };

  const stationsById = Object.fromEntries(STATION_SEED.map((s) => [s.id, s]));
  const offWeekday = (today.getDay() + 3) % 7; // weekly day off, never today/yesterday

  const trips: Trip[] = [];
  const allCharging: ChargingRecord[] = [];
  const batteryHistory: BatteryDay[] = [];
  let battery = 92;
  let tripSeq = 5200;
  let chgSeq = 300;

  const charge = (at: Date, stationId: string, target: number, health: number) => {
    const st = stationsById[stationId];
    const start = battery;
    const end = Math.max(start, target);
    const energy = ((end - start) / 100) * vehicle.batteryCapacityKwh * (health / 100);
    const durationMin = Math.max(10, Math.round((energy / (st.powerKw * 0.9)) * 60));
    allCharging.push({
      id: `CHG-${chgSeq++}`,
      date: at.toISOString(),
      stationId,
      startPct: Math.round(start),
      endPct: Math.round(end),
      durationMin,
      energyKwh: Math.round(energy * 100) / 100,
      cost: Math.round(energy * st.pricePerKwh),
    });
    battery = end;
    return durationMin;
  };

  /* Past 29 days: simulated in time order so battery, charging and trips agree. */
  for (let d = DAYS - 1; d >= 1; d--) {
    const date = new Date(today.getTime() - d * 86400000);
    const health = HEALTH_30D_AGO - ((HEALTH_30D_AGO - HEALTH_NOW) * (DAYS - 1 - d)) / (DAYS - 1) + rng.range(-0.06, 0.06);
    const kpp = kmPerPercent(vehicle, health);
    let minC = battery;
    let maxC = battery;
    const workDay = date.getDay() !== offWeekday;

    if (workDay) {
      let t = new Date(date);
      t.setHours(7, rng.int(0, 20), 0, 0);
      const endOfShift = new Date(date);
      endOfShift.setHours(21, 15, 0, 0);
      let tookLunch = false;
      let area: string = DRIVER_LOCATION.area;

      while (t < endOfShift) {
        if (!tookLunch && t.getHours() >= 13 && t.getHours() < 15) {
          tookLunch = true;
          if (battery < 50) {
            const sid = rng.pick(['st-guindy', 'st-depot', 'st-velachery', 'st-tnagar']);
            const mins = charge(new Date(t.getTime() + 10 * 60000), sid, rng.int(85, 92), health);
            t = new Date(t.getTime() + (mins + 25) * 60000);
          } else {
            t = new Date(t.getTime() + 45 * 60000);
          }
          maxC = Math.max(maxC, battery);
          continue;
        }
        if (battery < 24) {
          const sid = rng.pick(['st-guindy', 'st-velachery', 'st-tnagar', 'st-adyar', 'st-omr']);
          const mins = charge(t, sid, rng.int(80, 90), health);
          t = new Date(t.getTime() + (mins + 15) * 60000);
          maxC = Math.max(maxC, battery);
          continue;
        }

        const distance = Math.round((1.6 + Math.pow(rng.next(), 1.7) * 9.5) * 10) / 10;
        const approach = Math.round(rng.range(0.4, 1.9) * 10) / 10;
        const bookedAt = new Date(t.getTime() + rng.int(2, 14) * 60000);
        const rideMin = Math.round(distance * rng.range(3.4, 5.2) + approach * 3);
        const completedAt = new Date(bookedAt.getTime() + rideMin * 60000);
        const cancelled = rng.chance(0.05);
        const pickup: string = rng.chance(0.55) ? area : rng.pick(AREAS);
        let drop: string = rng.pick(AREAS);
        if (drop === pickup) drop = rng.pick(AREAS);
        const payment = rng.chance(0.62) ? 'UPI' : 'Cash';
        const fare = cancelled ? 0 : fareFor(distance);
        const tip = !cancelled && payment === 'UPI' && rng.chance(0.14) ? rng.pick([10, 10, 20, 20, 30, 50]) : 0;

        trips.push({
          id: `TRP-${tripSeq++}`,
          pickup,
          drop,
          bookedAt: bookedAt.toISOString(),
          completedAt: cancelled ? null : completedAt.toISOString(),
          distanceKm: cancelled ? 0 : distance,
          approachKm: approach,
          fare,
          tip,
          payment,
          status: cancelled ? 'Cancelled' : 'Completed',
        });
        battery -= (approach + (cancelled ? 0 : distance)) / kpp;
        minC = Math.min(minC, battery);
        if (!cancelled) area = drop;
        const h = completedAt.getHours();
        const gap = DEMAND_BY_HOUR[h] > 60 ? rng.int(4, 14) : rng.int(12, 32);
        t = new Date(completedAt.getTime() + gap * 60000);
      }
      if (battery < 55 || d === 1) {
        const night = new Date(date);
        night.setHours(22, rng.int(0, 40), 0, 0);
        charge(night, 'st-depot', d === 1 ? 100 : rng.int(96, 100), health);
      }
    } else if (battery < 70) {
      const noon = new Date(date);
      noon.setHours(11, 20, 0, 0);
      charge(noon, 'st-depot', 100, health);
    }
    maxC = Math.max(maxC, battery);
    batteryHistory.push({ date: dayKey(date), health: Math.round(health * 10) / 10, minCharge: Math.round(Math.max(0, minC)), maxCharge: Math.round(Math.min(100, maxC)) });
  }

  /* Today: Kaarthik's 8 fixed trips, with one lunch top-up so he is at 68% now. */
  {
    const kpp = kmPerPercent(vehicle, HEALTH_NOW);
    const startMs = new Date(today).setHours(7, 0, 0, 0);
    const window = Math.max(0, now.getTime() - startMs - 20 * 60000);
    const slot = Math.min(55, Math.max(12, window / 60000 / 9)) * 60000;
    const approach = [0.6, 1.1, 0.8, 1.2, 0.7, 1.5, 0.9, 0.6];
    const ends: number[] = TODAY_TRIPS.map((_, i) => now.getTime() - 20 * 60000 - (TODAY_TRIPS.length - 1 - i) * slot - (i < 6 ? slot : 0));
    const kmAfterCharge = TODAY_TRIPS.slice(6).reduce((s, x, i) => s + x.km + approach[6 + i], 0);
    let minC = battery;
    let maxC = battery;
    TODAY_TRIPS.forEach((x, i) => {
      if (i === 6) {
        const at = new Date(ends[5] + 12 * 60000);
        charge(at, 'st-guindy', Math.round(TODAY_BATTERY + kmAfterCharge / kpp), HEALTH_NOW);
        maxC = Math.max(maxC, battery);
      }
      const completed = new Date(ends[i]);
      const booked = new Date(completed.getTime() - Math.round(x.km * 4.2 + 6) * 60000);
      trips.push({
        id: `TRP-${tripSeq++}`,
        pickup: x.pickup,
        drop: x.drop,
        bookedAt: booked.toISOString(),
        completedAt: completed.toISOString(),
        distanceKm: x.km,
        approachKm: approach[i],
        fare: x.fare,
        tip: x.tip ?? 0,
        payment: x.payment,
        status: 'Completed',
      });
      battery -= (x.km + approach[i]) / kpp;
      minC = Math.min(minC, battery);
    });
    battery = TODAY_BATTERY;
    batteryHistory.push({ date: dayKey(today), health: HEALTH_NOW, minCharge: Math.round(minC), maxCharge: Math.round(Math.min(100, maxC)) });
  }

  /* Demo story: yesterday Kaarthik started late, so by this time he had earned about ₹700. */
  {
    const yKey = dayKey(new Date(today.getTime() - 86400000));
    const cutoff = new Date(today.getTime() - 86400000);
    cutoff.setHours(now.getHours(), now.getMinutes(), 0, 0);
    const earned = () =>
      trips
        .filter((t) => dayKey(new Date(t.bookedAt)) === yKey && t.completedAt && new Date(t.completedAt) <= cutoff)
        .reduce((sum, t) => sum + t.fare + t.tip, 0);
    while (earned() > 700) {
      const i = trips.findIndex((t) => dayKey(new Date(t.bookedAt)) === yKey);
      if (i < 0) break;
      trips.splice(i, 1);
    }
  }

  const chargingHistory = allCharging.slice(-20).reverse();
  const totalTripKm = trips.reduce((s, t) => s + t.distanceKm + t.approachKm, 0);
  const odometer = vehicle.baseOdometerKm + totalTripKm;

  /* Stations: demo availability */
  const stations: Station[] = STATION_SEED.map((s) => {
    const r = rng.next();
    let status: Station['status'] = 'Available';
    let available = Math.max(1, Math.round(s.totalPoints * rng.range(0.25, 0.75)));
    let wait = rng.int(0, 6);
    if (s.id === 'st-guindy') {
      available = 3;
      wait = 5;
    } else if (r < 0.12) {
      status = 'Offline';
      available = 0;
      wait = 0;
    } else if (r < 0.3) {
      status = 'Full';
      available = 0;
      wait = rng.int(25, 45);
    } else if (r < 0.5) {
      status = 'Busy';
      available = 1;
      wait = rng.int(10, 20);
    }
    return { ...s, status, availableSlots: available, waitMin: wait };
  });

  /* Maintenance: service every 5,000 km; last service ~4,480 km ago */
  const lastServiceOdometer = Math.round((odometer - 4480) / 10) * 10;
  const avgDailyKm = totalTripKm / DAYS;
  const dateFor = (odo: number) => new Date(today.getTime() - Math.round((odometer - odo) / avgDailyKm) * 86400000 + 10.5 * 3600000).toISOString();
  const mRaw: Omit<MaintenanceRecord, 'id' | 'date'>[] = [
    { type: 'Periodic servicing', odometerKm: lastServiceOdometer, workshop: 'NURA Service Centre, Guindy', notes: 'General check-up and wheel alignment.', cost: 1450 },
    { type: 'Battery inspection', odometerKm: lastServiceOdometer - 200, workshop: 'NURA Service Centre, Guindy', notes: 'Battery cells balanced. Connector cleaned.', cost: 0 },
    { type: 'Brake inspection', odometerKm: lastServiceOdometer - 2410, workshop: 'Sri Murugan Auto Works, Saidapet', notes: 'Rear brake shoes replaced.', cost: 980 },
    { type: 'Periodic servicing', odometerKm: lastServiceOdometer - 5000, workshop: 'NURA Service Centre, Guindy', notes: 'Suspension greased, lights checked.', cost: 1350 },
    { type: 'Motor inspection', odometerKm: lastServiceOdometer - 1500, workshop: 'NURA Service Centre, Guindy', notes: 'Motor temperature normal.', cost: 0 },
    { type: 'Periodic servicing', odometerKm: lastServiceOdometer - 10000, workshop: 'NURA Service Centre, Guindy', notes: 'Routine service. Horn replaced.', cost: 1620 },
    { type: 'Tyre inspection', odometerKm: lastServiceOdometer - 11720, workshop: 'Lakshmi Tyres, Ekkattuthangal', notes: 'All three tyres replaced.', cost: 4200 },
    { type: 'Battery inspection', odometerKm: lastServiceOdometer - 13300, workshop: 'NURA Service Centre, Guindy', notes: 'Battery check. No issues.', cost: 0 },
    { type: 'Periodic servicing', odometerKm: lastServiceOdometer - 15000, workshop: 'NURA Service Centre, Guindy', notes: 'Routine service, brake fluid top-up.', cost: 1280 },
    { type: 'Periodic servicing', odometerKm: lastServiceOdometer - 20000, workshop: 'NURA Service Centre, Guindy', notes: 'First free service.', cost: 0 },
  ];
  const maintenance: MaintenanceRecord[] = mRaw
    .map((m, i) => ({ ...m, id: `SRV-${110 - i}`, date: dateFor(m.odometerKm) }))
    .sort((a, b) => b.odometerKm - a.odometerKm);

  const ago = (mins: number) => new Date(now.getTime() - mins * 60000).toISOString();
  const issues: IssueReport[] = [
    { id: 'ISS-3007', category: 'Charging port', description: 'Charging gun does not lock fully. I have to hold it for charging to start.', photo: null, createdAt: ago(60 * 26), status: 'Under Review', response: 'Technician will check it at Saidapet depot.' },
    { id: 'ISS-2981', category: 'Brakes', description: 'Squeaking noise from rear brakes at signals.', photo: null, createdAt: ago(60 * 24 * 12), status: 'Resolved', response: 'Brake shoes replaced at the workshop.' },
    { id: 'ISS-2950', category: 'Lights & electricals', description: 'Left indicator was blinking very fast.', photo: null, createdAt: ago(60 * 24 * 21), status: 'Resolved', response: 'Bulb replaced during service.' },
  ];

  const yKey = dayKey(new Date(today.getTime() - 86400000));
  const yTrips = trips.filter((t) => dayKey(new Date(t.bookedAt)) === yKey && t.status === 'Completed');
  const notifications: AppNotification[] = [
    { id: 'n1', category: 'trips', titleKey: 'n.tripsToday.t', bodyKey: 'n.tripsToday.b', vars: { n: TODAY_TRIPS.length }, createdAt: ago(18), read: false },
    { id: 'n2', category: 'trips', titleKey: 'n.earnings.t', bodyKey: 'n.earnings.b', vars: { n: yTrips.length, amt: yTrips.reduce((s, t) => s + t.fare + t.tip, 0).toLocaleString('en-IN') }, createdAt: ago(60 * 12), read: false },
    { id: 'n3', category: 'charging', titleKey: 'n.chargeDone.t', bodyKey: 'n.chargeDone.b', vars: { pct: 100 }, createdAt: ago(60 * 19), read: true },
    { id: 'n4', category: 'general', titleKey: 'n.docs.t', bodyKey: 'n.docs.b', vars: { days: 24 }, createdAt: ago(60 * 40), read: true },
    { id: 'n5', category: 'general', titleKey: 'n.welcome.t', bodyKey: 'n.welcome.b', createdAt: ago(60 * 24 * 6), read: true },
  ];

  const startMs = new Date(today).setHours(7, 0, 0, 0);
  const worked = Math.max(0, now.getTime() - startMs - (now.getHours() >= 15 ? 50 * 60000 : 0));

  return {
    version: 4,
    loggedIn: false,
    onboarded: false,
    generatedAt: now.toISOString(),
    driver,
    vehicle,
    driverLocation: DRIVER_LOCATION,
    battery: TODAY_BATTERY,
    batteryHealth: HEALTH_NOW,
    online: true,
    workLog: { day: dayKey(today), accumulatedMs: Math.min(worked, 14 * 3600000), onlineSince: now.toISOString() },
    trips: trips.reverse(),
    batteryHistory,
    chargingHistory,
    stations,
    maintenance,
    lastServiceOdometer,
    serviceIntervalKm: 5000,
    issues,
    notifications,
    sessions: [],
    settings: {
      healthyAbove: 40,
      criticalBelow: 20,
      recommendBelow: 30,
      notify: { battery: true, charging: true, maintenance: true, trips: true, general: true },
    },
    nav: { stationId: null, phase: 'idle' },
  };
}

/** A new trip for the "Add a trip" demo button. */
export function makeSimTrip(seq: number, fromArea: string, now = new Date()): Trip {
  const rng = new Rng(SEED + seq * 7919);
  const distance = Math.round((1.8 + Math.pow(rng.next(), 1.6) * 8) * 10) / 10;
  const approach = Math.round(rng.range(0.4, 1.6) * 10) / 10;
  const mins = Math.round(distance * 4.2 + approach * 3);
  const booked = new Date(now.getTime() - mins * 60000 - 3 * 60000);
  let drop: string = rng.pick(AREAS);
  if (drop === fromArea) drop = rng.pick(AREAS);
  const payment = rng.chance(0.62) ? 'UPI' : 'Cash';
  return {
    id: `TRP-${9000 + seq}`,
    pickup: fromArea,
    drop,
    bookedAt: booked.toISOString(),
    completedAt: now.toISOString(),
    distanceKm: distance,
    approachKm: approach,
    fare: fareFor(distance),
    tip: payment === 'UPI' && rng.chance(0.15) ? 20 : 0,
    payment,
    status: 'Completed',
  };
}
