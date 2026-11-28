import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CaptureRecord, Language } from '../../types';
import { askSuggestions } from '../../lib/captureView';
import { t } from '../../lib/i18n';
import FollowUpInput from './FollowUpInput';

interface Props {
  language: Language;
  onAsk: (question: string) => void;
  capture?: CaptureRecord;
}

export default function CaptureAskBox({ language, onAsk, capture }: Props) {
  const [question, setQuestion] = useState('');
  const submit = (value: string) => {
    if (!value.trim()) return;
    onAsk(value.trim());
    setQuestion('');
  };

  return (
    <div className="rounded-2xl border border-accent/20 bg-accent-soft/40 p-4">
      <h3 className="flex items-center gap-1.5 text-md font-bold">
        <ArrowUpRight size={15} className="text-accent" /> {t(language, 'askAbout')}
      </h3>
      <div className="mt-3 space-y-2">
        {askSuggestions(language, capture).map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => submit(suggestion)}
            className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-canvas px-3 py-2 text-left text-sm font-semibold transition-colors hover:border-accent"
          >
            {suggestion} <ArrowUpRight size={14} className="shrink-0 text-accent" />
          </button>
        ))}
      </div>
      <FollowUpInput
        language={language}
        value={question}
        onChange={setQuestion}
        onSubmit={() => submit(question)}
      />
    </div>
  );
}
