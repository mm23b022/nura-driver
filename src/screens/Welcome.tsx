import { ArrowRight, CarFront, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { Avatar, DemoTag, LangSwitch } from '../components/ui';
import { useI18n } from '../i18n';
import { useStore } from '../store/AppStore';

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="text-[15px] text-slate-500">{label}</span>
      <span className="num text-right text-[16px] font-bold">{value}</span>
    </div>
  );
}

export default function WelcomeScreen() {
  const { state, actions } = useStore();
  const { t, tx } = useI18n();
  const { driver, vehicle } = state;
  return (
    <div className="mx-auto min-h-full w-full max-w-[440px] bg-[#f6f8f7] px-4 pb-10 pt-[max(20px,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <DemoTag>{t('wel.demo')}</DemoTag>
        <LangSwitch />
      </div>
      <div className="mt-6 flex items-center gap-4">
        <Avatar name={driver.fullName} size={60} />
        <h1 className="text-[26px] font-extrabold leading-tight">{t('wel.hello', { name: tx(driver.name) })}</h1>
      </div>
      <p className="mt-3 text-[17px] text-slate-600">{t('wel.check')}</p>

      <section className="card mt-5 px-5 py-2">
        <p className="flex items-center gap-2 pt-2 font-bold text-brand-800">
          <UserRound className="h-5 w-5" /> {t('wel.you')}
        </p>
        <div className="divide-y divide-slate-100">
          <Row label={t('wel.name')} value={tx(driver.fullName)} />
          <Row label={t('acc.driverId')} value={driver.driverId} />
          <Row label={t('acc.phone')} value={driver.phone} />
        </div>
      </section>

      <section className="card mt-4 px-5 py-2">
        <p className="flex items-center gap-2 pt-2 font-bold text-brand-800">
          <CarFront className="h-5 w-5" /> {t('wel.vehicle')}
        </p>
        <div className="divide-y divide-slate-100">
          <Row label={t('acc.vehicleId')} value={vehicle.vehicleId} />
          <Row label={t('acc.reg')} value={vehicle.registration} />
          <Row label={t('acc.model')} value={tx(vehicle.model)} />
          <Row label={t('acc.hub')} value={tx(driver.hub)} />
        </div>
      </section>

      <button onClick={actions.finishOnboarding} className="btn-primary mt-6 w-full text-[17px]">
        {t('wel.start')} <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}
