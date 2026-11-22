import { Check, Lock, Plus, ShieldCheck } from 'lucide-react';
import type { CaptureRecord, Language } from '../../types';
import { normalize } from '../../lib/embeddings';
import { t } from '../../lib/i18n';
import { captureExpiry } from '../../lib/expiry';
import { prepareEntityTag, type EntityTagProposal } from '../../lib/tags';

interface Props {
  capture: CaptureRecord;
  language: Language;
  onUpdateTags?: (capture: CaptureRecord, nextTags: string[]) => Promise<void> | void;
  showProtected?: boolean;
}

/** Extracted facts with optional one-tap entity-to-tag approval. */
export default function CaptureFacts({ capture, language, onUpdateTags, showProtected = true }: Props) {
  const userTags = capture.tags || [];
  const entityChipsMap = new Map<string, EntityTagProposal>();
  for (const entity of capture.entities) {
    const proposal = prepareEntityTag(entity, userTags, capture);
    if (!proposal) continue;
    const key = normalize(proposal.label);
    const existing = entityChipsMap.get(key);
    if (!existing || (existing.state !== 'tagged' && proposal.state === 'tagged')) {
      entityChipsMap.set(key, proposal);
    }
  }
  const entityChips = Array.from(entityChipsMap.values());

  return (
    <div className="rounded-2xl border border-line bg-surface2 p-4">
      <h2 className="text-[13px] font-bold">{t(language, 'whatWeFound')}</h2>
      <p className="mt-2 font-serif text-[14px] font-semibold leading-snug">“{capture.summary}”</p>
      {capture.derivedText && (
        <p className="mt-2 border-t border-line pt-2 font-mono text-[11px] leading-relaxed text-ink2">
          {capture.derivedText}
        </p>
      )}
      {entityChips.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-ink2">{t(language, 'tapWordToTag')}</span>
            <span className="rounded-full border border-line bg-canvas px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink3">
              {t(language, 'autoBadge')}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {entityChips.map(({ label, state }) => {
              const canAdd = state === 'add' && Boolean(onUpdateTags);
              const hint =
                state === 'tagged'
                  ? t(language, 'entityTagged')
                  : state === 'sensitive'
                    ? t(language, 'entitySensitive')
                    : state === 'unusable'
                      ? t(language, 'entityUnusable')
                      : t(language, 'entityTapToTag');
              const tone =
                state === 'add'
                  ? 'border-dashed border-accent bg-accent-soft text-accent hover:bg-accent hover:text-white'
                  : state === 'tagged'
                    ? 'border-teal bg-teal-soft text-teal'
                    : 'cursor-not-allowed border-line bg-surface2 text-ink3 opacity-75';

              if (!onUpdateTags) {
                return (
                  <span
                    key={label}
                    title={hint}
                    className={`inline-flex max-w-full items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${tone}`}
                  >
                    {state === 'add' ? <Plus size={11} /> : state === 'tagged' ? <Check size={11} /> : <Lock size={11} />}
                    <span className="truncate">#{label}</span>
                  </span>
                );
              }

              return (
                <button
                  key={label}
                  type="button"
                  disabled={!canAdd}
                  onClick={() => {
                    if (canAdd) void onUpdateTags(capture, [...userTags, label]);
                  }}
                  title={hint}
                  aria-label={state === 'tagged' ? t(language, 'ariaEntityTagged', { tag: label }) : t(language, 'ariaAddEntityTag', { tag: label })}
                  className={`inline-flex min-h-11 max-w-full items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${tone}`}
                >
                  {state === 'add' ? <Plus size={11} /> : state === 'tagged' ? <Check size={11} /> : <Lock size={11} />}
                  <span className="truncate">#{label}</span>
                </button>
              );
            })}
          </div>
          {entityChips.some((chip) => chip.state === 'sensitive') && (
            <p className="mt-2 flex items-center gap-1 text-[11px] text-ink3">
              <Lock size={11} /> {t(language, 'lockedReason')}
            </p>
          )}
        </div>
      )}
      {captureExpiry(capture) && (
        <p className="mt-3 text-[11px] font-bold text-gold">
          {language === 'vi' ? 'Hạn dùng' : 'Expiry'}: {captureExpiry(capture)}
        </p>
      )}
      {showProtected && capture.protectedReason && (
        <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-teal">
          <ShieldCheck size={12} /> {t(language, 'alwaysProtected')} · {capture.protectedReason}
        </p>
      )}
    </div>
  );
}
