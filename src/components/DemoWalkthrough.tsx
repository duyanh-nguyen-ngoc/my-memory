import { CheckCircle2, Circle, X } from 'lucide-react';
import type { Language, Tab } from '../types';
import { t } from '../lib/i18n';

export interface DemoLoopProgress {
  captured: boolean;
  asked: boolean;
  reviewed: boolean;
  trashed: boolean;
}

export type DemoStepKey = keyof DemoLoopProgress;
export type DemoStepLabel = 'demoStepCapture' | 'demoStepAsk' | 'demoStepForget' | 'demoStepTrash';

export const DEMO_STEPS: { key: DemoStepKey; labelKey: DemoStepLabel; tab: Tab }[] = [
  { key: 'captured', labelKey: 'demoStepCapture', tab: 'memories' },
  { key: 'asked', labelKey: 'demoStepAsk', tab: 'ask' },
  { key: 'reviewed', labelKey: 'demoStepForget', tab: 'forget' },
  { key: 'trashed', labelKey: 'demoStepTrash', tab: 'trash' },
];

interface Props {
  language: Language;
  progress: DemoLoopProgress;
  onJump: (tab: Tab) => void;
  onDismiss: () => void;
}

export default function DemoWalkthrough({ language, progress, onJump, onDismiss }: Props) {
  const allDone = DEMO_STEPS.every((step) => progress[step.key]);

  return (
    <section
      aria-label={t(language, 'demoGuideTitle')}
      className="mb-4 rounded-2xl border border-line bg-canvas p-3 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-bold text-ink">
          {allDone ? t(language, 'demoGuideDone') : t(language, 'demoGuideTitle')}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t(language, 'demoGuideHide')}
          className="inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-ink3 hover:text-ink"
        >
          <X size={13} /> {t(language, 'demoGuideHide')}
        </button>
      </div>
      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
        {DEMO_STEPS.map((step) => {
          const done = progress[step.key];
          return (
            <button
              key={step.key}
              type="button"
              onClick={() => onJump(step.tab)}
              className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-[11.5px] font-semibold transition-colors ${
                done
                  ? 'border-teal/40 bg-teal-soft text-teal'
                  : 'border-line bg-surface2 text-ink2 hover:border-accent'
              }`}
            >
              {done ? <CheckCircle2 size={14} className="shrink-0" /> : <Circle size={14} className="shrink-0 text-ink3" />}
              <span className="truncate">{t(language, step.labelKey)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
