import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppNotification, AppState, ChargingRecord, ChargingSession, IssueReport, NotificationCategory, Settings } from '../data/types';
import { TODAY_BATTERY, generateState, makeSimTrip } from '../data/seed';
import { dayKey, uid } from '../lib/format';
import { SERVICE_INTERVALS, chargeMinutes, kpp, odometer, tripKm } from '../lib/engine';
import type { Key, Vars } from '../i18n';

const STORAGE_KEY = 'nura-driver-state-v4';

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === 4 && dayKey(new Date(parsed.generatedAt)) === dayKey(new Date())) return parsed;
      if (parsed.version === 4) {
        // New day: rebuild the synthetic history but keep login, settings and the driver's own reports.
        const fresh = generateState();
        return {
          ...fresh,
          loggedIn: parsed.loggedIn,
          onboarded: parsed.onboarded,
          settings: parsed.settings,
          issues: [...parsed.issues.filter((i) => !fresh.issues.some((f) => f.id === i.id)), ...fresh.issues],
        };
      }
    }
  } catch {
    /* storage unavailable */
  }
  return generateState();
}

function save(s: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export interface Toast {
  id: number;
  tone: 'success' | 'warning' | 'danger' | 'info';
  title: Key;
  body?: Key;
  vars?: Vars;
}

export type Scenario = 'ok' | 'low' | 'critical' | 'service';

interface Actions {
  login(): void;
  finishOnboarding(): void;
  logout(): void;
  toggleOnline(): void;
  setBattery(pct: number): void;
  simulateTrip(): void;
  setScenario(s: Scenario): void;
  scheduleSession(input: { stationId: string; scheduledFor: Date; targetPct: number; source: ChargingSession['source']; silent?: boolean }): ChargingSession;
  updateSession(id: string, patch: Partial<Pick<ChargingSession, 'stationId' | 'scheduledFor' | 'targetPct'>>): void;
  cancelSession(id: string): void;
  startSession(id: string): void;
  completeSession(id: string): void;
  startNavigation(stationId: string): void;
  arrive(): void;
  endNavigation(): void;
  markRead(id: string): void;
  markAllRead(): void;
  submitIssue(input: { category: string; description: string; photo: string | null }): IssueReport;
  updateSettings(patch: Partial<Settings>): void;
  resetDemo(): void;
  toast(t: Omit<Toast, 'id'>): void;
  dismissToast(id: number): void;
}

interface Ctx {
  state: AppState;
  actions: Actions;
  toasts: Toast[];
}

const StoreContext = createContext<Ctx | null>(null);

type NewNote = { category: NotificationCategory; titleKey: Key; bodyKey: Key; vars?: Vars };

/** Adds a notification if the driver has that category switched on. */
function notify(s: AppState, n: NewNote): AppState {
  if (!s.settings.notify[n.category]) return s;
  const item: AppNotification = { ...n, id: uid('N'), createdAt: new Date().toISOString(), read: false };
  return { ...s, notifications: [item, ...s.notifications].slice(0, 60) };
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;
  const simSeq = useRef(1);

  useEffect(() => save(state), [state]);

  const toast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((ts) => [...ts.slice(-1), { ...t, id }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3500);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((ts) => ts.filter((x) => x.id !== id)), []);
  const later = (fn: () => void) => setTimeout(fn, 0);

  /** Moves the battery and raises a warning when a level is crossed. */
  const withBattery = useCallback(
    (s: AppState, next: number): AppState => {
      const pct = Math.max(0, Math.min(100, Math.round(next * 10) / 10));
      const prev = s.battery;
      let out: AppState = { ...s, battery: pct };
      const { criticalBelow, recommendBelow } = s.settings;
      const p = Math.round(pct);
      if (prev >= criticalBelow && pct < criticalBelow) {
        out = notify(out, { category: 'battery', titleKey: 'n.batteryLow.t', bodyKey: 'n.batteryLow.b', vars: { pct: p } });
        later(() => toast({ tone: 'danger', title: 'n.batteryLow.t', body: 'n.batteryLow.b', vars: { pct: p } }));
      } else if (prev >= recommendBelow && pct < recommendBelow) {
        out = notify(out, { category: 'battery', titleKey: 'n.chargeSoon.t', bodyKey: 'n.chargeSoon.b', vars: { pct: p } });
        later(() => toast({ tone: 'warning', title: 'n.chargeSoon.t', body: 'n.chargeSoon.b', vars: { pct: p } }));
      }
      return out;
    },
    [toast],
  );

  const completeSessionIn = useCallback((s: AppState, id: string): AppState => {
    const sess = s.sessions.find((x) => x.id === id);
    if (!sess || sess.status === 'Completed' || sess.status === 'Cancelled') return s;
    const st = s.stations.find((x) => x.id === sess.stationId)!;
    const startPct = sess.startPct ?? s.battery;
    const endPct = Math.max(s.battery, sess.targetPct);
    const energy = ((endPct - startPct) / 100) * s.vehicle.batteryCapacityKwh * (s.batteryHealth / 100);
    const rec: ChargingRecord = {
      id: uid('CHG'),
      date: sess.startedAt ?? new Date().toISOString(),
      stationId: st.id,
      startPct: Math.round(startPct),
      endPct: Math.round(endPct),
      durationMin: chargeMinutes(s, st, startPct, endPct),
      energyKwh: Math.round(energy * 100) / 100,
      cost: Math.round(energy * st.pricePerKwh),
    };
    const out: AppState = {
      ...s,
      battery: endPct,
      sessions: s.sessions.map((x) => (x.id === id ? { ...x, status: 'Completed', startPct, completedAt: new Date().toISOString() } : x)),
      chargingHistory: [rec, ...s.chargingHistory],
      nav: { stationId: null, phase: 'idle' },
    };
    return notify(out, { category: 'charging', titleKey: 'n.chargeDone.t', bodyKey: 'n.chargeDone.b', vars: { pct: Math.round(endPct) } });
  }, []);

  /* Live charging (demo speed): +1% per second until the target. */
  const charging = state.sessions.find((x) => x.status === 'Charging');
  useEffect(() => {
    if (!charging) return;
    const timer = setInterval(() => {
      setState((s) => {
        const sess = s.sessions.find((x) => x.id === charging.id);
        if (!sess || sess.status !== 'Charging') return s;
        const next = Math.min(sess.targetPct, s.battery + 1);
        if (next >= sess.targetPct) {
          later(() => toast({ tone: 'success', title: 't.chargeDone', body: 'n.chargeDone.b', vars: { pct: sess.targetPct } }));
          return completeSessionIn({ ...s, battery: next }, sess.id);
        }
        return { ...s, battery: next };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [charging?.id, completeSessionIn, toast]);

  /* Reminder 10 minutes before a planned charge. */
  useEffect(() => {
    const check = () => {
      const s = stateRef.current;
      const due = s.sessions.find((x) => x.status === 'Upcoming' && !x.reminded && new Date(x.scheduledFor).getTime() - Date.now() <= 10 * 60000);
      if (!due) return;
      const st = s.stations.find((x) => x.id === due.stationId);
      setState((cur) =>
        notify({ ...cur, sessions: cur.sessions.map((x) => (x.id === due.id ? { ...x, reminded: true } : x)) }, { category: 'charging', titleKey: 'n.chargeReminder.t', bodyKey: 'n.chargeReminder.b', vars: { station: st?.name ?? '' } }),
      );
      toast({ tone: 'info', title: 'n.chargeReminder.t', body: 'n.chargeReminder.b', vars: { station: st?.name ?? '' } });
    };
    const first = setTimeout(check, 2000);
    const t = setInterval(check, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [state.sessions.length, toast]);

  const actions: Actions = useMemo(
    () => ({
      login: () => setState((s) => ({ ...s, loggedIn: true })),
      finishOnboarding: () => setState((s) => ({ ...s, onboarded: true })),
      logout: () => setState((s) => ({ ...s, loggedIn: false, onboarded: false })),
      toggleOnline: () =>
        setState((s) => {
          const now = new Date();
          if (s.online) {
            const add = s.workLog.onlineSince ? now.getTime() - new Date(s.workLog.onlineSince).getTime() : 0;
            later(() => toast({ tone: 'info', title: 't.offDuty' }));
            return { ...s, online: false, workLog: { ...s.workLog, accumulatedMs: s.workLog.accumulatedMs + add, onlineSince: null } };
          }
          later(() => toast({ tone: 'success', title: 't.onDuty' }));
          return { ...s, online: true, workLog: { ...s.workLog, onlineSince: now.toISOString() } };
        }),
      setBattery: (pct) => setState((s) => withBattery(s, pct)),
      simulateTrip: () => {
        const s = stateRef.current;
        if (!s.online) return toast({ tone: 'warning', title: 't.needDuty' });
        if (s.battery < 3) return toast({ tone: 'danger', title: 't.noCharge' });
        const seq = simSeq.current++;
        setState((cur) => {
          const lastDrop = cur.trips.find((t) => t.status === 'Completed')?.drop ?? cur.driverLocation.area;
          const trip = makeSimTrip(seq + cur.trips.length, lastDrop);
          return withBattery({ ...cur, trips: [trip, ...cur.trips] }, cur.battery - tripKm(trip) / kpp(cur));
        });
        toast({ tone: 'success', title: 't.tripAdded', body: 't.tripAddedBody' });
      },
      setScenario: (sc) => {
        setState((s) => {
          const odo = odometer(s);
          const setTyre = (dueKm: number) =>
            s.maintenance.map((m, i) => (m.type === 'Tyre inspection' && s.maintenance.findIndex((x) => x.type === 'Tyre inspection') === i ? { ...m, odometerKm: odo + dueKm - SERVICE_INTERVALS['Tyre inspection'] } : m));
          const lastSvcIdx = s.maintenance.findIndex((m) => m.type === 'Periodic servicing');
          const setService = (leftKm: number) => {
            const lastServiceOdometer = odo + leftKm - s.serviceIntervalKm;
            return { lastServiceOdometer, maintenance: setTyre(leftKm < 500 ? 600 : 1800).map((m, i) => (i === lastSvcIdx ? { ...m, odometerKm: lastServiceOdometer } : m)) };
          };
          const base: AppState = { ...s, sessions: s.sessions.map((x) => (x.status === 'Upcoming' ? { ...x, status: 'Cancelled' } : x)), nav: { stationId: null, phase: 'idle' } };
          switch (sc) {
            case 'ok':
              return { ...base, battery: TODAY_BATTERY, ...setService(520) };
            case 'low':
              return withBattery({ ...base, ...setService(520) }, 27);
            case 'critical':
              return withBattery({ ...base, ...setService(520) }, 14);
            case 'service': {
              const out = { ...base, battery: TODAY_BATTERY, ...setService(120) };
              return notify(out, { category: 'maintenance', titleKey: 'n.service.t', bodyKey: 'n.service.b', vars: { km: 120 } });
            }
          }
        });
        toast({ tone: 'info', title: 't.scenario' });
      },
      scheduleSession: ({ stationId, scheduledFor, targetPct, source, silent }) => {
        const sess: ChargingSession = { id: uid('CS'), stationId, scheduledFor: scheduledFor.toISOString(), startPct: null, targetPct, status: 'Upcoming', source };
        setState((s) => {
          const st = s.stations.find((x) => x.id === stationId);
          const others = s.sessions.map((x) => (x.status === 'Upcoming' ? { ...x, status: 'Cancelled' as const } : x));
          if (silent) return { ...s, sessions: [sess, ...others] };
          return notify({ ...s, sessions: [sess, ...others] }, { category: 'charging', titleKey: 'n.chargePlanned.t', bodyKey: 'n.chargePlanned.b', vars: { station: st?.name ?? '', time: sess.scheduledFor } });
        });
        if (!silent) toast({ tone: 'success', title: 'n.chargePlanned.t' });
        return sess;
      },
      updateSession: (id, patch) => setState((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, ...patch, reminded: false } : x)) })),
      cancelSession: (id) => {
        setState((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, status: 'Cancelled' } : x)) }));
        toast({ tone: 'info', title: 't.planCancelled' });
      },
      startSession: (id) =>
        setState((s) => {
          if (s.sessions.some((x) => x.status === 'Charging' && x.id !== id)) {
            later(() => toast({ tone: 'warning', title: 't.alreadyCharging' }));
            return s;
          }
          const sess = s.sessions.find((x) => x.id === id);
          if (!sess) return s;
          const st = s.stations.find((x) => x.id === sess.stationId);
          const out: AppState = {
            ...s,
            nav: { stationId: null, phase: 'idle' },
            sessions: s.sessions.map((x) => (x.id === id ? { ...x, status: 'Charging', startPct: s.battery, startedAt: new Date().toISOString() } : x)),
          };
          const vars = { station: st?.name ?? '', from: Math.round(s.battery), to: sess.targetPct };
          later(() => toast({ tone: 'info', title: 'n.chargeStarted.t', body: 'n.chargeStarted.b', vars }));
          return notify(out, { category: 'charging', titleKey: 'n.chargeStarted.t', bodyKey: 'n.chargeStarted.b', vars });
        }),
      completeSession: (id) => {
        setState((s) => completeSessionIn(s, id));
        toast({ tone: 'success', title: 't.chargeDone' });
      },
      startNavigation: (stationId) => setState((s) => ({ ...s, nav: { stationId, phase: 'navigating', startedAt: new Date().toISOString() } })),
      arrive: () => {
        setState((s) => (s.nav.stationId ? { ...s, nav: { ...s.nav, phase: 'arrived' } } : s));
        toast({ tone: 'success', title: 't.arrived' });
      },
      endNavigation: () => setState((s) => ({ ...s, nav: { stationId: null, phase: 'idle' } })),
      markRead: (id) => setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllRead: () => {
        setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
        toast({ tone: 'success', title: 't.allRead' });
      },
      submitIssue: ({ category, description, photo }) => {
        const issue: IssueReport = { id: uid('ISS'), category, description, photo, createdAt: new Date().toISOString(), status: 'Submitted' };
        setState((s) => notify({ ...s, issues: [issue, ...s.issues] }, { category: 'maintenance', titleKey: 'n.issue.t', bodyKey: 'n.issue.b', vars: { cat: category, id: issue.id } }));
        toast({ tone: 'success', title: 'rep.sent', body: 'rep.sentBody', vars: { id: issue.id } });
        return issue;
      },
      updateSettings: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      resetDemo: () => {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        setState({ ...generateState(), loggedIn: true, onboarded: true });
        toast({ tone: 'success', title: 't.reset', body: 't.resetBody' });
      },
      toast,
      dismissToast,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toast, dismissToast, withBattery, completeSessionIn],
  );

  return <StoreContext.Provider value={{ state, actions, toasts }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside AppStoreProvider');
  return ctx;
}

/** Re-renders every `ms` so clocks and timers stay live. */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
