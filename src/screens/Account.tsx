import { BadgeCheck, Bell, CarFront, ChevronDown, ChevronRight, Clock3, FileText, FlaskConical, Headphones, Languages, LogOut, Phone, RotateCcw, Settings2, Star } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AppHeader, Avatar, ConfirmDialog, DemoTag, Pill, SectionTitle, Toggle } from '../components/ui';
import type { NotificationCategory } from '../data/types';
import { useI18n } from '../i18n';
import { useStore, type Scenario } from '../store/AppStore';

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
      <span className="text-[15px] text-slate-500">{label}</span>
      <span className="num min-w-0 text-right text-[16px] font-semibold">{value}</span>
    </div>
  );
}

function Fold({ title, icon, children, defaultOpen = false }: { title: string; icon: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card overflow-hidden">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex min-h-[60px] w-full items-center gap-3 px-4 text-left">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">{icon}</span>
        <span className="flex-1 text-[17px] font-bold leading-snug">{title}</span>
        <ChevronDown className={`h-5 w-5 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-slate-100">{children}</div>}
    </div>
  );
}

const CATS: NotificationCategory[] = ['battery', 'charging', 'maintenance', 'trips', 'general'];

export default function AccountScreen() {
  const { state, actions } = useStore();
  const { t, tx, lang, setLang, date } = useI18n();
  const { driver, vehicle, settings } = state;
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [faq, setFaq] = useState<number | null>(null);
  const verified = driver.documents.filter((d) => d.status === 'Verified').length;

  const setLevel = (key: 'recommendBelow' | 'criticalBelow', v: number) => {
    let recommendBelow = key === 'recommendBelow' ? v : settings.recommendBelow;
    let criticalBelow = key === 'criticalBelow' ? v : settings.criticalBelow;
    if (criticalBelow > recommendBelow - 5) {
      if (key === 'criticalBelow') recommendBelow = criticalBelow + 5;
      else criticalBelow = Math.max(5, recommendBelow - 5);
    }
    actions.updateSettings({ recommendBelow, criticalBelow, healthyAbove: Math.max(recommendBelow + 10, 40) });
  };

  const scenarios: { k: Scenario | 'trip'; l: string }[] = [
    { k: 'ok', l: t('sc.ok') },
    { k: 'low', l: t('sc.low') },
    { k: 'critical', l: t('sc.critical') },
    { k: 'service', l: t('sc.service') },
    { k: 'trip', l: t('sc.trip') },
  ];

  return (
    <>
      <AppHeader title={t('acc.title')} />

      {/* Profile */}
      <section className="card p-5">
        <div className="flex items-center gap-4">
          <Avatar name={driver.fullName} size={64} />
          <div className="min-w-0">
            <p className="text-[22px] font-extrabold leading-tight">{tx(driver.fullName)}</p>
            <p className="num text-[15px] text-slate-500">
              {t('acc.driverId')}: {driver.driverId}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Pill tone="green">
                <Star className="h-3.5 w-3.5 fill-current" /> {t('acc.rating', { r: driver.rating })}
              </Pill>
              <DemoTag>{t('acc.demoAccount')}</DemoTag>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 space-y-3">
        <Fold title={t('acc.profile')} icon={<BadgeCheck className="h-5 w-5" />}>
          <div className="divide-y divide-slate-100">
            <Row label={t('acc.phone')} value={driver.phone} />
            <Row label={t('acc.hub')} value={tx(driver.hub)} />
            <Row label={t('acc.joined')} value={date(driver.joinedOn, true)} />
            <Row
              label={t('acc.emergency')}
              value={
                <>
                  {tx(driver.emergencyContact.name)}
                  <span className="block text-[14px] font-normal text-slate-500">{driver.emergencyContact.phone}</span>
                </>
              }
            />
          </div>
        </Fold>

        <Fold title={`${t('acc.documents')} · ${t('acc.docsCount', { n: verified, total: driver.documents.length })}`} icon={<FileText className="h-5 w-5" />}>
          <ul className="divide-y divide-slate-100">
            {driver.documents.map((d) => (
              <li key={d.name} className="flex items-center gap-3 px-4 py-3">
                <span className={d.status === 'Verified' ? 'text-brand-700' : d.status === 'Pending' ? 'text-sky-600' : 'text-orange-600'}>
                  {d.status === 'Verified' ? <BadgeCheck className="h-5 w-5" /> : <Clock3 className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-semibold leading-snug">{tx(d.name)}</p>
                  {d.validTill && <p className="text-[13px] text-slate-500">{t('acc.validTill', { date: date(d.validTill, true) })}</p>}
                </div>
                <Pill tone={d.status === 'Verified' ? 'green' : d.status === 'Pending' ? 'blue' : 'orange'}>{t(`doc.${d.status}`)}</Pill>
              </li>
            ))}
          </ul>
        </Fold>

        <Link to="/vehicle" className="card flex min-h-[60px] items-center gap-3 px-4 py-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">
            <CarFront className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-bold leading-snug">{t('acc.vehicle')}</span>
            <span className="num block text-[14px] text-slate-500">
              {tx(vehicle.model)} · {vehicle.registration}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-slate-400" />
        </Link>
      </div>

      {/* Language */}
      <SectionTitle>
        <span className="flex items-center gap-2">
          <Languages className="h-5 w-5" /> {t('acc.language')}
        </span>
      </SectionTitle>
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('acc.language')}>
        {(['en', 'ta'] as const).map((l) => (
          <button
            key={l}
            role="radio"
            aria-checked={lang === l}
            lang={l}
            onClick={() => setLang(l)}
            className={`min-h-[64px] rounded-2xl text-[19px] font-extrabold ring-2 transition ${lang === l ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-charcoal ring-slate-200'}`}
          >
            {l === 'en' ? 'English' : 'தமிழ்'}
          </button>
        ))}
      </div>

      {/* Help */}
      <SectionTitle>
        <span className="flex items-center gap-2">
          <Headphones className="h-5 w-5" /> {t('acc.help')}
        </span>
      </SectionTitle>
      <section className="card p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <Phone className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-bold">{t('acc.helpline')}</p>
            <p className="num text-[18px] font-extrabold">1800 XXX 0042</p>
            <p className="text-[13px] text-slate-500">{t('acc.helplineNote')}</p>
          </div>
        </div>
        <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
          {[1, 2, 3, 4].map((i) => (
            <li key={i}>
              <button onClick={() => setFaq(faq === i ? null : i)} aria-expanded={faq === i} className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2 text-left text-[16px] font-semibold leading-snug">
                {t(`faq.${i}q` as 'faq.1q')}
                <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${faq === i ? 'rotate-180' : ''}`} />
              </button>
              {faq === i && <p className="pb-3 text-[15px] leading-snug text-slate-600">{t(`faq.${i}a` as 'faq.1a')}</p>}
            </li>
          ))}
        </ul>
        <Link to="/vehicle/service#report" className="btn-secondary mt-2 w-full">
          {t('acc.report')}
        </Link>
      </section>

      {/* Notifications */}
      <SectionTitle>
        <span className="flex items-center gap-2">
          <Bell className="h-5 w-5" /> {t('acc.notifications')}
        </span>
      </SectionTitle>
      <section className="card divide-y divide-slate-100">
        {CATS.map((k) => (
          <div key={k} className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-2">
            <span className="text-[16px] font-medium leading-snug">{t(`cat.${k}`)}</span>
            <Toggle checked={settings.notify[k]} onChange={(v) => actions.updateSettings({ notify: { ...settings.notify, [k]: v } })} label={t(`cat.${k}`)} />
          </div>
        ))}
      </section>

      {/* Settings */}
      <SectionTitle>
        <span className="flex items-center gap-2">
          <Settings2 className="h-5 w-5" /> {t('acc.settings')}
        </span>
      </SectionTitle>
      <div className="space-y-3">
        <Fold title={t('acc.levels')} icon={<Bell className="h-5 w-5" />}>
          <div className="space-y-4 p-4">
            {(
              [
                { k: 'recommendBelow', l: t('lvl.low'), min: 15, max: 60, c: '#f59e0b' },
                { k: 'criticalBelow', l: t('lvl.critical'), min: 5, max: 40, c: '#dc2626' },
              ] as const
            ).map((x) => (
              <div key={x.k}>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={x.k} className="text-[16px] font-semibold leading-snug">
                    {x.l}
                  </label>
                  <span className="num rounded-lg px-2 py-0.5 text-[15px] font-bold text-white" style={{ background: x.c }}>
                    {settings[x.k]}%
                  </span>
                </div>
                <input id={x.k} type="range" min={x.min} max={x.max} value={settings[x.k]} onChange={(e) => setLevel(x.k, Number(e.target.value))} className="mt-2 w-full" style={{ accentColor: x.c }} />
              </div>
            ))}
            <button onClick={() => actions.updateSettings({ recommendBelow: 30, criticalBelow: 20, healthyAbove: 40 })} className="min-h-[44px] text-[15px] font-semibold text-brand-800">
              {t('lvl.reset')}
            </button>
          </div>
        </Fold>

        <Fold title={t('acc.demo')} icon={<FlaskConical className="h-5 w-5" />}>
          <div className="p-4">
            <p className="text-[15px] text-slate-600">{t('acc.demoNote')}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {scenarios.map((s) => (
                <button key={s.k} onClick={() => (s.k === 'trip' ? actions.simulateTrip() : actions.setScenario(s.k))} className="btn-ghost min-h-[52px] text-[15px]">
                  {s.l}
                </button>
              ))}
            </div>
          </div>
        </Fold>

        <section className="card divide-y divide-slate-100">
          <button onClick={() => setConfirmReset(true)} className="flex min-h-[60px] w-full items-center gap-3 px-4 text-left text-[17px] font-bold">
            <RotateCcw className="h-5 w-5 text-slate-600" /> {t('acc.reset')}
          </button>
          <button onClick={() => setConfirmLogout(true)} className="flex min-h-[60px] w-full items-center gap-3 px-4 text-left text-[17px] font-bold text-red-600">
            <LogOut className="h-5 w-5" /> {t('acc.logout')}
          </button>
        </section>
      </div>
      <p className="mt-4 text-center text-[13px] text-slate-400">{t('acc.footer')}</p>

      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} title={t('acc.reset')} body={t('acc.resetBody')} confirmLabel={t('common.yes')} onConfirm={actions.resetDemo} />
      <ConfirmDialog open={confirmLogout} onClose={() => setConfirmLogout(false)} title={t('acc.logout')} body={t('acc.logoutBody')} confirmLabel={t('acc.logout')} tone="danger" onConfirm={actions.logout} />
    </>
  );
}
