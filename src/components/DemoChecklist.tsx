import { CheckCircle2, Circle, X } from 'lucide-react';
import type { Language, Tab } from '../types';
import { t } from '../lib/i18n';
import { DEMO_STEPS, type DemoLoopProgress } from './DemoWalkthrough';

interface Props {
  language: Language;
  progress: DemoLoopProgress;
  onJump: (tab: Tab) => void;
  onDismiss: () => void;
}

/** Compact vertical version of the 4-loop guide, rendered in the desktop SideNav. */
export default function DemoChecklist({ language, progress, onJump, onDismiss }: Props) {
  const allDone = DEMO_STEPS.every((step) => progress[step.key]);

  return (
    <section aria-label={t(language, 'demoGuideTitle')} className="space-y-0.5">
      <div className="flex items-center justify-between gap-1 px-3 pb-0.5">
        <h2 className="truncate text-[11px] font-bold text-ink3">
          {allDone ? t(language, 'demoGuideDone') : t(language, 'demoGuideTitle')}
        </h2>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t(language, 'demoGuideHide')}
          className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-ink3 hover:bg-surface2 hover:text-ink"
        >
          <X size={13} />
        </button>
      </div>
      <ul className="space-y-0.5">
        {DEMO_STEPS.map((step) => {
          const done = progress[step.key];
          return (
            <li key={step.key}>
              <button
                type="button"
                onClick={() => onJump(step.tab)}
                aria-label={t(language, step.labelKey)}
                className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-[11.5px] font-semibold transition-colors ${
                  done ? 'bg-teal-soft text-teal' : 'text-ink2 hover:bg-surface2'
                }`}
              >
                {done ? (
                  <CheckCircle2 size={13} className="shrink-0" />
                ) : (
                  <Circle size={13} className="shrink-0 text-ink3" />
                )}
                <span className="truncate">{t(language, step.labelKey)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
