import type { CaptureRecord, Language } from '../types';
import { t } from '../lib/i18n';
import { SourceBadge } from './Hud';
import CaptureMedia from './capture/CaptureMedia';
import CaptureFacts from './capture/CaptureFacts';
import CaptureAskBox from './capture/CaptureAskBox';

interface Props {
  capture: CaptureRecord;
  language: Language;
  onExpand: () => void;
  onAskAbout: (question: string) => void;
  onAskPinned: () => void;
  onUpdateTags?: (capture: CaptureRecord, nextTags: string[]) => Promise<void> | void;
  technical?: boolean;
  expiryReview?: boolean;
}

export default function CaptureInspector({
  capture,
  language,
  onExpand,
  onAskAbout,
  onAskPinned,
  onUpdateTags,
  technical = false,
  expiryReview = false,
}: Props) {
  return (
    <aside
      id="capture-inspector"
      className="no-scrollbar max-h-[calc(100dvh-6rem)] space-y-3 overflow-y-auto rounded-3xl border border-line bg-canvas p-4 shadow-sm xl:sticky xl:top-20"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-accent">
          <span className="h-2 w-2 animate-pulse-dot rounded-full bg-accent" />
          {t(language, 'selected')}
        </span>
        <SourceBadge source={capture.inferenceSource} language={language} plain={!technical} capture />
      </div>
      <div>
        <h2 className="font-serif text-[20px] font-bold leading-snug">
          {expiryReview ? t(language, 'expiryReviewPending') : capture.summary}
        </h2>
        <p className="mt-1 text-[11px] text-ink3">
          {new Date(capture.capturedAt).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')}
        </p>
      </div>
      <CaptureMedia capture={capture} language={language} onExpand={onExpand} masked={expiryReview} />
      <button
        type="button"
        onClick={onExpand}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-line bg-surface2 text-[11.5px] font-bold text-ink2 hover:border-accent"
      >
        {t(language, 'openFullView')}
      </button>
      {!expiryReview && <CaptureFacts capture={capture} language={language} onUpdateTags={onUpdateTags} />}
      <CaptureAskBox language={language} onAsk={onAskAbout} capture={capture} />
      <button
        type="button"
        onClick={onAskPinned}
        className="min-h-11 w-full rounded-full bg-accent text-[12px] font-bold text-white"
      >
        {technical ? `${t(language, 'askAbout')} · #${capture.id.slice(-4)}` : t(language, 'askAbout')}
      </button>
      <p className="flex items-center justify-center gap-1 text-[10.5px] text-ink3">
        {t(language, 'privacyPromise')}
      </p>
    </aside>
  );
}
