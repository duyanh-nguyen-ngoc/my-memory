import { useRef } from 'react';
import { Cloud, Lock, ShieldCheck, X } from 'lucide-react';
import type { Language } from '../types';
import { t } from '../lib/i18n';
import { useDialog } from '../lib/useDialog';

interface Props {
  open: boolean;
  language: Language;
  onAccept: () => void;
  onDecline: () => void;
}

export default function CloudExtractDialog({ open, language, onAccept, onDecline }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, open, onDecline);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4"
      onClick={onDecline}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t(language, 'cloudExtractAgreeTitle')}
        className="animate-sheet w-full max-w-md rounded-t-3xl border border-line bg-canvas p-5 shadow-2xl outline-none sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gold-soft text-gold">
              <Cloud size={20} />
            </span>
            <h2 className="font-serif text-[18px] font-bold leading-snug text-ink">
              {t(language, 'cloudExtractAgreeTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onDecline}
            aria-label={t(language, 'cancel')}
            className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-ink3 hover:bg-surface2 hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-[12px] leading-relaxed text-ink2">
          <p className="rounded-xl bg-surface2 p-3">{t(language, 'cloudExtractAgreePoint1')}</p>
          <p className="rounded-xl bg-surface2 p-3">{t(language, 'cloudExtractAgreePoint2')}</p>
          <p className="flex items-start gap-2 rounded-xl border border-teal/30 bg-teal-soft/50 p-3 font-semibold text-teal">
            <Lock size={14} className="mt-0.5 shrink-0" />
            <span>{t(language, 'cloudExtractAgreePoint3')}</span>
          </p>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onDecline}
            className="min-h-11 flex-1 rounded-full border border-line bg-canvas px-4 py-2 text-[12px] font-bold text-ink2 hover:border-ink2"
          >
            {t(language, 'cloudExtractDecline')}
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[12px] font-bold text-white shadow-sm hover:bg-accent/90"
          >
            <ShieldCheck size={15} /> {t(language, 'cloudExtractAccept')}
          </button>
        </div>
      </div>
    </div>
  );
}
