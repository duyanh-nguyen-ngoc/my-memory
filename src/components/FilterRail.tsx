import { Tag } from 'lucide-react';
import type { Language } from '../types';
import type { DateFilter, TypeFilter } from '../lib/dateFilter';
import { t } from '../lib/i18n';

interface Props {
  language: Language;
  typeFilter: TypeFilter;
  onTypeFilterChange: (value: TypeFilter) => void;
  dateFilter: DateFilter;
  onDateFilterChange: (value: DateFilter) => void;
  groupByTag: boolean;
  onGroupByTagChange: (next: boolean) => void;
  typeCounts: Record<TypeFilter, number>;
}

const TYPE_OPTIONS: { value: TypeFilter; key: 'allMemoriesCount' | 'photosCount' | 'voiceCount' | 'notesCount' }[] = [
  { value: 'all', key: 'allMemoriesCount' },
  { value: 'photo', key: 'photosCount' },
  { value: 'voice', key: 'voiceCount' },
  { value: 'note', key: 'notesCount' },
];

const DATE_OPTIONS: { value: DateFilter; key: 'anyTime' | 'thisWeek' | 'thisMonth' | 'thisYear' | 'older' }[] = [
  { value: 'all', key: 'anyTime' },
  { value: 'week', key: 'thisWeek' },
  { value: 'month', key: 'thisMonth' },
  { value: 'year', key: 'thisYear' },
  { value: 'older', key: 'older' },
];

/** Vertical type/date/group-by-tag controls for the desktop SideNav (Memories only). */
export default function FilterRail({
  language,
  typeFilter,
  onTypeFilterChange,
  dateFilter,
  onDateFilterChange,
  groupByTag,
  onGroupByTagChange,
  typeCounts,
}: Props) {
  const rowClass = (selected: boolean) =>
    `flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-[13px] font-semibold transition-colors ${
      selected ? 'bg-teal-soft text-teal' : 'text-ink2 hover:bg-surface2'
    }`;

  const countBadge = (count: number | undefined, selected: boolean) =>
    count !== undefined ? (
      <span
        aria-hidden="true"
        className={`ml-auto rounded-full px-1.5 text-[11px] font-bold ${
          selected ? 'bg-teal/15 text-teal' : 'bg-surface2 text-ink2'
        }`}
      >
        {count}
      </span>
    ) : null;

  return (
    <section aria-label={t(language, 'filtersSection')} className="space-y-0.5">
      <h2 className="px-3 pb-0.5 text-[11px] font-bold uppercase tracking-wide text-ink3">
        {t(language, 'filtersSection')}
      </h2>
      {TYPE_OPTIONS.map(({ value, key }) => {
        const selected = typeFilter === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onTypeFilterChange(value)}
            aria-pressed={selected}
            className={rowClass(selected)}
          >
            <span className="truncate">{t(language, key)}</span>
            {countBadge(typeCounts[value], selected)}
          </button>
        );
      })}

      <div className="my-1 border-t border-line" />

      {DATE_OPTIONS.map(({ value, key }) => {
        const selected = dateFilter === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onDateFilterChange(value)}
            aria-pressed={selected}
            className={rowClass(selected)}
          >
            <span className="truncate">{t(language, key)}</span>
          </button>
        );
      })}

      <div className="my-1 border-t border-line" />

      <button
        type="button"
        onClick={() => onGroupByTagChange(!groupByTag)}
        aria-pressed={groupByTag}
        className={rowClass(groupByTag)}
      >
        <Tag size={13} className="shrink-0" />
        <span className="truncate">{t(language, 'groupByTag')}</span>
      </button>
    </section>
  );
}
