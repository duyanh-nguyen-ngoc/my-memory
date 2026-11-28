import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  CheckCircle2,
  Download,
  Fingerprint,
  Image,
  Lock,
  NotepadText,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import type { Language } from '../types';
import type { NanoAvailability } from '../lib/ai';
import { t, type TranslationKey } from '../lib/i18n';
import { useDialog } from '../lib/useDialog';

const TONE: Record<string, string> = {
  accent: 'bg-accent-soft text-accent',
  teal: 'bg-teal-soft text-teal',
  gold: 'bg-gold-soft text-gold',
};

interface Props {
  language: Language;
  nanoStatus: NanoAvailability;
  onLanguageChange: (language: Language) => void;
  onComplete: () => void;
  onPrepareDevice: () => Promise<void>;
}

export default function Onboarding({ language, nanoStatus, onLanguageChange, onComplete, onPrepareDevice }: Props) {
  const [step, setStep] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, true, onComplete);

  const statusTone = preparing || nanoStatus === 'readily'
    ? 'teal'
    : nanoStatus === 'after-download' || nanoStatus === 'downloading'
      ? 'gold'
      : 'accent';

  const statusText = preparing
    ? t(language, 'ob1Preparing')
    : nanoStatus === 'readily'
      ? t(language, 'ob1Ready')
      : nanoStatus === 'downloading'
        ? t(language, 'nanoDownloading')
        : nanoStatus === 'after-download'
          ? t(language, 'ob1AfterDownload')
          : t(language, 'ob1Unavailable');

  const statusHint =
    !preparing && nanoStatus !== 'readily' && nanoStatus !== 'downloading'
      ? nanoStatus === 'after-download'
        ? t(language, 'nanoAfterDownloadNext')
        : nanoStatus === 'unsupported'
          ? t(language, 'nanoUnsupportedNext')
          : t(language, 'nanoNoNext')
      : null;

  const next = async () => {
    if (step === 0) {
      setPreparing(true);
      try {
        await onPrepareDevice();
      } catch (error) {
        // A failed model probe must not wedge the Continue button: the app
        // degrades to the labelled local fallback instead.
        console.warn('[onboarding] device preparation failed', error);
      } finally {
        setPreparing(false);
      }
    }
    if (step < 2) setStep(step + 1);
    else onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-bg md:grid md:place-items-center">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t(language, 'appName')}
        className="no-scrollbar mx-auto flex min-h-dvh w-full max-w-lg flex-col overflow-y-auto bg-bg px-5 pb-8 pt-5 outline-none md:my-8 md:min-h-0 md:max-w-xl md:rounded-3xl md:border md:border-line md:bg-canvas md:px-8 md:py-8 md:shadow-sm"
      >
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-white">
              <Fingerprint size={18} />
            </span>
            <span className="text-lg font-black tracking-tight">{t(language, 'appName')}</span>
          </div>
          <div className="inline-flex rounded-full border border-line2 bg-canvas p-0.5">
            {(['en', 'vi'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onLanguageChange(lang)}
                aria-label={`${t(language, 'ariaToggleLanguage')}: ${lang.toUpperCase()}`}
                aria-pressed={language === lang}
                className={`min-h-11 min-w-11 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                  language === lang ? 'bg-ink text-bg' : 'text-ink2'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </header>

        <div className="mt-6 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-ink3">
            {t(language, 'onboardingStep', { n: step + 1 })}
          </span>
          <button
            type="button"
            onClick={onComplete}
            aria-label={t(language, 'skip')}
            className="min-h-11 px-2 text-xs font-semibold text-ink3 hover:text-ink"
          >
            {t(language, 'skip')}
          </button>
        </div>
        <div className="mt-2 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-line'}`} />
          ))}
        </div>

        <div className="mt-8 flex-1">
          {step === 0 && (
            <div className="animate-sheet space-y-6">
              <div className="text-center">
                <div className="mx-auto grid h-24 w-24 place-items-center rounded-3xl border border-line bg-canvas shadow-sm">
                  <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-teal-soft">
                    <Lock size={30} className="text-teal" />
                  </div>
                </div>
                <h1 className="mt-5 font-serif text-3xl font-bold leading-tight tracking-tight">
                  {t(language, 'ob1Title')}
                </h1>
                <p className="mt-2 text-md leading-relaxed text-ink2">{t(language, 'ob1Body')}</p>
              </div>
              <div className="space-y-2.5">
                {(
                  [
                    ['ob1Card1', WifiOff, 'accent'],
                    ['ob1Card2', ShieldCheck, 'teal'],
                    ['ob1Card3', Fingerprint, 'gold'],
                  ] as const
                ).map(([key, Icon, tone]) => (
                  <div key={key} className="flex items-center gap-3 rounded-2xl border border-line bg-canvas p-3.5 shadow-sm">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONE[tone]}`}>
                      <Icon size={19} />
                    </span>
                    <span className="text-md font-semibold">{t(language, key as TranslationKey)}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-surface2 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      {(preparing || nanoStatus === 'readily' || nanoStatus === 'downloading') && (
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-70" />
                      )}
                      <span
                        className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                          statusTone === 'teal' ? 'bg-teal' : statusTone === 'gold' ? 'bg-gold' : 'bg-accent'
                        }`}
                      />
                    </span>
                    <span className="text-sm font-semibold text-ink2">{statusText}</span>
                  </div>
                  {statusTone === 'teal' ? (
                    <CheckCircle2 size={18} className="shrink-0 text-teal" />
                  ) : statusTone === 'gold' ? (
                    <Download size={18} className="shrink-0 text-gold" />
                  ) : (
                    <AlertTriangle size={18} className="shrink-0 text-accent" />
                  )}
                </div>
                {statusHint && <p className="mt-2 pl-5 text-xs leading-snug text-ink3">{statusHint}</p>}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="animate-sheet space-y-5">
              <div>
                <span className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                  {t(language, 'ob2Badge')}
                </span>
                <h1 className="mt-4 font-serif text-3xl font-bold leading-tight tracking-tight">
                  {t(language, 'ob2Title')}
                </h1>
                <p className="mt-2 text-md leading-relaxed text-ink2">{t(language, 'ob2Body')}</p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    [Image, 'accent', t(language, 'ob2Photos')],
                    [AudioLines, 'teal', t(language, 'ob2Voice')],
                    [NotepadText, 'gold', t(language, 'ob2Notes')],
                  ] as const
                ).map(([Icon, tone, label]) => (
                  <div key={label} className={`flex flex-col items-center gap-1.5 rounded-xl ${TONE[tone]} p-3`}>
                    <Icon size={22} />
                    <span className="text-xs font-bold">{label}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-line bg-canvas p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink2">{t(language, 'ob2ConnectedTitle')}</span>
                  <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-bold text-gold">
                    {t(language, 'ob2ConnectedBadge')}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs font-semibold text-ink2">
                  <span className="rounded-lg bg-accent-soft px-2 py-1 text-accent">{t(language, 'ob2ChipReceipts')}</span>
                  <span>+</span>
                  <span className="rounded-lg bg-teal-soft px-2 py-1 text-teal">{t(language, 'ob2ChipMedicine')}</span>
                  <span>+</span>
                  <span className="rounded-lg bg-gold-soft px-2 py-1 text-gold">{t(language, 'ob2ChipWifi')}</span>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-surface2 px-3 py-2">
                  <span className="text-sm font-semibold">{t(language, 'ob2SpeedLabel')}</span>
                  <span className="rounded-full bg-teal px-2 py-0.5 text-xs font-bold text-white">&lt; 1s</span>
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-surface2 p-3.5 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-ink3">{t(language, 'obPersonaTitle')}</p>
                <p className="text-xs leading-snug text-ink2">{t(language, 'obPersonaCaregiver')}</p>
                <p className="text-xs leading-snug text-ink2">{t(language, 'obPersonaCommuter')}</p>
                <p className="text-xs leading-snug text-ink2">{t(language, 'obPersonaPrivacy')}</p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-sheet space-y-4">
              <div>
                <span className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                  {t(language, 'ob3Badge')}
                </span>
                <h1 className="mt-4 font-serif text-3xl font-bold leading-tight tracking-tight">
                  {t(language, 'ob3Title')}
                </h1>
                <p className="mt-2 text-md leading-relaxed text-ink2">{t(language, 'ob3Body')}</p>
              </div>
              {(
                [
                  ['rule1', '01', 'accent', 'obRule1Desc'],
                  ['rule2', '02', 'teal', 'obRule2Desc'],
                  ['rule3', '03', 'gold', 'obRule3Desc'],
                ] as const
              ).map(([key, number, tone, descKey]) => (
                <div key={key} className="flex gap-3 rounded-2xl border border-line bg-canvas p-3.5 shadow-sm">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-black ${TONE[tone]}`}>
                    {number}
                  </span>
                  <div>
                    <p className="text-md font-bold">{t(language, key as TranslationKey)}</p>
                    <p className="mt-0.5 text-xs leading-snug text-ink2">
                      {t(language, descKey as TranslationKey)}
                    </p>
                  </div>
                </div>
              ))}
              <div className="flex items-start gap-2 rounded-2xl border border-teal/30 bg-teal-soft/50 p-3 text-xs leading-snug text-teal">
                <Lock size={14} className="mt-0.5 shrink-0" />
                <span className="font-semibold">{t(language, 'privacyProofLine')}</span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 space-y-2">
          <button
            type="button"
            onClick={next}
            disabled={preparing}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-lg font-bold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {step === 2 ? t(language, 'enterApp') : t(language, 'continue')}
            <ArrowRight size={18} />
          </button>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              aria-label={t(language, 'back')}
              className="mx-auto flex min-h-11 items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold text-ink2 hover:text-ink"
            >
              <ArrowLeft size={14} /> {t(language, 'back')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
