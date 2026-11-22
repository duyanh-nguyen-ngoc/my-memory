import type { CaptureRecord } from '../types';
import { normalize } from './embeddings';

export interface TagOption {
  tag: string;
  count?: number;
}

export const UNTAGGED_VALUE = '__untagged__';

/** Most-used tags first; alphabetical tie-break; selected tags always pinned. */
export function sortTagOptions(
  options: TagOption[],
  activeTags: string[] | string | null,
  untaggedValue: string = UNTAGGED_VALUE,
  locale = 'en',
): TagOption[] {
  const sorted = [...options].sort((a, b) => {
    const byCount = (b.count ?? 0) - (a.count ?? 0);
    if (byCount !== 0) return byCount;
    return a.tag.localeCompare(b.tag, locale, { sensitivity: 'base' });
  });
  const selectedList = Array.isArray(activeTags)
    ? activeTags.filter((tag) => tag && tag !== untaggedValue)
    : activeTags && activeTags !== untaggedValue
      ? [activeTags]
      : [];
  if (!selectedList.length) return sorted;
  const selectedSet = new Set(selectedList);
  const pinned: TagOption[] = [];
  const rest: TagOption[] = [];
  for (const option of sorted) {
    if (selectedSet.has(option.tag)) pinned.push(option);
    else rest.push(option);
  }
  return [...pinned, ...rest];
}

/**
 * Toggle a tag inside a multi-tag selection list.
 * `null` clears all; `untaggedValue` is mutually exclusive with named tags.
 */
export function toggleTagSelection(
  current: string[],
  tag: string | null,
  untaggedValue: string = UNTAGGED_VALUE,
): string[] {
  if (tag === null) return [];
  if (tag === untaggedValue) {
    return current.includes(untaggedValue) ? [] : [untaggedValue];
  }
  const withoutUntagged = current.filter((item) => item !== untaggedValue);
  return withoutUntagged.includes(tag)
    ? withoutUntagged.filter((item) => item !== tag)
    : [...withoutUntagged, tag];
}

/** Filter captures by selected tags (OR match across named tags; Untagged matches tagless captures). */
export function filterByTags(
  captures: CaptureRecord[],
  activeTags: string[],
  untaggedValue: string = UNTAGGED_VALUE,
): CaptureRecord[] {
  if (!activeTags.length) return captures;
  if (activeTags.includes(untaggedValue)) {
    return captures.filter((c) => !(c.tags || []).length);
  }
  const normSet = new Set(activeTags.map((tag) => normalize(tag)));
  return captures.filter((c) => (c.tags || []).some((tag) => normSet.has(normalize(tag))));
}
