import type { CaptureRecord, CaptureType, InferenceSource, Language, RetentionState } from '../types';
import { embed } from './embeddings';
import { validExpiry } from './expiry';
import { detectTextProtection } from './protection';

export interface RemoteCaptureMetadata {
  id: string;
  type: CaptureType;
  capturedAt: string;
  summary: string;
  entities: string[];
  expiryDate?: string | null;
  language: Language;
  inferenceSource: InferenceSource;
  retentionState: RetentionState;
}

const VALID_TYPES = new Set<CaptureType>(['photo', 'voice', 'note']);
const VALID_LANGS = new Set<Language>(['en', 'vi']);
const VALID_SOURCES = new Set<InferenceSource>(['ON_DEVICE', 'IN_CLOUD', 'SIMULATED']);
const VALID_STATES = new Set<RetentionState>(['active', 'proposed', 'trashed', 'protected']);

function isValidMetadata(raw: Partial<RemoteCaptureMetadata>): raw is RemoteCaptureMetadata {
  return Boolean(
    typeof raw.id === 'string' &&
      raw.id.length > 0 &&
      typeof raw.capturedAt === 'string' &&
      typeof raw.summary === 'string' &&
      Array.isArray(raw.entities) &&
      raw.type &&
      VALID_TYPES.has(raw.type) &&
      raw.language &&
      VALID_LANGS.has(raw.language) &&
      raw.inferenceSource &&
      VALID_SOURCES.has(raw.inferenceSource) &&
      raw.retentionState &&
      VALID_STATES.has(raw.retentionState),
  );
}

/**
 * Hydrate metadata-only capture records fetched from Firestore into local
 * CaptureRecords without overwriting existing local records (which hold
 * originals, audio blobs, derived text, and local tags).
 */
export async function mergeRemoteMetadata(
  localCaptures: CaptureRecord[],
  remoteDocs: Partial<RemoteCaptureMetadata>[],
  uid: string,
): Promise<{ merged: CaptureRecord[]; added: CaptureRecord[] }> {
  if (!uid || uid === 'demo' || !remoteDocs.length) {
    return { merged: localCaptures, added: [] };
  }
  const localIds = new Set(localCaptures.map((c) => c.id));
  const added: CaptureRecord[] = [];

  for (const raw of remoteDocs) {
    if (!isValidMetadata(raw) || localIds.has(raw.id)) continue;
    const entities = raw.entities.filter((e): e is string => typeof e === 'string');
    const summary = raw.summary;
    const protectedReason = detectTextProtection({
      type: raw.type,
      summary,
      entities,
    });
    const record: CaptureRecord = {
      id: raw.id,
      type: raw.type,
      capturedAt: raw.capturedAt,
      summary,
      entities,
      expiryDate: validExpiry(raw.expiryDate ?? null),
      language: raw.language,
      inferenceSource: raw.inferenceSource,
      retentionState: raw.retentionState === 'trashed' ? 'trashed' : protectedReason ? 'protected' : raw.retentionState,
      ...(protectedReason ? { protectedReason } : {}),
      embedding: await embed([summary, ...entities].filter(Boolean).join(' ') || 'capture'),
      ownerUid: uid,
    };
    localIds.add(record.id);
    added.push(record);
  }

  if (!added.length) return { merged: localCaptures, added: [] };
  const merged = [...localCaptures, ...added].sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
  return { merged, added };
}
