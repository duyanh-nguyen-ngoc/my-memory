import { ChevronDown, ChevronUp, RefreshCw, Search, Sparkles } from 'lucide-react';
import type { Language } from '../types';
import { t } from '../lib/i18n';
import { UNTAGGED_VALUE, type TagOption } from '../lib/tagOptions';
import { useTagFilterList } from '../lib/tagFilterList';
import { tagFilterCountLabel } from '../lib/uiFormat';

interface Props {
  language: Language;
  tags: TagOption[];
  activeTags: string[];
  onToggleTag: (tag: string | null) => void;
  showUntagged?: boolean;
  untaggedCount?: number;
  collapsedCount?: number;
  searchThreshold?: number;
  suggestionCount?: number;
  onReviewSuggestions?: () => void;
  onRefreshSuggestions?: () => void;
}

/**
 * Vertical tag list for the desktop SideNav (md+, Memories/Ask only).
 * Shares `sortTagOptions` / `toggleTagSelection` semantics with the mobile
 * `TagFilterBar`: All and Untagged stay visible, selected tags are pinned,
 * long lists collapse behind "+N more" with a search field for large sets.
 * Lists accepted `tags` only — suggested tags stay proposal-only.
 */
export default function TagRail({
  language,
  tags,
  activeTags,
  onToggleTag,
  showUntagged = false,
  untaggedCount,
  collapsedCount = 6,
  searchThreshold = 12,
  suggestionCount = 0,
  onReviewSuggestions,
  onRefreshSuggestions,
}: Props) {
  const {
    query, setQuery, trimmed, expanded, setExpanded, sorted, matching, visible,
    hiddenCount, showSearch, showUntaggedChip, untaggedLabel, noneSelected, untaggedSelected,
  } = useTagFilterList({
    tags, activeTags, untaggedValue: UNTAGGED_VALUE, language,
    collapsedCount, searchThreshold, showUntagged,
  });

  const rowClass = (selected: boolean) =>
    `flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-md font-semibold transition-colors ${
      selected ? 'bg-teal-soft text-teal' : 'text-ink2 hover:bg-surface2'
    }`;

  const countBadge = (count: number | undefined, selected: boolean) =>
    count !== undefined ? (
      <span
        aria-hidden="true"
        className={`ml-auto rounded-full px-1.5 text-xs font-bold ${
          selected ? 'bg-teal/15 text-teal' : 'bg-surface2 text-ink2'
        }`}
      >
        {count}
      </span>
    ) : null;

  return (
    <section aria-label={t(language, 'tagsSection')} className="flex flex-col">
      <div className="flex items-center justify-between gap-1 px-3 pb-1">
        <h2 className="text-xs font-bold uppercase tracking-wide text-ink3">{t(language, 'tagsSection')}</h2>
        {activeTags.length > 0 && (
          <button
            type="button"
            onClick={() => onToggleTag(null)}
            className="min-h-11 rounded-full px-2 text-xs font-bold text-accent hover:bg-accent-soft"
          >
            {t(language, 'clearAll')}
          </button>
        )}
      </div>

      {suggestionCount > 0 && (
        <div className="flex items-center gap-1 px-3 pb-1">
          {onReviewSuggestions && (
            <button
              type="button"
              onClick={onReviewSuggestions}
              className="inline-flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-xl bg-accent-soft px-2 text-left text-xs font-bold text-accent"
            >
              <Sparkles size={12} className="shrink-0" />
              <span className="truncate">{t(language, 'suggestedTagsPill', { n: suggestionCount })}</span>
            </button>
          )}
          {onRefreshSuggestions && (
            <button
              type="button"
              onClick={onRefreshSuggestions}
              aria-label={t(language, 'refreshGroups')}
              className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-xl border border-line bg-canvas text-ink2"
            >
              <RefreshCw size={12} />
            </button>
          )}
        </div>
      )}

      {showSearch && (
        <div className="mb-1 flex items-center gap-2 rounded-xl border border-line bg-bg px-2.5">
          <Search size={13} className="shrink-0 text-ink3" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(language, 'tagFilterSearch')}
            aria-label={t(language, 'tagFilterSearch')}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink3"
          />
        </div>
      )}

      <div className="max-h-72 overflow-y-auto pr-0.5">
        <ul className="space-y-0.5">
          <li>
            <button type="button" onClick={() => onToggleTag(null)} aria-pressed={noneSelected} className={rowClass(noneSelected)}>
              {t(language, 'allTags')}
            </button>
          </li>
          {showUntaggedChip && (
            <li>
              <button
                type="button"
                onClick={() => onToggleTag(UNTAGGED_VALUE)}
                aria-pressed={untaggedSelected}
                aria-label={
                  untaggedCount !== undefined
                    ? `${untaggedLabel} — ${tagFilterCountLabel(language, untaggedCount)}`
                    : untaggedLabel
                }
                className={rowClass(untaggedSelected)}
              >
                <span className="truncate">{untaggedLabel}</span>
                {countBadge(untaggedCount, untaggedSelected)}
              </button>
            </li>
          )}
          {visible.map(({ tag, count }) => {
            const selected = activeTags.includes(tag);
            return (
              <li key={tag}>
                <button
                  type="button"
                  onClick={() => onToggleTag(tag)}
                  aria-pressed={selected}
                  aria-label={count !== undefined ? `#${tag} — ${tagFilterCountLabel(language, count)}` : `#${tag}`}
                  className={rowClass(selected)}
                >
                  <span className="truncate">#{tag}</span>
                  {countBadge(count, selected)}
                </button>
              </li>
            );
          })}
        </ul>

        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-expanded={false}
            className="mt-0.5 flex min-h-11 w-full items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-accent hover:bg-accent-soft"
          >
            {t(language, 'tagFilterMore', { n: hiddenCount })} <ChevronDown size={12} />
          </button>
        )}

        {expanded && !trimmed && sorted.length > collapsedCount && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-expanded
            className="mt-0.5 flex min-h-11 w-full items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-ink2 hover:bg-surface2"
          >
            {t(language, 'tagFilterLess')} <ChevronUp size={12} />
          </button>
        )}

        {trimmed && matching.length === 0 && !showUntaggedChip && (
          <p className="px-3 py-2 text-xs text-ink3">{t(language, 'tagFilterNoMatches')}</p>
        )}
      </div>
    </section>
  );
}
