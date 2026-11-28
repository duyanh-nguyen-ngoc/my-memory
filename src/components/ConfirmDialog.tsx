import { useId, useRef } from 'react';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import type { Language } from '../types';
import { useDialog } from '../lib/useDialog';

export interface ConfirmDialogProps {
  open: boolean;
  language: Language;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}

/** Reusable accessible confirmation modal (Escape, focus trap/restore, backdrop). */
export default function ConfirmDialog({
  open,
  language,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  danger = false,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();
  useDialog(dialogRef, open, onCancel);

  if (!open) return null;

  const Icon = danger ? AlertTriangle : ShieldCheck;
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
        aria-label={title}
        aria-describedby={body ? bodyId : undefined}
        lang={language}
        className="animate-sheet w-full max-w-md rounded-t-3xl border border-line bg-canvas p-5 shadow-2xl outline-none sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${danger ? 'bg-danger-soft text-danger' : 'bg-gold-soft text-gold'}`}>
              <Icon size={20} />
            </span>
            <h2 className="font-serif text-xl font-bold leading-snug text-ink">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={cancelLabel}
            className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-ink3 hover:bg-surface2 hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {body && (
          <p id={bodyId} className="mt-4 rounded-xl bg-surface2 p-3 text-sm leading-relaxed text-ink2">
            {body}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 flex-1 rounded-full border border-line bg-canvas px-4 py-2 text-sm font-bold text-ink2 hover:border-ink2"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-11 flex-1 rounded-full px-4 py-2 text-sm font-bold text-white shadow-sm ${danger ? 'bg-danger hover:bg-danger/90' : 'bg-accent hover:bg-accent/90'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
