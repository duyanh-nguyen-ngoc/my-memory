import { ArrowUpRight } from 'lucide-react';
import type { Language } from '../../types';
import { t } from '../../lib/i18n';

interface Props {
  language: Language;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

/** The single follow-up question input shared by the detail sheet and inspector. */
export default function FollowUpInput({ language, value, onChange, onSubmit }: Props) {
  return (
    <form
      onSubmit={(event) => { event.preventDefault(); onSubmit(); }}
      className="mt-3 flex items-center gap-2 rounded-full border border-line bg-canvas p-1 pl-3"
    >
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t(language, 'followUpPlaceholder')}
        aria-label={t(language, 'followUpPlaceholder')}
        className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none"
      />
      <button
        type="submit"
        disabled={!value.trim()}
        aria-label={t(language, 'askAbout')}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-white disabled:opacity-40"
      >
        <ArrowUpRight size={16} />
      </button>
    </form>
  );
}
