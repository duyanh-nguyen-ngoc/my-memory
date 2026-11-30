import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import type { Language } from '../types';
import { t } from '../lib/i18n';
import { UNTAGGED_VALUE, type TagOption } from '../lib/tagOptions';
import { useTagFilterList } from '../lib/tagFilterList';
import { tagFilterCountLabel } from '../lib/uiFormat';

interface Props {
  language: Language;
  tags: TagOption[];
  activeTags: string[];
  onSelect: (tag: string | null) => void;
  showUntagged?: boolean;
  untaggedValue?: string;
  untaggedCount?: number;
  collapsedCount?: number;
  searchThreshold?: number;
}

export default function TagFilterBar({
  language,
  tags,
  activeTags,
  onSelect,
  showUntagged = false,
  untaggedValue = UNTAGGED_VALUE,
  untaggedCount,
  collapsedCount = 5,
  searchThreshold = 12,
}: Props) {
  const {
    query, setQuery, expanded, setExpanded, sorted, matching, visible,
    hiddenCount, showSearch, showUntaggedChip, untaggedLabel, noneSelected, untaggedSelected,
  } = useTagFilterList({
    tags, activeTags, untaggedValue, language, collapsedCount, searchThreshold, showUntagged,
  });

  const chipClass = (selected: boolean) =>
    `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
      selected ? 'border-teal bg-teal text-white' : 'border-line bg-canvas text-ink2 hover:border-teal'
    }`;

  const countBadge = (count?: number, selected = false) =>
    count !== undefined ? (
      <span
        aria-hidden="true"
        className={`rounded-full px-1.5 text-xs font-bold ${selected ? 'bg-white/20 text-white' : 'bg-surface2 text-ink2'}`}
      >
        {count}
      </span>
    ) : null;

  return (
    <div className="space-y-2">
      {expanded && showSearch && (
        <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3">
          <Search size={14} className="shrink-0 text-ink3" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(language, 'tagFilterSearch')}
            aria-label={t(language, 'tagFilterSearch')}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink3"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelect(null)}
          aria-pressed={noneSelected}
          className={chipClass(noneSelected)}
        >
          {t(language, 'allTags')}
        </button>

        {visible.map(({ tag, count }) => {
          const selected = activeTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onSelect(tag)}
              aria-pressed={selected}
              aria-label={count !== undefined ? `#${tag} — ${tagFilterCountLabel(language, count)}` : `#${tag}`}
              className={chipClass(selected)}
            >
              #{tag}
              {countBadge(count, selected)}
            </button>
          );
        })}

        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-expanded={false}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-bold text-accent"
          >
            {t(language, 'tagFilterMore', { n: hiddenCount })} <ChevronDown size={12} />
          </button>
        )}

        {showUntaggedChip && (
          <button
            type="button"
            onClick={() => onSelect(untaggedValue)}
            aria-pressed={untaggedSelected}
            aria-label={
              untaggedCount !== undefined
                ? `${untaggedLabel} — ${tagFilterCountLabel(language, untaggedCount)}`
                : untaggedLabel
            }
            className={chipClass(untaggedSelected)}
          >
            {untaggedLabel}
            {countBadge(untaggedCount, untaggedSelected)}
          </button>
        )}

        {expanded && sorted.length > collapsedCount && (
          <button
            type="button"
            onClick={() => { setExpanded(false); setQuery(''); }}
            aria-expanded
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-line bg-canvas px-3 py-1 text-xs font-bold text-ink2"
          >
            {t(language, 'tagFilterLess')} <ChevronUp size={12} />
          </button>
        )}

        {query && matching.length === 0 && (
          <span className="text-xs text-ink2">{t(language, 'tagFilterNoMatches')}</span>
        )}
      </div>
    </div>
  );
}
