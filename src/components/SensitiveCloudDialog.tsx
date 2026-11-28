import { useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Language } from '../types';
import { t } from '../lib/i18n';
import { useDialog } from '../lib/useDialog';

interface Props {
  open: boolean;
  language: Language;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Accessible replacement for window.confirm in the sensitive-cloud answer path. */
export default function SensitiveCloudDialog({ open, language, onConfirm, onCancel }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, open, onCancel);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-end justify-center bg-ink/50 sm:items-center sm:p-4"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t(language, 'sensitiveCloudTitle')}
        aria-describedby="sensitive-cloud-message"
        className="animate-sheet w-full max-w-md rounded-t-3xl border border-line bg-canvas p-5 shadow-2xl outline-none sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gold-soft text-gold">
            <AlertTriangle size={20} />
          </span>
          <h2 className="font-serif text-xl font-bold leading-snug text-ink">
            {t(language, 'sensitiveCloudTitle')}
          </h2>
        </div>
        <p id="sensitive-cloud-message" className="mt-4 text-sm leading-relaxed text-ink2">
          {t(language, 'sensitiveCloudPrompt')}
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 flex-1 rounded-full border border-line bg-canvas px-4 py-2 text-sm font-bold text-ink2 hover:border-ink2"
          >
            {t(language, 'cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-11 flex-1 rounded-full bg-accent px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-accent/90"
          >
            {t(language, 'sensitiveCloudAllow')}
          </button>
        </div>
      </div>
    </div>
  );
}
