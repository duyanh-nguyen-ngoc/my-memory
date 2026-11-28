import { Image, Languages, Mic, NotepadText } from 'lucide-react';
import type { Language } from '../types';
import { t } from '../lib/i18n';

export type QuickCapture = 'photo' | 'voice' | 'note';

interface Props {
  language: Language;
  onLanguageChange: (language: Language) => void;
  onQuickCapture: (kind: QuickCapture) => void;
}

export default function DesktopTopBar({ language, onLanguageChange, onQuickCapture }: Props) {
  return (
    <div className="sticky top-0 z-20 hidden items-center gap-3 border-b border-line bg-canvas/90 px-8 py-3 backdrop-blur md:flex">
      <button
        type="button"
        onClick={() => onQuickCapture('photo')}
        aria-label={t(language, 'photo')}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-sm font-bold text-accent"
      >
        <Image size={15} /> + {t(language, 'photo')}
      </button>
      <button
        type="button"
        onClick={() => onQuickCapture('voice')}
        aria-label={t(language, 'record')}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal-soft px-4 text-sm font-bold text-teal"
      >
        <Mic size={15} /> + {t(language, 'record')}
      </button>
      <button
        type="button"
        onClick={() => onQuickCapture('note')}
        aria-label={t(language, 'note')}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-gold-soft px-4 text-sm font-bold text-gold"
      >
        <NotepadText size={15} /> + {t(language, 'note')}
      </button>
      <button
        type="button"
        onClick={() => onLanguageChange(language === 'en' ? 'vi' : 'en')}
        aria-label={t(language, 'ariaToggleLanguage')}
        className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line2 bg-canvas px-3 text-xs font-bold uppercase text-ink2"
      >
        <Languages size={14} /> {language}
      </button>
    </div>
  );
}
