import { Cpu, Cloud, FlaskConical, ChevronDown, Lock, Play, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { CallMode, CaptureRecord, HudEvent, InferenceSource, Language } from '../types';
import { t } from '../lib/i18n';
import { runLocalSelfCheck, type SelfCheckResult } from '../lib/selfcheck';

interface Props {
  events: HudEvent[];
  language: Language;
  demoMode: boolean;
  captures?: CaptureRecord[];
  keptCount?: number;
  threshold?: number;
}

const SOURCE_STYLE: Record<InferenceSource, string> = {
  ON_DEVICE: 'bg-teal-soft text-teal',
  IN_CLOUD: 'bg-gold-soft text-gold',
  SIMULATED: 'bg-accent-soft text-accent',
};

function SourceIcon({ source }: { source: InferenceSource }) {
  if (source === 'IN_CLOUD') return <Cloud size={13} />;
  if (source === 'SIMULATED') return <FlaskConical size={13} />;
  return <Cpu size={13} />;
}

function callModeLabel(language: Language, mode?: CallMode): string | null {
  if (!mode) return null;
  if (mode === 'ONLY_ON_DEVICE') return t(language, 'callModeOnDevice');
  if (mode === 'ONLY_IN_CLOUD') return t(language, 'callModeCloud');
  return t(language, 'callModeLocal');
}

export function SourceBadge({
  source,
  language,
  plain = false,
  interactive = true,
  capture = false,
}: {
  source: InferenceSource;
  language: Language;
  plain?: boolean;
  interactive?: boolean;
  /** Capture cards describe extraction, not an answer. */
  capture?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // A simulated/never-run capture must never claim it was processed on device.
  // Demo seeds are labelled SIMULATED, so no provenance badge is shown for them.
  if (capture && source === 'SIMULATED') return null;
  const label = capture
    ? source === 'IN_CLOUD'
      ? t(language, 'processedWithCloud')
      : t(language, 'processedHere')
    : plain
      ? source === 'IN_CLOUD'
        ? t(language, 'answeredWithCloud')
        : t(language, 'answeredHere')
      : source === 'IN_CLOUD'
        ? t(language, 'inCloud')
        : source === 'SIMULATED'
          ? t(language, 'simulated')
          : t(language, 'onDevice');
  const hint = source === 'IN_CLOUD'
    ? t(language, 'sourceHintCloud')
    : source === 'SIMULATED'
      ? t(language, 'sourceHintLocal')
      : t(language, 'sourceHintOnDevice');
  if (!interactive) {
    return (
      <span
        title={hint}
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${SOURCE_STYLE[source]}`}
      >
        <SourceIcon source={source} /> {label}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`${label}: ${hint}`}
        className={`inline-flex min-h-11 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${SOURCE_STYLE[source]}`}
      >
        <SourceIcon source={source} /> {label}
      </button>
      {open && (
        <span className="w-full rounded-lg bg-surface2 px-2 py-1 text-xs normal-case tracking-normal text-ink2">
          {hint}
        </span>
      )}
    </span>
  );
}

export default function Hud({
  events,
  language,
  demoMode,
  captures = [],
  keptCount = 0,
  threshold = 0.35,
}: Props) {
  const [open, setOpen] = useState(false);
  const [selfCheck, setSelfCheck] = useState<SelfCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const onDeviceCalls = events.filter((e) => e.source === 'ON_DEVICE').length;
  const cloudCalls = events.filter((e) => e.source === 'IN_CLOUD').length;
  const simulatedCalls = events.filter((e) => e.source === 'SIMULATED').length;

  const triggerSelfCheck = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const result = await runLocalSelfCheck(captures, threshold);
      setSelfCheck(result);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl rounded-2xl border border-line bg-canvas p-3 shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={t(language, 'ariaToggleHud')}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse-dot rounded-full bg-teal" />
          <span className="text-xs font-bold uppercase tracking-wider text-ink2">{t(language, 'hud')}</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2.5 text-xs font-semibold text-ink2">
          <span className={onDeviceCalls ? 'text-teal' : ''}>
            {onDeviceCalls} {t(language, 'hudOnDevice')}
          </span>
          <span className={cloudCalls ? 'text-gold' : ''}>
            {cloudCalls} {t(language, 'hudCloud')}
          </span>
          <span className={simulatedCalls ? 'text-accent' : ''}>
            {simulatedCalls} {t(language, 'hudSimulated')}
          </span>
          <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-xs text-ink2">
        <span className="inline-flex items-center gap-1 font-semibold text-teal">
          <ShieldCheck size={13} /> {t(language, 'guarantee')}
          {keptCount > 0 && ` · ${t(language, 'keptSafe')}: ${keptCount}`}
        </span>
        <span className="text-ink3">{t(language, 'hudEmbedderProvenance')}</span>
      </div>

      {demoMode && (
        <p className="mt-2 rounded-lg bg-accent-soft px-2 py-1.5 text-xs leading-snug text-accent">
          {t(language, 'demoBanner')}
        </p>
      )}
      {open && (
        <div className="mt-3 space-y-2.5 border-t border-line pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface2 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-ink2">{t(language, 'hudSelfCheckTitle')}</p>
              {selfCheck ? (
                <p className="mt-0.5 text-xs font-semibold text-teal">
                  {t(language, 'hudSelfCheckResult', {
                    g: selfCheck.inCorpusGrounded,
                    gt: selfCheck.inCorpusTotal,
                    nf: selfCheck.outCorpusNotFound,
                    nft: selfCheck.outCorpusTotal,
                    ms: selfCheck.elapsedMs,
                  })}
                </p>
              ) : (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-ink3">
                  <Lock size={11} /> {t(language, 'privacyProofLine')}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void triggerSelfCheck()}
              disabled={checking}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line2 bg-canvas px-3 text-xs font-bold text-ink hover:border-accent disabled:opacity-50"
            >
              <Play size={12} /> {checking ? t(language, 'hudSelfCheckRunning') : t(language, 'hudSelfCheckRun')}
            </button>
          </div>

          <div className="no-scrollbar max-h-52 space-y-1.5 overflow-y-auto">
            {events.length === 0 && <p className="text-xs text-ink3">—</p>}
            {events.map((event) => {
              const modeTag = callModeLabel(language, event.callMode);
              return (
                <div key={event.id} className="rounded-lg bg-surface2 px-2 py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <SourceIcon source={event.source} />
                      <span className="truncate text-xs font-semibold text-ink2">{event.label}</span>
                      {modeTag && (
                        <span className="shrink-0 rounded-full border border-line bg-canvas px-1.5 py-0.5 font-mono text-xxs font-bold text-ink3">
                          {modeTag}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs text-ink3">{event.latencyMs} ms</span>
                  </div>
                  {event.detail && (
                    <p className="mt-0.5 truncate pl-5 text-xs text-ink3" title={event.detail}>
                      {event.detail}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
