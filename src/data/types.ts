export type NotificationCategory = 'battery' | 'charging' | 'maintenance' | 'trips' | 'general';

export interface Driver {
  name: string;
  fullName: string;
  driverId: string;
  phone: string;
  email: string;
  hub: string;
  joinedOn: string; // ISO date
  language: string;
  emergencyContact: { name: string; phone: string };
  rating: number;
  documents: { name: string; number: string; status: 'Verified' | 'Pending' | 'Expiring soon'; validTill?: string }[];
}

export interface Vehicle {
  vehicleId: string;
  registration: string;
  model: string;
  variant: string;
  colour: string;
  purchasedOn: string; // ISO date
  batteryCapacityKwh: number;
  ratedRangeKm: number; // at 100% charge and 100% health
  baseOdometerKm: number; // odometer before the 30-day trip window
  chargingCyclesBase: number;
  energyConsumedBaseKwh: number;
}

export interface Trip {
  id: string;
  pickup: string;
  drop: string;
  bookedAt: string; // ISO
  completedAt: string | null; // ISO
  distanceKm: number;
  approachKm: number; // empty km driven to reach the pickup
  fare: number;
  tip: number;
  payment: 'Cash' | 'UPI';
  status: 'Completed' | 'Cancelled';
}

export interface BatteryDay {
  date: string; // ISO date (yyyy-mm-dd)
  health: number; // %
  minCharge: number;
  maxCharge: number;
}

export interface ChargingRecord {
  id: string;
  date: string; // ISO datetime of start
  stationId: string;
  startPct: number;
  endPct: number;
  durationMin: number;
  energyKwh: number;
  cost: number;
}

export type StationStatus = 'Available' | 'Busy' | 'Full' | 'Offline';

export interface Station {
  id: string;
  name: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  totalPoints: number;
  availableSlots: number;
  waitMin: number;
  powerKw: number;
  pricePerKwh: number;
  status: StationStatus;
  open24h: boolean;
}

export interface MaintenanceRecord {
  id: string;
  date: string;
  type: string;
  odometerKm: number;
  workshop: string;
  notes: string;
  cost: number;
}

export type ComponentHealth = 'Good' | 'Attention required' | 'Service due';

export interface HealthIndicator {
  key: 'battery' | 'tyres' | 'brakes' | 'motor' | 'servicing';
  label: string;
  status: ComponentHealth;
  detail: string;
}

export interface IssueReport {
  id: string;
  category: string;
  description: string;
  photo: string | null; // small data URL thumbnail
  createdAt: string;
  status: 'Submitted' | 'Under Review' | 'Resolved';
  response?: string;
}

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  /** Text keys from src/i18n/dict.ts, so the message follows the chosen language. */
  titleKey: string;
  bodyKey: string;
  /** Values for the message. Strings are translated if they are known place/station names. `time` is an ISO date. */
  vars?: Record<string, string | number>;
  createdAt: string;
  read: boolean;
}

export interface ChargingSession {
  id: string;
  stationId: string;
  scheduledFor: string; // ISO datetime
  startPct: number | null;
  targetPct: number;
  status: 'Upcoming' | 'Charging' | 'Completed' | 'Cancelled';
  source: 'recommendation' | 'manual';
  startedAt?: string;
  completedAt?: string;
  reminded?: boolean;
}

export interface Settings {
  healthyAbove: number; // e.g. 40
  criticalBelow: number; // e.g. 20
  recommendBelow: number; // e.g. 30
  notify: Record<NotificationCategory, boolean>;
}

export interface WorkLog {
  day: string; // yyyy-mm-dd
  accumulatedMs: number;
  onlineSince: string | null;
}

export interface NavState {
  stationId: string | null;
  phase: 'idle' | 'navigating' | 'arrived';
  startedAt?: string;
}

export interface AppState {
  version: number;
  loggedIn: boolean;
  onboarded: boolean;
  generatedAt: string;
  driver: Driver;
  vehicle: Vehicle;
  driverLocation: { lat: number; lng: number; area: string };
  battery: number; // current %
  batteryHealth: number; // current %
  online: boolean;
  workLog: WorkLog;
  trips: Trip[];
  batteryHistory: BatteryDay[];
  chargingHistory: ChargingRecord[];
  stations: Station[];
  maintenance: MaintenanceRecord[];
  lastServiceOdometer: number;
  serviceIntervalKm: number;
  issues: IssueReport[];
  notifications: AppNotification[];
  sessions: ChargingSession[];
  settings: Settings;
  nav: NavState;
}
