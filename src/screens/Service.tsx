import { Camera, ChevronDown, ClipboardList, ImagePlus, MessageSquare, Send, Trash2, Wrench } from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AppHeader, EmptyState, Pill, SectionTitle, Sheet } from '../components/ui';
import type { IssueReport } from '../data/types';
import { useI18n } from '../i18n';
import { dueInKm, dueStatus, kmToService, serviceDays } from '../lib/engine';
import { useStore } from '../store/AppStore';

const CATEGORIES = ['Battery', 'Charging port', 'Brakes', 'Tyres', 'Motor', 'Lights & electricals', 'Body damage', 'Other'];
const CHECKS = ['Periodic servicing', 'Brake inspection', 'Tyre inspection', 'Battery inspection', 'Motor inspection'];

function samplePhoto(label: string) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='120'><rect width='160' height='120' fill='#1f2933'/><circle cx='118' cy='34' r='14' fill='#fbbf24' opacity='.85'/><path d='M0 96 L46 58 L78 84 L104 66 L160 104 L160 120 L0 120Z' fill='#10b981' opacity='.8'/><text x='10' y='22' font-family='sans-serif' font-size='11' fill='#e2e8f0'>${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function toThumbnail(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, 240 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.7);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const STEPS: IssueReport['status'][] = ['Submitted', 'Under Review', 'Resolved'];

function ReportCard({ issue }: { issue: IssueReport }) {
  const { t, tx, ago } = useI18n();
  const idx = STEPS.indexOf(issue.status);
  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        {issue.photo ? (
          <img src={issue.photo} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400">
            <MessageSquare className="h-6 w-6" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[17px] font-bold">{tx(issue.category)}</p>
            <Pill tone={issue.status === 'Resolved' ? 'green' : issue.status === 'Under Review' ? 'orange' : 'blue'}>{t(`rep.${issue.status}`)}</Pill>
          </div>
          <p className="mt-1 text-[15px] leading-snug text-slate-600">{tx(issue.description)}</p>
          <p className="mt-1 text-[13px] text-slate-400">
            {issue.id} · {ago(issue.createdAt)}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {STEPS.map((s, i) => (
          <div key={s}>
            <div className={`h-1.5 rounded-full ${i <= idx ? 'bg-brand-600' : 'bg-slate-200'}`} />
            <p className={`mt-1 text-[12px] leading-snug ${i <= idx ? 'font-semibold text-slate-700' : 'text-slate-400'}`}>{t(`rep.${s}`)}</p>
          </div>
        ))}
      </div>
      {issue.response && <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-[14px] text-slate-600">{t('rep.reply', { text: tx(issue.response) })}</p>}
    </div>
  );
}

export default function ServiceScreen() {
  const { state, actions } = useStore();
  const { t, tx, km, date, inr } = useI18n();
  const location = useLocation();
  const [open, setOpen] = useState(location.hash === '#report');
  const [history, setHistory] = useState(false);
  const [category, setCategory] = useState('');
  const [desc, setDesc] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const left = kmToService(state);
  const days = serviceDays(state);
  const last = state.maintenance.find((m) => m.type === 'Periodic servicing');
  const progress = Math.min(100, Math.max(0, ((state.serviceIntervalKm - left) / state.serviceIntervalKm) * 100));
  const soon = left <= 1000;

  const close = () => {
    setOpen(false);
    setCategory('');
    setDesc('');
    setPhoto(null);
    setError('');
  };
  const submit = () => {
    if (!category) return setError(t('rep.errCat'));
    if (desc.trim().length < 5) return setError(t('rep.errDesc'));
    setSending(true);
    setTimeout(() => {
      actions.submitIssue({ category, description: desc.trim(), photo });
      setSending(false);
      close();
    }, 500);
  };

  return (
    <>
      <AppHeader title={t('svc.title')} back="/vehicle" />

      <section className={`rounded-3xl p-5 ring-1 ${soon ? 'bg-orange-50 ring-orange-200' : 'bg-white ring-slate-200'}`}>
        <p className="text-[15px] font-semibold text-slate-600">{t('health.next')}</p>
        <p className={`mt-1 text-[28px] font-extrabold leading-tight ${left <= 300 ? 'text-orange-700' : ''}`}>
          {left <= 0 ? t('health.late', { km: km(Math.abs(left)) }) : days <= 0 ? t('health.todayDue') : days === 1 ? t('health.tomorrow') : t('health.inDays', { days })}
        </p>
        {left > 0 && <p className="text-[16px] text-slate-600">{t('health.kmLeft', { km: km(left) })}</p>}
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/10">
          <div className={`h-full rounded-full ${soon ? 'bg-orange-500' : 'bg-brand-600'}`} style={{ width: `${progress}%` }} />
        </div>
        {last && <p className="mt-2 text-[14px] text-slate-500">{t('svc.lastService', { date: date(last.date) })}</p>}
        <button onClick={() => actions.toast({ tone: 'success', title: 'svc.booked', body: 'svc.bookedBody' })} className="btn-primary mt-4 w-full">
          <Wrench className="h-5 w-5" /> {t('svc.book')}
        </button>
      </section>

      <SectionTitle>{t('svc.checks')}</SectionTitle>
      <section className="card divide-y divide-slate-100">
        {CHECKS.map((type) => {
          const due = dueInKm(state, type);
          const st = dueStatus(due);
          return (
            <div key={type} className="flex items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-semibold">{tx(type)}</p>
                <p className="text-[14px] text-slate-500">{due > 0 ? t('svc.dueIn', { km: km(due) }) : t('svc.late', { km: km(Math.abs(due)) })}</p>
              </div>
              <Pill tone={st === 'Good' ? 'green' : st === 'Attention required' ? 'orange' : 'red'}>{st === 'Good' ? t('svc.ok') : st === 'Attention required' ? t('svc.soon') : t('svc.now')}</Pill>
            </div>
          );
        })}
      </section>

      <SectionTitle>{t('rep.title')}</SectionTitle>
      <button onClick={() => setOpen(true)} className="card flex w-full items-center gap-3 p-4 text-left">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600">
          <ClipboardList className="h-6 w-6" />
        </span>
        <span className="flex-1 text-[16px] font-semibold leading-snug">{t('rep.sub')}</span>
      </button>

      <SectionTitle>{t('svc.reports')}</SectionTitle>
      <div className="space-y-3">
        {state.issues.length === 0 ? (
          <EmptyState icon={<ClipboardList className="h-6 w-6" />} title={t('svc.reports')} body={t('svc.noReports')} />
        ) : (
          state.issues.map((i) => <ReportCard key={i.id} issue={i} />)
        )}
      </div>

      <button onClick={() => setHistory((v) => !v)} aria-expanded={history} className="mt-6 flex min-h-[52px] w-full items-center justify-between rounded-2xl bg-white px-4 text-[16px] font-bold shadow-card ring-1 ring-slate-200">
        {t('svc.history')}
        <ChevronDown className={`h-5 w-5 transition ${history ? 'rotate-180' : ''}`} />
      </button>
      {history && (
        <ol className="card mt-2 divide-y divide-slate-100">
          {state.maintenance.map((m) => (
            <li key={m.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[16px] font-semibold">{tx(m.type)}</p>
                <p className="num shrink-0 text-[15px] font-semibold">{m.cost ? inr(m.cost) : t('svc.free')}</p>
              </div>
              <p className="text-[14px] text-slate-500">
                {date(m.date, true)} · {km(m.odometerKm)}
              </p>
              <p className="text-[14px] text-slate-600">{tx(m.notes)}</p>
            </li>
          ))}
        </ol>
      )}

      <Sheet open={open} onClose={close} title={t('rep.title')}>
        <p className="text-[16px] font-semibold">{t('rep.what')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`chip min-h-[44px] text-[15px] ${category === c ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
              {tx(c)}
            </button>
          ))}
        </div>
        <label htmlFor="issue-desc" className="mt-5 block text-[16px] font-semibold">
          {t('rep.describe')}
        </label>
        <textarea
          id="issue-desc"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          rows={3}
          maxLength={400}
          placeholder={t('rep.placeholder')}
          className="mt-1.5 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[16px] outline-none focus:border-brand-600"
        />
        <p className="mt-3 text-[16px] font-semibold">{t('rep.photo')}</p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              setPhoto(await toThumbnail(f));
            } catch {
              setPhoto(samplePhoto(category || 'Photo'));
            }
            e.target.value = '';
          }}
        />
        {photo ? (
          <div className="mt-2 flex items-center gap-3">
            <img src={photo} alt="" className="h-20 w-24 rounded-xl object-cover" />
            <button onClick={() => setPhoto(null)} className="btn-ghost min-h-[44px] text-[15px] text-red-600">
              <Trash2 className="h-4 w-4" /> {t('rep.remove')}
            </button>
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button onClick={() => fileRef.current?.click()} className="btn-ghost text-[15px]">
              <ImagePlus className="h-5 w-5" /> {t('rep.addPhoto')}
            </button>
            <button onClick={() => setPhoto(samplePhoto(category || 'Vehicle'))} className="btn-ghost text-[15px]">
              <Camera className="h-5 w-5" /> {t('rep.sample')}
            </button>
          </div>
        )}
        {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[15px] text-red-700">{error}</p>}
        <button onClick={submit} disabled={sending} className="btn-primary mt-5 w-full">
          {sending ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Send className="h-5 w-5" />}
          {sending ? t('rep.sending') : t('rep.send')}
        </button>
      </Sheet>
    </>
  );
}
