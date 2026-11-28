import type { CaptureRecord, Language } from '../types';
import { contentWords, normalize } from './embeddings';
import { isTagSecret } from './tags';
import { captureExpiry } from './expiry';
import { t } from './i18n';

/** Questions generated from the local library — no model call, no network. */
export interface Suggestion {
  question: string;
  captureId?: string;
}

const CATEGORY = new Set([
  'password', 'passcode', 'passphrase', 'pwd', 'mat khau', 'otp', 'wifi', 'wifi key',
  'receipt', 'bill', 'invoice', 'medicine', 'medication', 'pill', 'note', 'memo',
]);

/**
 * Words describing capture content. Tag names are excluded: the Ask screen
 * has a dedicated "Ask by tag" section, so a tag word here would duplicate it.
 */
function topicWords(capture: CaptureRecord, knownTags: string[] = []): string[] {
  const tagSet = new Set(knownTags.map(normalize));
  const raw = [capture.summary, ...(capture.entities || [])].join(' ');
  return contentWords(raw)
    .filter((word) =>
      !CATEGORY.has(word) &&
      !isTagSecret(word, capture) &&
      !tagSet.has(normalize(word)) &&
      word.length > 2,
    )
    .slice(0, 3);
}

function shortTitle(capture: CaptureRecord, language: Language, knownTags: string[] = []): string {
  // Prefer the start of the user's own summary so the question stays meaningful.
  const lead = capture.summary.trim().split(/[.!?]/)[0].trim().split(/\s+/).slice(0, 4).join(' ');
  if (lead) return lead.slice(0, 40);
  const words = topicWords(capture, knownTags);
  if (words.length) return words.slice(0, 2).join(' ');
  return t(language, 'thisMemory');
}

/**
 * Build at most 5 relevant, answerable questions from the given captures.
 * `knownTags` keeps tag names out of the questions (Ask by tag owns them) and
 * `recentQuestions` prevents re-offering something already in the history.
 * `online` is kept for call-site compatibility; tag-total questions are no
 * longer generated here.
 */
export function suggestQuestions(
  captures: CaptureRecord[],
  language: Language,
  _online = false,
  knownTags: string[] = [],
  recentQuestions: string[] = [],
): Suggestion[] {
  const active = captures.filter((capture) => capture.retentionState !== 'trashed');
  if (!active.length) return [];
  const sorted = [...active].sort(
    (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime(),
  );
  const candidates: Suggestion[] = [];
  const seen = new Set<string>();
  const recent = new Set(recentQuestions.map((question) => normalize(question)));

  const add = (question: string, captureId?: string) => {
    const key = normalize(question);
    if (!question.trim() || seen.has(key) || recent.has(key)) return;
    seen.add(key);
    candidates.push({ question, captureId });
  };

  const expiry = sorted.find((capture) => Boolean(captureExpiry(capture)));
  if (expiry) {
    add(
      language === 'vi'
        ? `Hạn dùng của ${shortTitle(expiry, language, knownTags)} là khi nào?`
        : `When does ${shortTitle(expiry, language, knownTags)} expire?`,
      expiry.id,
    );
  }

  const amount = sorted.find((capture) =>
    /receipt|bill|invoice|hoa don|thanh toan|\bvnd\b|₫/i.test(
      `${capture.summary} ${(capture.entities || []).join(' ')} ${capture.derivedText || ''}`,
    ),
  );
  if (amount) {
    add(
      language === 'vi'
        ? `Tổng tiền ${shortTitle(amount, language, knownTags)} là bao nhiêu?`
        : `How much was ${shortTitle(amount, language, knownTags)}?`,
      amount.id,
    );
  }

  const credential = sorted.find((capture) =>
    /password|passcode|wifi|mat khau|otp|code/i.test(
      `${capture.summary} ${capture.derivedText || ''}`,
    ),
  );
  if (credential) {
    const topic = topicWords(credential, knownTags)[0] || 'wifi';
    add(
      language === 'vi'
        ? `Mật khẩu ${topic} là gì?`
        : `What's the ${topic} password?`,
      credential.id,
    );
  }

  const voice = sorted.find((capture) => capture.type === 'voice' && topicWords(capture, knownTags).length);
  if (voice) {
    add(
      language === 'vi'
        ? `Tôi đã nói gì về ${topicWords(voice, knownTags)[0]}?`
        : `What did I say about ${topicWords(voice, knownTags)[0]}?`,
      voice.id,
    );
  }

  // Tag questions live only in the dedicated "Ask by tag" rail below these
  // chips — never duplicate a tag as a question here.

  for (const capture of sorted) {
    if (candidates.length >= 5) break;
    const words = topicWords(capture, knownTags);
    if (!words.length) continue;
    add(
      language === 'vi'
        ? `Tôi đã lưu gì về ${words[0]}?`
        : `What did I save about ${words[0]}?`,
      capture.id,
    );
  }

  return candidates.slice(0, 5);
}
