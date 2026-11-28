import type { AnswerResult, CaptureRecord, Claim, Language } from '../types';
import { settings } from './config';
import { scanForProposals } from './forget';
import { t } from './i18n';
import { normalize } from './embeddings';

/** "duplicate photos", "show duplicates", "ảnh trùng", "bản sao" — a local lookup. */
export function isDuplicateQuestion(query: string): boolean {
  const q = normalize(query);
  return /\b(duplicate|duplicates|duplicated|dupes|copies)\b/.test(q) ||
    /\b(trung|ban sao|giong het|nhan ban)\b/.test(q);
}

/**
 * Deterministic answer for duplicate questions: reuse the F1 scan (same type,
 * cosine similarity, protected captures excluded) and cite every pair. No
 * model call, no network — the same evidence the Forget queue uses.
 */
export function buildDuplicateAnswer(
  captures: CaptureRecord[],
  language: Language,
): AnswerResult | null {
  const started = performance.now();
  const proposals = scanForProposals(captures, settings.duplicateThreshold, [])
    .filter((proposal) => proposal.reason === 'duplicate' && proposal.relatedCaptureId);
  const pairs = proposals
    .map((proposal) => ({
      later: captures.find((c) => c.id === proposal.captureId),
      earlier: captures.find((c) => c.id === proposal.relatedCaptureId),
      score: proposal.score ?? 1,
    }))
    .filter((pair): pair is { later: CaptureRecord; earlier: CaptureRecord; score: number } =>
      Boolean(pair.later && pair.earlier));
  if (!pairs.length) return null;

  const claims: Claim[] = pairs.map((pair) => ({
    text: t(language, 'duplicatePairClaim', {
      later: `${pair.later.summary} [${pair.later.id}]`,
      earlier: `${pair.earlier.summary} [${pair.earlier.id}]`,
    }),
    captureId: pair.later.id,
    verified: true,
  }));
  const byId = new Map<string, CaptureRecord>();
  for (const pair of pairs) {
    byId.set(pair.later.id, { ...pair.later, sourceMatch: { score: pair.score, captureId: pair.later.id } });
    byId.set(pair.earlier.id, { ...pair.earlier, sourceMatch: { score: pair.score, captureId: pair.earlier.id } });
  }
  return {
    text: t(language, 'duplicatesFound', { n: pairs.length }),
    claims,
    sources: [...byId.values()],
    inferenceSource: 'SIMULATED',
    callMode: 'LOCAL_LOOKUP',
    latencyMs: Math.round(performance.now() - started),
    intent: 'short',
    notFound: false,
  };
}
