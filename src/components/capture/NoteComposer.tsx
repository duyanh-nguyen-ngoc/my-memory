import { useState } from 'react';
import { X } from 'lucide-react';
import type { ExtractionRequest, Language } from '../../types';
import { t } from '../../lib/i18n';

interface Props {
  language: Language;
  busy?: boolean;
  onCapture: (request: ExtractionRequest) => Promise<void>;
  onClose: () => void;
}

export default function NoteComposer({ language, busy = false, onCapture, onClose }: Props) {
  const [text, setText] = useState('');

  return (
    <div className="animate-sheet rounded-2xl border border-line bg-canvas p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold">{t(language, 'newNote')}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(language, 'cancel')}
          className="grid min-h-11 min-w-11 place-items-center rounded-full text-ink3 hover:bg-surface2 hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t(language, 'notePlaceholder')}
        className="mt-2 min-h-20 w-full rounded-xl border border-line bg-surface2 p-2 text-base outline-none"
      />
      <button
        type="button"
        disabled={busy || !text.trim()}
        onClick={async () => {
          try {
            await onCapture({ type: 'note', text: text.trim() });
            setText('');
            onClose();
          } catch (error) {
            console.warn('[memories] note capture failed', error);
          }
        }}
        className="mt-2 w-full rounded-full bg-accent py-2.5 text-md font-bold text-white disabled:opacity-40"
      >
        {t(language, 'save')}
      </button>
    </div>
  );
}
