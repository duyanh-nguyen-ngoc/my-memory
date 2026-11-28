import type { AnswerResult, CaptureRecord, Language } from '../types';
import { localeForLanguage, t } from './i18n';
import { contentWords, normalize } from './embeddings';

/** Deterministic, local-only spending totals. No model call, no network. */
export function isAggregateQuestion(query: string): boolean {
  const q = normalize(query);
  return /\b(total|sum|tong|tổng|how much (did|have) i spent|spending)\b/.test(q);
}

export interface Amount {
  captureId: string;
  value: number;
  label: string;
}

function formatAmount(value: number, language: Language): string {
  const formatted = new Intl.NumberFormat(localeForLanguage(language)).format(value);
  return `${formatted} VND`;
}

/**
 * Extract a capture's own stated amount. Only numbers explicitly marked as a
 * currency are used; dates, scores and code tokens are never summed.
 * The largest marked amount is treated as that capture's total.
 */
export function captureAmount(capture: CaptureRecord): Amount | null {
  const text = [capture.summary, ...capture.entities, capture.derivedText || ''].join(' ');
  const matches = [...text.matchAll(/(\d[\d.,]*)\s*(?:VND|vnd|₫|đ|dong)\b/g)];
  const values = matches
    .map((match) => Number(match[1].replace(/[.,]/g, '')))
    .filter((value) => Number.isSafeInteger(value) && value > 0);
  if (!values.length) return null;
  const value = Math.max(...values);
  return { captureId: capture.id, value, label: formatAmount(value, 'en') };
}

function questionTopic(query: string): string {
  const aggWords = new Set(['total', 'sum', 'tong', 'tổng', 'spending', 'spent', 'chi', 'tieu']);
  const words = contentWords(query).filter((word) => !aggWords.has(normalize(word)));
  return words.find((word) => word.length > 2) || (query.includes('#') ? query.split('#')[1]?.split(/\s/)[0] || '' : '');
}

/**
 * Answer "total my lunch spending" from the captures themselves. Each amount
 * must be explicitly stated in a cited capture; nothing is inferred.
 */
export function tryAggregateAnswer(
  query: string,
  captures: CaptureRecord[],
  language: Language,
): AnswerResult | null {
  if (!isAggregateQuestion(query)) return null;
  const started = performance.now();
  const topic = questionTopic(query);
  // Without a topic there is no defensible scope for a sum: fail closed and
  // leave the question to the (cloud / refusal) path.
  if (!topic) return null;
  const candidates = captures.filter((capture) => {
    if (capture.retentionState === 'trashed' || capture.protectedReason) return false;
    const haystack = normalize(
      `${capture.summary} ${capture.entities.join(' ')} ${(capture.tags || []).join(' ')} ${capture.derivedText || ''}`,
    );
    return haystack.includes(normalize(topic));
  });
  const sources = candidates.map(captureAmount).filter((item): item is Amount => Boolean(item));
  if (!sources.length) return null;

  const deduped = new Map<string, Amount>();
  for (const source of sources) deduped.set(source.captureId, source);
  const amounts = [...deduped.values()].sort((a, b) => b.value - a.value);
  const total = amounts.reduce((sum, item) => sum + item.value, 0);
  const cited: CaptureRecord[] = [];
  for (const item of amounts) {
    const capture = candidates.find((c) => c.id === item.captureId);
    if (capture) cited.push({ ...capture, sourceMatch: { score: 1, captureId: capture.id } });
  }
  const amountLabel = formatAmount(total, language);
  const detail = amounts.map((item) => formatAmount(item.value, language)).join(' + ');
  const text = t(language, 'totalSpendingAnswer', {
    topic,
    amount: amountLabel,
    detail,
  });
  return {
    text,
    claims: amounts.map((item) => ({
      text: `${item.label} [${item.captureId}]`,
      captureId: item.captureId,
      verified: true,
    })),
    sources: cited,
    inferenceSource: 'SIMULATED',
    callMode: 'LOCAL_LOOKUP',
    latencyMs: Math.round(performance.now() - started),
    intent: 'short',
    notFound: false,
  };
}
