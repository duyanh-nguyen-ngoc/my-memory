import type { CaptureRecord } from '../types';
import { citeSummary } from './ai';
import { verifyClaim } from './answer';
import { suggestQuestions } from './askSuggestions';
import { searchCaptures } from './search';

export interface SelfCheckResult {
  inCorpusTotal: number;
  inCorpusGrounded: number;
  outCorpusTotal: number;
  outCorpusNotFound: number;
  elapsedMs: number;
}

const OUT_OF_CORPUS_PROBES = [
  'What is the weather in Tokyo tomorrow?',
  'Who won the 2022 World Cup final?',
  'Flight confirmation to Paris CDG',
  'Thời tiết Hà Nội hôm nay bao nhiêu độ?',
  'alpha77',
];

/**
 * Purely local self-check (no network, no model call): runs up to 5 derived
 * in-corpus questions plus 5 out-of-corpus probes against the active captures
 * so grounded recall and fail-closed Not-found are observable inside the app.
 */
export async function runLocalSelfCheck(
  captures: CaptureRecord[],
  threshold: number,
): Promise<SelfCheckResult> {
  const started = performance.now();
  const active = captures.filter((c) => c.retentionState !== 'trashed');

  const derived = suggestQuestions(active, 'en', false).map((item) => item.question);
  const inCorpusQuestions = derived.slice(0, 5);
  if (inCorpusQuestions.length < 5) {
    for (const capture of active) {
      if (inCorpusQuestions.length >= 5) break;
      const candidate = capture.summary.trim().split(/[.!?]/)[0]?.trim();
      if (candidate && !inCorpusQuestions.includes(candidate)) {
        inCorpusQuestions.push(candidate);
      }
    }
  }

  let inCorpusGrounded = 0;
  for (const question of inCorpusQuestions) {
    const hits = await searchCaptures(question, active, threshold);
    const top = hits[0]?.capture;
    if (!top) continue;
    const cited = citeSummary(top);
    if (cited && verifyClaim(cited, top)) {
      inCorpusGrounded += 1;
    }
  }

  let outCorpusNotFound = 0;
  for (const probe of OUT_OF_CORPUS_PROBES) {
    const hits = await searchCaptures(probe, active, threshold);
    if (hits.length === 0) {
      outCorpusNotFound += 1;
    }
  }

  return {
    inCorpusTotal: inCorpusQuestions.length,
    inCorpusGrounded,
    outCorpusTotal: OUT_OF_CORPUS_PROBES.length,
    outCorpusNotFound,
    elapsedMs: Math.round(performance.now() - started),
  };
}
