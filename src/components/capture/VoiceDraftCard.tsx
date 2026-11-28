import { X } from 'lucide-react';
import type { Language } from '../../types';
import { t } from '../../lib/i18n';

export interface VoiceDraft {
  blob?: Blob;
  mimeType?: string;
  url?: string;
  error?: string;
}

interface Props {
  language: Language;
  draft: VoiceDraft;
  text: string;
  busy?: boolean;
  onTextChange: (text: string) => void;
  onSave: () => Promise<void>;
  onCancel: () => void;
}

export default function VoiceDraftCard({
  language, draft, text, busy = false, onTextChange, onSave, onCancel,
}: Props) {
  return (
    <div className="animate-sheet rounded-2xl border border-line bg-canvas p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold">{t(language, 'newVoiceMemo')}</span>
        <button
          type="button"
          onClick={onCancel}
          aria-label={t(language, 'cancel')}
          className="grid min-h-11 min-w-11 place-items-center rounded-full text-ink3 hover:bg-surface2 hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>
      {draft.error ? (
        <>
          <p className="rounded-xl bg-accent-soft px-3 py-2 text-xs leading-snug text-accent">{draft.error}</p>
          <button
            type="button"
            onClick={onCancel}
            className="mt-2 min-h-11 w-full rounded-full border border-line py-1.5 text-xs font-bold text-ink2"
          >
            {t(language, 'cancel')}
          </button>
        </>
      ) : (
        <>
          <p className="mt-1.5 text-xs text-ink2">{t(language, 'voiceRecordHint')}</p>
          {draft.url && <audio controls src={draft.url} className="mt-2 w-full" />}
          <textarea
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            placeholder={t(language, 'voiceMemoPlaceholder')}
            className="mt-2 min-h-16 w-full rounded-xl border border-line bg-surface2 p-2 text-base outline-none"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => { void onSave(); }}
            className="mt-2 w-full rounded-full bg-accent py-2.5 text-md font-bold text-white disabled:opacity-40"
          >
            {t(language, 'save')}
          </button>
        </>
      )}
    </div>
  );
}
