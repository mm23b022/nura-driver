import { ArrowRight, Info, Zap } from 'lucide-react';
import { useState } from 'react';
import { AutoIllustration } from '../components/AutoIllustration';
import { LangSwitch } from '../components/ui';
import { useI18n } from '../i18n';
import { useStore } from '../store/AppStore';

export default function LoginScreen() {
  const { actions } = useStore();
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[440px] flex-col bg-brand-800 text-white">
      <div className="flex-1 px-6 pt-[max(24px,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15">
              <Zap className="h-6 w-6 fill-brand-300 text-brand-300" />
            </div>
            <p className="text-[19px] font-extrabold">NURA Driver</p>
          </div>
          <LangSwitch dark />
        </div>
        <h1 className="mt-10 text-[32px] font-extrabold leading-tight tracking-tight">{t('login.title')}</h1>
        <p className="mt-3 text-[17px] text-white/80">{t('login.sub')}</p>
        <AutoIllustration className="mx-auto mt-6 w-full max-w-[340px]" />
      </div>

      <div className="rounded-t-[32px] bg-white px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-7 text-charcoal">
        <button
          onClick={() => {
            setLoading(true);
            setTimeout(actions.login, 600);
          }}
          disabled={loading}
          className="btn-primary w-full text-[18px]"
        >
          {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : null}
          {loading ? t('login.loading') : t('login.btn')}
          {!loading && <ArrowRight className="h-5 w-5" />}
        </button>
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-[14px] text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0" /> {t('login.note')}
        </p>
      </div>
    </div>
  );
}
