import L from 'leaflet';
import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Polygon, Polyline, TileLayer, useMap } from 'react-leaflet';
import type { Station } from '../data/types';
import { useI18n } from '../i18n';

const statusColor: Record<Station['status'], string> = {
  Available: '#059669',
  Busy: '#f59e0b',
  Full: '#ef4444',
  Offline: '#94a3b8',
};

const bolt = `<svg width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="1.5" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`;

function stationIcon(st: Station, selected: boolean) {
  const c = statusColor[st.status];
  const size = selected ? 46 : 36;
  return L.divIcon({
    className: '',
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 6],
    html: `<div style="position:relative;width:${size}px;height:${size + 8}px">
      <div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);background:${c};box-shadow:0 6px 14px ${c}66, 0 0 0 ${selected ? 4 : 3}px #fff;display:grid;place-items:center">
        <div style="transform:rotate(45deg);display:grid;place-items:center">${bolt}</div>
      </div>
      ${st.availableSlots > 0 ? `<span style="position:absolute;top:-6px;right:-8px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#111827;color:#fff;font:700 11px/20px 'Plus Jakarta Sans',sans-serif;text-align:center;box-shadow:0 0 0 2px #fff">${st.availableSlots}</span>` : ''}
    </div>`,
  });
}

const driverIcon = L.divIcon({
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: `<div style="position:relative;width:28px;height:28px">
    <span class="pulse-ring" style="position:absolute;inset:0;border-radius:50%;background:#3b82f6"></span>
    <span style="position:absolute;inset:5px;border-radius:50%;background:#2563eb;box-shadow:0 0 0 3px #fff, 0 4px 10px rgba(37,99,235,.5)"></span>
  </div>`,
});

const vehicleIcon = L.divIcon({
  className: '',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  html: `<div style="width:34px;height:34px;border-radius:12px;background:#065f46;display:grid;place-items:center;box-shadow:0 0 0 3px #fff,0 6px 14px rgba(0,0,0,.3)">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6ee7b7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg></div>`,
});

/** A simulated road route: a few bends between driver and station. */
export function simulatedRoute(from: { lat: number; lng: number }, to: { lat: number; lng: number }): [number, number][] {
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  return [
    [from.lat, from.lng],
    [from.lat + dLat * 0.08, from.lng + dLng * 0.42],
    [from.lat + dLat * 0.45, from.lng + dLng * 0.5],
    [from.lat + dLat * 0.62, from.lng + dLng * 0.86],
    [from.lat + dLat * 0.94, from.lng + dLng * 0.92],
    [to.lat, to.lng],
  ];
}

function pointAlong(path: [number, number][], t: number): [number, number] {
  const segs = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  let d = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i]) {
      const f = segs[i] ? d / segs[i] : 0;
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
    }
    d -= segs[i];
  }
  return path[path.length - 1];
}

/* Simplified vector base map — used when map tiles can't load (offline / sandboxed preview). */
const SEA: [number, number][] = [
  [13.16, 80.302], [13.1, 80.296], [13.06, 80.285], [13.03, 80.28], [13.0, 80.273], [12.97, 80.263], [12.93, 80.258], [12.88, 80.252], [12.84, 80.249], [12.84, 80.4], [13.16, 80.4],
];
const ROADS: [number, number][][] = [
  [[13.0067, 80.2206], [13.0213, 80.2231], [13.03, 80.24], [13.045, 80.248], [13.059, 80.25], [13.066, 80.262], [13.082, 80.276]], // Anna Salai
  [[13.0067, 80.2206], [12.998, 80.2], [12.985, 80.18], [12.968, 80.15], [12.951, 80.141], [12.925, 80.127], [12.9, 80.11]], // GST Rd
  [[13.006, 80.247], [12.985, 80.245], [12.965, 80.246], [12.94, 80.234], [12.901, 80.228], [12.86, 80.226]], // OMR
  [[13.0067, 80.2206], [13.035, 80.211], [13.05, 80.2121], [13.069, 80.195], [13.085, 80.21], [13.11, 80.21]], // Inner Ring Rd
  [[13.05, 80.2121], [13.043, 80.175], [13.0382, 80.1565], [13.035, 80.12]], // Arcot Rd
  [[13.0067, 80.2206], [12.979, 80.2212], [12.95, 80.205], [12.92, 80.19]], // Velachery
  [[13.0067, 80.2206], [13.013, 80.24], [13.0012, 80.2565], [12.983, 80.259], [12.95, 80.255], [12.9, 80.249]], // SP Rd / ECR
  [[13.0067, 80.2206], [13.022, 80.19], [13.03, 80.17], [13.0382, 80.1565]], // Mount–Poonamallee
  [[13.0418, 80.2341], [13.045, 80.248], [13.0368, 80.2676]], // T. Nagar – Mylapore
];
const LABELS: { name: string; lat: number; lng: number }[] = [
  { name: 'Anna Nagar', lat: 13.095, lng: 80.2 }, { name: 'T. Nagar', lat: 13.046, lng: 80.226 }, { name: 'Guindy', lat: 13.0, lng: 80.208 },
  { name: 'Velachery', lat: 12.972, lng: 80.212 }, { name: 'Adyar', lat: 12.995, lng: 80.262 }, { name: 'Tambaram', lat: 12.915, lng: 80.12 },
  { name: 'Porur', lat: 13.031, lng: 80.15 }, { name: 'OMR', lat: 12.96, lng: 80.237 }, { name: 'Sholinganallur', lat: 12.893, lng: 80.235 },
  { name: 'Bay of Bengal', lat: 12.98, lng: 80.33 },
];
const labelIcon = (name: string, sea: boolean) =>
  L.divIcon({ className: '', iconSize: [140, 18], iconAnchor: [70, 9], html: `<div style="text-align:center;font:600 12px 'Plus Jakarta Sans','Noto Sans Tamil',sans-serif;color:${sea ? '#3b82f6' : '#475569'};text-shadow:0 0 3px #fff,0 0 3px #fff">${name}</div>` });

function VectorBase() {
  const { t, tx } = useI18n();
  return (
    <>
      <Polygon positions={SEA} pathOptions={{ stroke: false, fillColor: '#bfdbfe', fillOpacity: 0.85 }} interactive={false} />
      {ROADS.map((r, i) => (
        <Polyline key={`c${i}`} positions={r} pathOptions={{ color: '#ffffff', weight: 7, opacity: 1 }} interactive={false} />
      ))}
      {ROADS.map((r, i) => (
        <Polyline key={`r${i}`} positions={r} pathOptions={{ color: '#fcd34d', weight: 3, opacity: 0.9 }} interactive={false} />
      ))}
      {LABELS.map((l) => (
        <Marker key={l.name} position={[l.lat, l.lng]} icon={labelIcon(l.name === 'Bay of Bengal' ? t('map.sea') : tx(l.name), l.name === 'Bay of Bengal')} interactive={false} keyboard={false} />
      ))}
    </>
  );
}

function Controller({ focus, bounds }: { focus: [number, number] | null; bounds: [number, number][] | null }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.flyToBounds(L.latLngBounds(bounds), { padding: [40, 40], duration: 0.8 });
    else if (focus) map.flyTo(focus, Math.max(map.getZoom(), 13), { duration: 0.7 });
  }, [focus?.[0], focus?.[1], bounds?.length, bounds?.[bounds.length - 1]?.[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 250);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

export interface StationMapProps {
  stations: Station[];
  driver: { lat: number; lng: number };
  selectedId: string | null;
  onSelect: (id: string) => void;
  routeTo: Station | null;
  navigating: boolean;
  onReachedEnd?: () => void;
  height?: number;
}

export function StationMap({ stations, driver, selectedId, onSelect, routeTo, navigating, onReachedEnd, height = 320 }: StationMapProps) {
  const { t, tx } = useI18n();
  const [tileErrors, setTileErrors] = useState(0);
  const useTiles = !__SINGLE_FILE__ && tileErrors < 4;
  const route = useMemo(() => (routeTo ? simulatedRoute(driver, routeTo) : null), [routeTo, driver]);
  const [progress, setProgress] = useState(0);
  const selected = stations.find((s) => s.id === selectedId) ?? null;

  useEffect(() => {
    setProgress(0);
    if (!navigating || !route) return;
    const start = Date.now();
    const t = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / 9000);
      setProgress(p);
      if (p >= 1) {
        clearInterval(t);
        onReachedEnd?.();
      }
    }, 100);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigating, route]);

  const vehiclePos = route && navigating ? pointAlong(route, progress) : null;

  return (
    <div className="relative overflow-hidden rounded-3xl ring-1 ring-slate-200" style={{ height }}>
      <MapContainer center={[driver.lat, driver.lng]} zoom={12} zoomControl={false} attributionControl={useTiles} className="h-full w-full" scrollWheelZoom={false}>
        {useTiles ? (
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            eventHandlers={{ tileerror: () => setTileErrors((n) => n + 1) }}
          />
        ) : (
          <VectorBase />
        )}
        {route && (
          <>
            <Polyline positions={route} pathOptions={{ color: '#065f46', weight: 9, opacity: 0.25, lineCap: 'round', lineJoin: 'round' }} />
            <Polyline positions={route} pathOptions={{ color: '#059669', weight: 5, opacity: 0.95, lineCap: 'round', lineJoin: 'round', dashArray: navigating ? undefined : '2 10' }} />
          </>
        )}
        {stations.map((st) => (
          <Marker key={st.id} position={[st.lat, st.lng]} icon={stationIcon(st, st.id === selectedId)} zIndexOffset={st.id === selectedId ? 1000 : 0} eventHandlers={{ click: () => onSelect(st.id) }} title={tx(st.name)} />
        ))}
        <Marker position={[driver.lat, driver.lng]} icon={driverIcon} zIndexOffset={500} title={t('st.you')} />
        {vehiclePos && <Marker position={vehiclePos} icon={vehicleIcon} zIndexOffset={2000} />}
        {selected && !route && <CircleMarker center={[selected.lat, selected.lng]} radius={26} pathOptions={{ color: '#059669', weight: 1, fillOpacity: 0.08 }} />}
        <Controller focus={selected ? [selected.lat, selected.lng] : null} bounds={route} />
      </MapContainer>
      {!useTiles && (
        <span className="pointer-events-none absolute bottom-2 left-2 z-[500] rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-500 shadow">{t('st.simpleMap')}</span>
      )}
      <div className="pointer-events-none absolute right-2 top-2 z-[500] flex flex-col gap-1 rounded-2xl bg-white/95 p-2 text-[12px] font-semibold shadow">
        {(['Available', 'Busy', 'Full', 'Offline'] as const).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: statusColor[s] }} /> {t(`st.${s}`)}
          </span>
        ))}
      </div>
    </div>
  );
}

export { statusColor };
