import type { ForgetProposal } from '../types';

/**
 * Copy badges count captures in real duplicate pairs, not proposal rows.
 * A pair contributes exactly 2 to each of its two members; a stale/duplicate
 * proposal id cannot inflate the badge to 3.
 */
export function copyCounts(proposals: ForgetProposal[]): Map<string, number> {
  const counts = new Map<string, number>();
  const unique = new Map(proposals.map((proposal) => [proposal.id, proposal]));
  for (const proposal of unique.values()) {
    if (proposal.reason !== 'duplicate') continue;
    const ids = new Set<string>();
    if (proposal.captureId) ids.add(proposal.captureId);
    if (proposal.relatedCaptureId) ids.add(proposal.relatedCaptureId);
    if (ids.size < 2) continue;
    for (const id of ids) counts.set(id, (counts.get(id) || 1) + ids.size - 1);
  }
  return counts;
}
