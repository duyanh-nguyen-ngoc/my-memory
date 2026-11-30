/** Shared presentation helpers/constants used across the UI screens. */
import type { CaptureRecord, CaptureType, Language } from '../types';
import type { DateFilter, TypeFilter } from './dateFilter';
import { t } from './i18n';

/** Singular capture-type labels, plus the "all" filter value. */
export function typeLabel(language: Language, type: CaptureType | TypeFilter): string {
  const key =
    type === 'all'
      ? 'allMemoriesCount'
      : type === 'photo'
        ? 'photo'
        : type === 'voice'
          ? 'voice'
          : 'noteType';
  return t(language, key);
}

/** Plural capture-type labels for cited-source counts ("2 Notes", not "2 Note"). */
export function pluralTypeLabel(language: Language, type: CaptureType | TypeFilter, count: number): string {
  if (count <= 1 || type === 'all') return typeLabel(language, type);
  const key = type === 'photo' ? 'sourcePhotos' : type === 'voice' ? 'sourceVoices' : 'sourceNotes';
  return t(language, key);
}

/** Count-aware labels for tag groups, collection tiles and tag-chip aria text. */
export function groupEntryCountLabel(language: Language, count: number): string {
  return t(language, count === 1 ? 'groupEntryOne' : 'groupEntries', { n: count });
}

export function tagFilterCountLabel(language: Language, count: number): string {
  return t(language, count === 1 ? 'tagFilterCountOne' : 'tagFilterCount', { n: count });
}

export function untaggedHintLabel(language: Language, count: number): string {
  return t(language, count === 1 ? 'untaggedHintOne' : 'untaggedHint', { n: count });
}

/** Warm archival tokens for type placeholders and badges. */
export const TYPE_STYLE: Record<CaptureType, string> = {
  photo: 'bg-accent-soft text-accent',
  voice: 'bg-teal-soft text-teal',
  note: 'bg-gold-soft text-gold',
};

/** Whole days left in the recoverable trash window, clamped at zero. */
export function daysLeft(capture: CaptureRecord, fallbackDays: number): number {
  if (!capture.purgeAt) return fallbackDays;
  const diff = new Date(capture.purgeAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86_400_000));
}

/** Date filter options shared by the Memories controls and the desktop rail. */
export const DATE_OPTIONS: {
  value: DateFilter;
  key: 'anyTime' | 'thisWeek' | 'thisMonth' | 'thisYear' | 'older';
}[] = [
  { value: 'all', key: 'anyTime' },
  { value: 'week', key: 'thisWeek' },
  { value: 'month', key: 'thisMonth' },
  { value: 'year', key: 'thisYear' },
  { value: 'older', key: 'older' },
];
