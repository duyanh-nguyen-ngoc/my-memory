import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Image,
  Mic,
  NotepadText,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { AnswerResult, CaptureRecord, Language } from '../types';
import type { NanoAvailability } from '../lib/ai';
import { localeForLanguage, t } from '../lib/i18n';
import { thumbnailFor } from '../lib/thumbnails';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import { SourceBadge } from './Hud';
import TagFilterBar from './TagFilterBar';
import AnswerProof from './AnswerProof';
import { sourceCountLabel } from '../lib/captureView';
import { suggestQuestions } from '../lib/askSuggestions';
import { toggleTagSelection, type TagOption } from '../lib/tagOptions';
import { pluralTypeLabel } from '../lib/uiFormat';
import type { QuickCapture } from './DesktopTopBar';

interface Props {
  language: Language;
  nanoStatus: NanoAvailability;
  onAsk: (question: string, captureId?: string, tags?: string[]) => Promise<AnswerResult>;
  onOpenDetail: (capture: CaptureRecord) => void;
  onQuickCapture?: (kind: QuickCapture) => void;
  tags?: TagOption[];
  activeTags?: string[];
  onActiveTagsChange?: (tags: string[]) => void;
  onTagNavigate?: (tag: string) => void;
  onOpenInTimeline?: (captureId: string) => void;
  recentQuestions?: string[];
  onClearRecent?: () => void;
  technical?: boolean;
  captures?: CaptureRecord[];
  seedQuestion?: string;
  seedCaptureId?: string;
  onSeedConsumed?: () => void;
}

export default function Ask({
  language,
  nanoStatus,
  onAsk,
  onOpenDetail,
  onQuickCapture,
  tags = [],
  activeTags = [],
  onActiveTagsChange,
  onTagNavigate,
  onOpenInTimeline,
  recentQuestions = [],
  onClearRecent,
  technical = false,
  captures = [],
  seedQuestion,
  seedCaptureId,
  onSeedConsumed,
}: Props) {
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState<AnswerResult | null>(null);
  const [asked, setAsked] = useState('');
  const [error, setError] = useState<string | null>(null);
  const online = useOnlineStatus();
  const [pending, setPending] = useState(false);
  const [hasAsked, setHasAsked] = useState(false);
  const [nanoHintDismissed, setNanoHintDismissed] = useState(false);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const requestSeq = useRef(0);
  const answerRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl/⌘K focuses the single Ask query box (moved off the removed top-bar field).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
  const suggestions = suggestQuestions(
    captures,
    language,
    online,
    tags.map((tag) => tag.tag),
    recentQuestions,
  );

  useEffect(() => {
    if (seedQuestion) {
      setQuery(seedQuestion);
      void submit(seedQuestion, seedCaptureId);
      onSeedConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedQuestion, seedCaptureId]);

  useEffect(() => {
    if (answer) answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [answer]);

  const submit = async (question: string, captureId?: string, tagsOverride?: string[]) => {
    if (!question.trim()) return;
    // The latest request wins: an older, slower answer must never overwrite it,
    // and a new click is never ignored because a previous one is still running.
    const seq = ++requestSeq.current;
    setError(null);
    setPending(true);
    setAsked(question);
    setHasAsked(true);
    setIdeasOpen(false);
    try {
      const result = await onAsk(question, captureId, tagsOverride !== undefined ? tagsOverride : activeTags);
      if (seq !== requestSeq.current) return;
      setAnswer(result);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setAnswer(null);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (seq === requestSeq.current) setPending(false);
    }
  };

  const resetSearch = () => {
    requestSeq.current += 1;
    setQuery('');
    setAnswer(null);
    setAsked('');
    setError(null);
    setPending(false);
    setHasAsked(false);
    setIdeasOpen(false);
  };

  const nanoBannerBody =
    nanoStatus === 'downloading'
      ? t(language, 'nanoDownloading')
      : nanoStatus === 'after-download'
        ? t(language, 'nanoAfterDownloadNext')
        : nanoStatus === 'unsupported'
          ? t(language, 'nanoUnsupportedNext')
          : t(language, 'nanoNoNext');

  const showDiscovery = !hasAsked || ideasOpen;

  return (
    <div className="mx-auto flex w-full max-w-none flex-col gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-8">
      <div className="flex min-w-0 flex-col gap-5">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">{t(language, 'ask')}</h1>
          <p className="mt-1 text-sm text-ink2">{t(language, 'askSubtitle')}</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit(query);
          }}
          className="flex items-center gap-1.5 rounded-full border border-line2 bg-canvas p-1.5 pl-4 shadow-sm focus-within:border-accent"
        >
          <Search size={18} className="shrink-0 text-accent" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(language, 'askPlaceholder')}
            aria-label={t(language, 'askPlaceholder')}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink3"
          />
          {(query || hasAsked) && (
            <button
              type="button"
              onClick={resetSearch}
              aria-label={t(language, 'clearSearch')}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink3 hover:bg-surface2 hover:text-ink"
            >
              <X size={16} />
            </button>
          )}
          <button
            type="submit"
            disabled={!query.trim()}
            aria-label={t(language, 'search')}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-white disabled:opacity-40"
          >
            <Sparkles size={16} />
          </button>
        </form>

        {showDiscovery && suggestions.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-ink3">
              {t(language, 'fromYourMemories')}
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.question}
                  type="button"
                  onClick={() => {
                    setQuery(suggestion.question);
                    void submit(suggestion.question, suggestion.captureId);
                  }}
                  className="min-h-11 rounded-full border border-line2 bg-canvas px-3.5 py-2 text-xs font-semibold text-ink2 transition-colors hover:border-accent hover:text-accent"
                >
                  {suggestion.question}
                </button>
              ))}
            </div>
          </div>
        )}

        {showDiscovery && tags.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-ink3">{t(language, 'askTagsTitle')}</p>
            <TagFilterBar
              language={language}
              tags={tags}
              activeTags={activeTags}
              onSelect={(tag) => {
                if (!tag) {
                  onActiveTagsChange?.([]);
                  return;
                }
                const next = toggleTagSelection(activeTags, tag);
                onActiveTagsChange?.(next);
                if (next.length === 1 && !activeTags.includes(tag)) {
                  const question = t(language, 'askTagQuestion', { tag: next[0] });
                  setQuery(question);
                  void submit(question, undefined, next);
                }
              }}
            />
          </div>
        )}

        {activeTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-accent/30 bg-accent-soft px-3 py-2 text-xs font-bold text-accent">
            <span>{t(language, 'askScopedLabel')}:</span>
            {activeTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onActiveTagsChange?.(activeTags.filter((item) => item !== tag))}
                aria-label={t(language, 'removeFilterAria', { label: `#${tag}` })}
                className="inline-flex min-h-11 items-center gap-1 rounded-full bg-canvas px-2.5 text-xs font-bold text-accent"
              >
                #{tag} <X size={12} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => onActiveTagsChange?.([])}
              aria-label={t(language, 'clearScope')}
              className="ml-auto min-h-11 rounded-full px-3 text-xs font-bold"
            >
              {t(language, 'clearScope')}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1.5">
            <span className={`h-1.5 w-1.5 animate-pulse-dot rounded-full ${online ? 'bg-teal' : 'bg-gold'}`} />
            <span className="text-xs font-bold uppercase tracking-wide text-teal">
              {t(language, online ? 'onlineLive' : 'offlineLive')}
            </span>
          </div>
          {hasAsked && (suggestions.length > 0 || tags.length > 0) && (
            <button
              type="button"
              onClick={() => setIdeasOpen((open) => !open)}
              aria-expanded={ideasOpen}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-canvas px-3 text-xs font-bold text-ink2 hover:border-accent"
            >
              {ideasOpen ? t(language, 'hideSuggestions') : t(language, 'showSuggestions')}
              {ideasOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
        </div>

        {nanoStatus !== 'readily' && !nanoHintDismissed && (
          <div className="flex items-center gap-2 rounded-xl bg-gold-soft px-3 py-1.5 text-xs text-ink2">
            <AlertTriangle size={13} className="shrink-0 text-gold" />
            <span className="min-w-0 flex-1 leading-snug">{nanoBannerBody}</span>
            <button
              type="button"
              onClick={() => setNanoHintDismissed(true)}
              aria-label={t(language, 'dismiss')}
              className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-ink3 hover:text-ink"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {pending && (
          <div
            role="status"
            aria-live="polite"
            className="animate-pulse rounded-2xl border border-line bg-canvas p-4 shadow-sm"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-ink2">
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-teal" />
              {t(language, 'searchingMemory')}
            </div>
            <div className="mt-3 h-3 w-3/4 rounded-full bg-surface2" />
            <div className="mt-2 h-3 w-1/2 rounded-full bg-surface2" />
            <div className="mt-3 h-10 rounded-xl bg-surface2" />
          </div>
        )}

        {pending ? null : answer ? (
          <article ref={answerRef} className="animate-sheet overflow-hidden rounded-2xl border border-line bg-canvas shadow-sm">
            <div className={`flex items-center justify-between px-4 py-2.5 ${answer.notFound ? 'border-b border-gold/30 bg-gold-soft text-gold' : 'bg-teal text-white'}`}>
              <div className="flex items-center gap-1.5">
                {answer.notFound ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                <span className="text-xs font-bold uppercase tracking-wider">
                  {answer.notFound ? t(language, 'notFound') : t(language, 'verified')}
                </span>
              </div>
              <SourceBadge source={answer.inferenceSource} language={language} plain={!technical} />
            </div>
            <div className="space-y-3 p-4">
              {asked && (
                <p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-sm bg-ink px-3 py-2 text-sm text-canvas">
                  {asked}
                </p>
              )}
              {answer.inferenceSource === 'IN_CLOUD' && (
                <div className="flex items-center gap-2 rounded-xl border border-gold/30 bg-gold-soft px-3 py-2 text-xs font-semibold text-gold">
                  <Cloud size={14} className="shrink-0" />
                  <span>{t(language, 'cloudFallbackNotice')}</span>
                </div>
              )}
              <p className={`font-serif text-xl font-bold leading-snug md:text-3xl ${answer.notFound ? 'text-gold' : 'text-accent'}`}>
                {answer.text}
              </p>
              {answer.notFound && (
                <div className="space-y-2.5 rounded-xl border border-line bg-surface2 px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <Sparkles size={15} className="mt-0.5 shrink-0 text-accent" />
                    <p className="text-xs leading-snug text-ink2">{t(language, 'notFoundHint')}</p>
                  </div>
                  {(activeTags.length > 0 || suggestions.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeTags.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onActiveTagsChange?.([]);
                            if (asked) void submit(asked, undefined, []);
                          }}
                          className="min-h-11 rounded-full border border-accent/40 bg-accent-soft px-3 text-xs font-bold text-accent"
                        >
                          {t(language, 'clearScope')} ({activeTags.map((tag) => `#${tag}`).join(', ')})
                        </button>
                      )}
                      {suggestions.slice(0, 3).map((s) => (
                        <button
                          key={s.question}
                          type="button"
                          onClick={() => {
                            setQuery(s.question);
                            void submit(s.question, s.captureId);
                          }}
                          className="min-h-11 rounded-full border border-line bg-canvas px-3 text-xs font-semibold text-ink2 hover:border-accent"
                        >
                          {s.question}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-2.5 lg:grid-cols-2">
                {answer.sources.map((capture) => {
                  const match = capture.sourceMatch?.score;
                  const thumb = thumbnailFor(capture);
                  // The local answer can be the summary itself; don't print it twice.
                  const plain = (s: string) => s.trim().replace(/[.!?]+$/, '');
                  const repeatsAnswer = plain(answer.text) === plain(capture.summary);
                  return (
                    <div
                      key={capture.id}
                      className="rounded-xl border border-line bg-surface2 p-2.5 transition-colors hover:border-accent"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenDetail(capture)}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        {thumb ? (
                          <img src={thumb} alt="" loading="lazy" decoding="async" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-teal-soft text-teal">
                            <BookOpen size={22} />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate ${repeatsAnswer ? 'text-xs font-semibold text-ink3' : 'text-sm font-bold'}`}>
                            {repeatsAnswer ? t(language, 'evidence') : capture.summary}
                          </span>
                          <span className="mt-0.5 block text-xs text-ink3">
                            {new Date(capture.capturedAt).toLocaleDateString(localeForLanguage(language))}
                            {technical && ` · ${t(language, 'match')} ${match !== undefined ? match.toFixed(2) : '—'}`}
                          </span>
                        </span>
                        <ArrowUpRight size={16} className="shrink-0 text-accent" />
                      </button>
                      {capture.tags && capture.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-line pt-2">
                          {capture.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => onTagNavigate?.(tag)}
                              aria-label={`#${tag}`}
                              className="min-h-11 rounded-full bg-teal-soft px-2.5 py-0.5 text-xs font-bold text-teal hover:bg-teal hover:text-white"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-ink3">
                <span>
                  {technical && `${answer.latencyMs} ms · `}
                  {answer.sources.length > 0
                    ? technical
                      ? sourceCountLabel(language, answer.sources, (type, count) =>
                          pluralTypeLabel(language, type, count),
                        )
                      : t(language, 'fromDevices', { n: answer.sources.length })
                    : t(language, 'fromDevice')}
                </span>
              </div>
            </div>
          </article>
        ) : (
          <div className="rounded-2xl border border-dashed border-line2 bg-canvas/50 px-5 py-10 text-center">
            <Sparkles size={26} className="mx-auto text-line2" />
            <p className="mt-3 text-md text-ink2">
              {captures.length === 0 ? t(language, 'askSaveFirst') : t(language, 'askEmptyHint')}
            </p>
            {captures.length === 0 && onQuickCapture && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onQuickCapture('photo')}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-sm font-bold text-accent"
                >
                  <Image size={14} /> {t(language, 'photo')}
                </button>
                <button
                  type="button"
                  onClick={() => onQuickCapture('voice')}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal-soft px-4 text-sm font-bold text-teal"
                >
                  <Mic size={14} /> {t(language, 'record')}
                </button>
                <button
                  type="button"
                  onClick={() => onQuickCapture('note')}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-gold-soft px-4 text-sm font-bold text-gold"
                >
                  <NotepadText size={14} /> {t(language, 'note')}
                </button>
              </div>
            )}
          </div>
        )}

        {!answer && !pending && recentQuestions.length > 0 && (
          <div className="rounded-2xl border border-line bg-canvas p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-md font-bold">{t(language, 'recentQuestions')}</h2>
              {onClearRecent && (
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="min-h-11 rounded-full px-3 text-xs font-bold text-ink3 hover:text-accent"
                >
                  {t(language, 'clearRecent')}
                </button>
              )}
            </div>
            <div className="mt-2 space-y-1.5">
              {recentQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => {
                    setQuery(question);
                    void submit(question);
                  }}
                  className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-surface2 px-3 py-2 text-left text-sm font-semibold text-ink2 hover:border-accent"
                >
                  {question} <ArrowUpRight size={14} className="shrink-0 text-accent" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {answer && !answer.notFound && onOpenInTimeline && (
        <AnswerProof
          answer={answer}
          language={language}
          onOpenDetail={onOpenDetail}
          onOpenInTimeline={onOpenInTimeline}
          technical={technical}
        />
      )}
    </div>
  );
}
