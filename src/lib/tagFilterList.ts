import { useMemo, useState } from 'react';
import type { Language } from '../types';
import { t } from './i18n';
import { sortTagOptions, type TagOption } from './tagOptions';

interface Options {
  tags: TagOption[];
  activeTags: string[];
  untaggedValue: string;
  language: Language;
  collapsedCount: number;
  searchThreshold: number;
  showUntagged: boolean;
}

/** Shared sort / collapse / search behaviour for the desktop tag rail and the
 * mobile tag bar. Layout and styling stay with each surface. */
export function useTagFilterList({
  tags, activeTags, untaggedValue, language, collapsedCount, searchThreshold, showUntagged,
}: Options) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const trimmed = query.trim().toLocaleLowerCase();
  const sorted = useMemo(
    () => sortTagOptions(tags, activeTags, untaggedValue, language === 'vi' ? 'vi' : 'en'),
    [tags, activeTags, untaggedValue, language],
  );
  const matching = trimmed
    ? sorted.filter((option) => option.tag.toLocaleLowerCase().includes(trimmed))
    : sorted;
  const collapsed = !expanded && !trimmed;
  const visible = collapsed ? matching.slice(0, collapsedCount) : matching;
  const hiddenCount = collapsed ? sorted.length - visible.length : 0;
  const untaggedLabel = t(language, 'untagged');
  const showUntaggedChip =
    showUntagged && (!trimmed || untaggedLabel.toLocaleLowerCase().includes(trimmed));

  return {
    query,
    setQuery,
    trimmed,
    expanded,
    setExpanded,
    sorted,
    matching,
    visible,
    hiddenCount,
    showSearch: tags.length >= searchThreshold,
    showUntaggedChip,
    untaggedLabel,
    noneSelected: activeTags.length === 0,
    untaggedSelected: activeTags.includes(untaggedValue),
  };
}
