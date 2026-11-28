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

/** Vietnamese question wording must stay fully Vietnamese even when the
 * capture itself was written in English. Use the seeded tag vocabulary. */
const VI_TITLES: Record<string, string> = {
  lunch: 'hóa đơn trưa', receipt: 'hóa đơn', restaurant: 'nhà hàng',
  cafe: 'quán cà phê', menu: 'thực đơn', medicine: 'thuốc', reminder: 'lời nhắc',
  wifi: 'wifi', parking: 'chỗ đậu xe', plate: 'biển số', idea: 'ý tưởng',
  expiry: 'hạn dùng', otp: 'mã OTP',
};

function localizedTitle(capture: CaptureRecord, language: Language, knownTags: string[] = []): string {
  if (language !== 'vi') return shortTitle(capture, language, knownTags);
  const tag = (capture.tags || []).find((value) => VI_TITLES[normalize(value)]);
  return tag ? VI_TITLES[normalize(tag)] : t('vi', 'thisMemory');
}

function localizedTopic(capture: CaptureRecord, language: Language, knownTags: string[] = []): string {
  if (language !== 'vi') return topicWords(capture, knownTags)[0] || 'wifi';
  const tag = (capture.tags || []).find((value) => VI_TITLES[normalize(value)]);
  return tag ? VI_TITLES[normalize(tag)] : t('vi', 'thisMemory');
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
      t(language, 'suggestExpiry', { title: localizedTitle(expiry, language, knownTags) }),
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
      t(language, 'suggestAmount', { title: localizedTitle(amount, language, knownTags) }),
      amount.id,
    );
  }

  const credential = sorted.find((capture) =>
    /password|passcode|wifi|mat khau|otp|code/i.test(
      `${capture.summary} ${capture.derivedText || ''}`,
    ),
  );
  if (credential) {
    const topic = localizedTopic(credential, language, knownTags);
    add(t(language, 'suggestPassword', { topic }), credential.id);
  }

  const voice = sorted.find((capture) => capture.type === 'voice' && topicWords(capture, knownTags).length);
  if (voice) {
    add(
      t(language, 'suggestVoice', { topic: localizedTopic(voice, language, knownTags) }),
      voice.id,
    );
  }

  // Tag questions live only in the dedicated "Ask by tag" rail below these
  // chips — never duplicate a tag as a question here.

  for (const capture of sorted) {
    if (candidates.length >= 5) break;
    const words = topicWords(capture, knownTags);
    if (!words.length) continue;
    add(t(language, 'suggestSaved', { topic: localizedTopic(capture, language, knownTags) }), capture.id);
  }

  return candidates.slice(0, 5);
}
