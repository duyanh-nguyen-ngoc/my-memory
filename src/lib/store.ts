import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CaptureRecord, ForgetProposal, HudEvent, Language } from '../types';
import { embed } from './embeddings';
import { SEED_DEMO } from './config';

interface MemoryDB extends DBSchema {
  captures: { key: string; value: CaptureRecord; indexes: { 'by-date': string } };
  proposals: { key: string; value: ForgetProposal };
  hud: { key: string; value: HudEvent };
  meta: { key: string; value: { key: string; value: unknown } };
}

let dbPromise: Promise<IDBPDatabase<MemoryDB>> | null = null;

function db(): Promise<IDBPDatabase<MemoryDB>> {
  if (!dbPromise) {
    // Never lower an IndexedDB version: browsers that already opened v2 (from
    // the former `groups` store) throw a VersionError if we request v1.
    // Version 2 is kept; the obsolete `groups` store is simply unused.
    dbPromise = openDB<MemoryDB>('my-memory', 2, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('captures')) {
          database.createObjectStore('captures', { keyPath: 'id' }).createIndex('by-date', 'capturedAt');
        }
        if (!database.objectStoreNames.contains('proposals')) {
          database.createObjectStore('proposals', { keyPath: 'id' });
        }
        if (!database.objectStoreNames.contains('hud')) {
          database.createObjectStore('hud', { keyPath: 'id' });
        }
        if (!database.objectStoreNames.contains('meta')) {
          database.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export const DEMO_UID = 'demo';

function belongsToOwner(ownerUid: string | undefined, uid?: string): boolean {
  if (!uid) return true;
  if (uid === DEMO_UID) return (ownerUid ?? DEMO_UID) === DEMO_UID;
  return ownerUid === uid;
}

export async function getCaptures(uid?: string): Promise<CaptureRecord[]> {
  const all = await (await db()).getAll('captures');
  const filtered = uid
    ? all.filter((c) => belongsToOwner(c.ownerUid, uid) && (uid === DEMO_UID || !c.demo))
    : all;
  return filtered.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
}

export async function saveCapture(capture: CaptureRecord): Promise<void> {
  await (await db()).put('captures', capture);
}

export async function deleteCapture(id: string): Promise<void> {
  await (await db()).delete('captures', id);
}

export async function getProposals(uid?: string): Promise<ForgetProposal[]> {
  const all = await (await db()).getAll('proposals');
  const filtered = uid ? all.filter((p) => belongsToOwner(p.ownerUid, uid)) : all;
  return filtered.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function saveProposal(proposal: ForgetProposal): Promise<void> {
  await (await db()).put('proposals', proposal);
}

export async function deleteProposal(id: string): Promise<void> {
  await (await db()).delete('proposals', id);
}

export async function clearProposals(): Promise<void> {
  await (await db()).clear('proposals');
}

export async function addHudEvent(event: HudEvent): Promise<void> {
  await (await db()).put('hud', event);
  const all = await (await db()).getAll('hud');
  const scoped = all.filter((e) => belongsToOwner(e.ownerUid, event.ownerUid));
  if (scoped.length > 60) {
    const store = (await db()).transaction('hud', 'readwrite').store;
    for (const old of scoped.sort((a, b) => a.at.localeCompare(b.at)).slice(0, scoped.length - 60)) {
      await store.delete(old.id);
    }
  }
}

export async function getHudEvents(uid?: string): Promise<HudEvent[]> {
  const all = await (await db()).getAll('hud');
  const filtered = uid ? all.filter((e) => belongsToOwner(e.ownerUid, uid)) : all;
  return filtered.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
}

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await (await db()).get('meta', key);
  return row ? (row.value as T) : fallback;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await (await db()).put('meta', { key, value });
}

export async function getUserMeta<T>(uid: string, key: string, fallback: T): Promise<T> {
  return getMeta<T>(`${uid}::${key}`, fallback);
}

export async function setUserMeta(uid: string, key: string, value: unknown): Promise<void> {
  await setMeta(`${uid}::${key}`, value);
}

/** Remove only this owner's HUD events (used for a clean demo recording). */
export async function clearHudEvents(uid?: string): Promise<void> {
  const database = await db();
  const all = await database.getAll('hud');
  for (const event of all) {
    if (belongsToOwner(event.ownerUid, uid)) await database.delete('hud', event.id);
  }
}

/** Restore the exact 10-capture demo seed, including a clean HUD and meta. */
export async function resetDemoData(): Promise<void> {
  await deleteUserAccountData(DEMO_UID);
  await seedDemoCaptures(true, true);
}

export async function cleanupDemoRecordsForUser(uid: string): Promise<void> {
  if (!uid || uid === DEMO_UID) return;
  const database = await db();
  const [captures, proposals, hud] = await Promise.all([
    database.getAll('captures'),
    database.getAll('proposals'),
    database.getAll('hud'),
  ]);
  const demoCaptureIds = new Set(
    captures
      .filter((c) => c.demo === true && (!c.ownerUid || c.ownerUid === uid))
      .map((c) => c.id),
  );
  for (const id of demoCaptureIds) {
    await database.delete('captures', id);
  }
  for (const p of proposals) {
    if (
      (p.ownerUid === uid && demoCaptureIds.has(p.captureId)) ||
      (!p.ownerUid && demoCaptureIds.has(p.captureId))
    ) {
      await database.delete('proposals', p.id);
    }
  }
  for (const e of hud) {
    if (!e.ownerUid || (e.ownerUid === uid && e.source === 'SIMULATED' && demoCaptureIds.size > 0)) {
      await database.delete('hud', e.id);
    }
  }
}

export async function deleteUserAccountData(uid: string): Promise<string[]> {
  const database = await db();
  const [captures, proposals, hud, metaRows] = await Promise.all([
    database.getAll('captures'),
    database.getAll('proposals'),
    database.getAll('hud'),
    database.getAll('meta'),
  ]);
  const deletedCaptureIds: string[] = [];
  for (const c of captures) {
    if (belongsToOwner(c.ownerUid, uid)) {
      deletedCaptureIds.push(c.id);
      await database.delete('captures', c.id);
    }
  }
  for (const p of proposals) {
    if (belongsToOwner(p.ownerUid, uid)) {
      await database.delete('proposals', p.id);
    }
  }
  for (const e of hud) {
    if (belongsToOwner(e.ownerUid, uid)) {
      await database.delete('hud', e.id);
    }
  }
  const prefix = `${uid}::`;
  for (const row of metaRows) {
    if (row.key.startsWith(prefix)) {
      await database.delete('meta', row.key);
    }
  }
  return deletedCaptureIds;
}

interface SeedItem {
  id: string;
  type: CaptureRecord['type'];
  summary: string;
  entities: string[];
  expiryDate: string | null;
  language: Language;
  /** Fixed local timestamp so every recording session starts identically. */
  capturedAt: string;
  tags: string[];
  derivedText?: string;
  protectedReason?: string;
  /** Synthetic demo illustration, not a real photograph (owner decision 2026-11-30). */
  originalRef?: string;
  thumbnail?: string;
}

/**
 * Demo seed v2026-11-28 (owner spec §2, option B), amended 2026-11-30. Fixed
 * dates and times, one role per capture, 10 records total. The two photo
 * captures reuse the synthetic `public/demo/*.svg` illustrations as their
 * original/thumbnail because image generation is unavailable; they are
 * illustrations, not real photographs. Text evidence is kept alongside them.
 */
export const SEED_ITEMS: SeedItem[] = [
  {
    id: 'cap_lunch_receipt',
    type: 'note',
    summary: 'Lunch receipt, restaurant A — total 256,000 VND',
    entities: ['256000 VND', 'lunch', 'restaurant', 'receipt', 'hoa don'],
    expiryDate: null,
    language: 'vi',
    capturedAt: '2026-11-17T12:32:00',
    tags: ['lunch', 'receipt', 'restaurant'],
    derivedText: 'Hoa don bua trua. Tong cong 256,000 VND. VAT 7%.',
  },
  {
    id: 'cap_lunch_receipt_b',
    type: 'note',
    summary: 'Lunch receipt, restaurant B — total 189,000 VND',
    entities: ['189000 VND', 'lunch', 'restaurant', 'receipt', 'hoa don'],
    expiryDate: null,
    language: 'vi',
    capturedAt: '2026-11-16T12:48:00',
    tags: ['lunch', 'receipt', 'restaurant'],
    derivedText: 'Hoa don bua trua. Tong cong 189,000 VND. Com ga va goi cuon.',
  },
  {
    id: 'cap_menu',
    type: 'note',
    summary: 'Train-street cafe menu — chicken soup 30K, spring rolls 60K',
    entities: ['menu', 'cafe', 'chicken soup 30K', 'spring roll 60K', 'prices'],
    expiryDate: null,
    language: 'en',
    capturedAt: '2026-11-15T15:15:00',
    tags: ['cafe', 'menu'],
    derivedText: 'Chicken soup 30K. Spring roll 60K. Egg coffee 45K.',
  },
  {
    id: 'cap_menu_dup',
    type: 'note',
    summary: 'Train-street cafe menu — chicken soup 30K, spring rolls 60K',
    entities: ['menu', 'cafe', 'chicken soup 30K', 'spring roll 60K', 'prices'],
    expiryDate: null,
    language: 'en',
    capturedAt: '2026-11-15T15:16:00',
    tags: ['cafe', 'menu'],
    derivedText: 'Chicken soup 30K. Spring roll 60K. Egg coffee 45K.',
  },
  {
    id: 'cap_medicine_memo',
    type: 'voice',
    summary: 'Voice reminder: take medicine for mum',
    entities: ['medicine', 'thuoc', 'mum', 'me', 'pharmacy', 'reminder'],
    expiryDate: null,
    language: 'en',
    capturedAt: '2026-11-16T08:05:00',
    tags: ['medicine', 'reminder'],
    derivedText: 'Remember to take medicine for mum. The blue box, after breakfast.',
  },
  {
    id: 'cap_wifi_note',
    type: 'note',
    summary: 'Cafe wifi password: songhong2024',
    entities: ['wifi', 'password', 'mat khau', 'songhong2024', 'cafe'],
    expiryDate: null,
    language: 'en',
    capturedAt: '2026-11-16T16:20:00',
    tags: ['wifi', 'cafe'],
    derivedText: 'Cafe wifi, 2nd floor. Password: songhong2024.',
  },
  {
    id: 'cap_plate_note',
    type: 'note',
    summary: 'Parking plate: 51F-842.17',
    entities: ['plate', 'bien so', '51F-842.17', 'parking', 'car'],
    expiryDate: null,
    language: 'en',
    capturedAt: '2026-11-14T18:40:00',
    tags: ['parking', 'plate'],
    derivedText: 'Car plate in car park B: 51F-842.17. Return by Friday.',
  },
  {
    id: 'cap_walk_idea',
    type: 'voice',
    summary: 'Idea from a walk (0:42)',
    entities: ['idea', 'y tuong', 'walk', 'memo'],
    expiryDate: null,
    language: 'en',
    capturedAt: '2026-11-13T19:30:00',
    tags: ['idea'],
    derivedText: 'An idea on a walk 0:42 — record the thought before it disappears.',
  },
  {
    id: 'cap_medicine_box',
    type: 'photo',
    originalRef: '/demo/medicine-box.svg',
    thumbnail: '/demo/medicine-box.svg',
    summary: "Mum's medicine box — expiry 03/2027",
    entities: ['medicine', 'thuoc', 'mum', 'me', 'expiry', '03/2027', 'pharmacy'],
    expiryDate: '2027-03',
    language: 'vi',
    capturedAt: '2026-11-12T09:12:00',
    tags: ['medicine', 'expiry'],
    derivedText: 'Exp: 03/2027. Batch VN-992. Paracetamol 500mg. Uong sau bua toi.',
    protectedReason: 'Health information about medicine; protected from auto-proposals.',
  },
  {
    id: 'cap_otp_shot',
    type: 'photo',
    originalRef: '/demo/otp-shot.svg',
    thumbnail: '/demo/otp-shot.svg',
    summary: 'Screenshot of an expired OTP code',
    entities: ['otp', 'code', 'expired', '10 Nov', 'screenshot'],
    expiryDate: '2026-11-10',
    language: 'en',
    capturedAt: '2026-11-10T10:24:00',
    tags: ['otp', 'expired'],
    derivedText: 'Your verification code has expired. The code is intentionally hidden in demo data.',
  },
];

export async function seedDemoCaptures(explicitDemo = false, force = false): Promise<void> {
  const existing = await getCaptures(DEMO_UID);
  if ((!SEED_DEMO && !explicitDemo) || (!force && existing.length > 0)) return;
  for (const item of SEED_ITEMS) {
    const searchable = [item.summary, ...item.entities, item.derivedText || ''].join(' ');
    const capture: CaptureRecord = {
      id: item.id,
      type: item.type,
      capturedAt: item.capturedAt,
      summary: item.summary,
      entities: item.entities,
      expiryDate: item.expiryDate,
      tags: item.tags,
      language: item.language,
      inferenceSource: 'SIMULATED',
      retentionState: item.protectedReason ? 'protected' : 'active',
      derivedText: item.derivedText,
      originalRef: item.originalRef,
      thumbnail: item.thumbnail,
      embedding: await embed(searchable),
      protectedReason: item.protectedReason,
      demo: true,
      ownerUid: DEMO_UID,
    };
    await saveCapture(capture);
  }
}
