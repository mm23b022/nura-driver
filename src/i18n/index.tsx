import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, ta, taData, type Key } from './dict';

export type Lang = 'en' | 'ta';
export type Vars = Record<string, string | number>;
export type { Key };

const LANG_KEY = 'nura-driver-lang';

function fill(template: string, vars?: Vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

const TA_WEEKDAYS = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
const TA_WEEKDAYS_SHORT = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];
const TA_MONTHS = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];

function makeApi(lang: Lang) {
  const t = (key: Key, vars?: Vars) => fill((lang === 'ta' ? ta : en)[key] ?? en[key] ?? key, vars);
  /** Translate a data word (place, station, service type…). Falls back to the English text. */
  const tx = (text: string) => (lang === 'ta' ? taData[text] ?? text : text);

  const time = (input: string | Date) => {
    const d = typeof input === 'string' ? new Date(input) : input;
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const h12 = ((h + 11) % 12) + 1;
    if (lang === 'en') return `${h12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
    const part = h >= 4 && h < 12 ? 'காலை' : h >= 12 && h < 16 ? 'மதியம்' : h >= 16 && h < 19 ? 'சாயங்காலம்' : 'ராத்திரி';
    return `${part} ${h12}:${m}`;
  };
  const km = (n: number) => t('common.km', { n: (Math.round(n * 10) / 10).toLocaleString('en-IN') });
  const mins = (n: number) => {
    const v = Math.round(n);
    if (v < 60) return t('common.min', { n: v });
    const h = Math.floor(v / 60);
    const m = v % 60;
    return m ? t('common.hrMin', { h, m }) : t('common.hr', { h });
  };
  const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
  const weekday = (d: Date, short = false) =>
    lang === 'ta' ? (short ? TA_WEEKDAYS_SHORT : TA_WEEKDAYS)[d.getDay()] : d.toLocaleDateString('en-IN', { weekday: short ? 'short' : 'long' });
  const date = (input: string | Date, withYear = false) => {
    const d = typeof input === 'string' ? new Date(input) : input;
    if (lang === 'ta') return `${d.getDate()} ${TA_MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
  };
  const longDate = (d: Date) => (lang === 'ta' ? `${TA_WEEKDAYS[d.getDay()]}, ${d.getDate()} ${TA_MONTHS[d.getMonth()]}` : d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }));
  const relDay = (input: string | Date) => {
    const d = typeof input === 'string' ? new Date(input) : input;
    const a = new Date(d);
    a.setHours(0, 0, 0, 0);
    const b = new Date();
    b.setHours(0, 0, 0, 0);
    const diff = Math.round((b.getTime() - a.getTime()) / 86400000);
    if (diff === 0) return t('common.today');
    if (diff === 1) return t('common.yesterday');
    if (diff < 7) return weekday(d);
    return date(d);
  };
  const ago = (iso: string) => {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (lang === 'ta') {
      if (m < 1) return 'இப்போ தான்';
      if (m < 60) return `${m} நிமிஷம் முன்னாடி`;
      const h = Math.floor(m / 60);
      if (h < 24) return `${h} மணி நேரம் முன்னாடி`;
      const dd = Math.floor(h / 24);
      return dd === 1 ? 'நேத்து' : `${dd} நாள் முன்னாடி`;
    }
    if (m < 1) return 'Just now';
    if (m < 60) return `${m} min ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} hr ago`;
    const dd = Math.floor(h / 24);
    return dd === 1 ? 'Yesterday' : `${dd} days ago`;
  };
  /** Localise message values: times, distances, minutes and known place/station names. */
  const lv = (vars?: Vars): Vars | undefined =>
    vars &&
    Object.fromEntries(
      Object.entries(vars).map(([k, v]) => {
        if (k === 'time' && typeof v === 'string') return [k, time(v)];
        if ((k === 'km' || k === 'dist') && typeof v === 'number') return [k, km(v)];
        if (k === 'mins' && typeof v === 'number') return [k, mins(v)];
        if (typeof v === 'string') return [k, tx(v)];
        return [k, v];
      }),
    );
  /** t() for keys that may come from data (notifications, engine reasons). */
  const tv = (key: string, vars?: Vars) => t(key as Key, lv(vars));
  return { lang, t, tv, tx, time, km, mins, inr, weekday, date, longDate, relDay, ago };
}

export type I18n = ReturnType<typeof makeApi> & { setLang: (l: Lang) => void };

const Ctx = createContext<I18n | null>(null);

function initialLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'en' || v === 'ta') return v;
  } catch {
    /* ignore */
  }
  return 'en';
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === 'ta' ? 'ta' : 'en';
  }, [lang]);
  const api = useMemo(() => ({ ...makeApi(lang), setLang }), [lang, setLang]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useI18n must be used inside LangProvider');
  return c;
}
