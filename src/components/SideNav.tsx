import { Cloud, Fingerprint } from 'lucide-react';
import type { AuthSession, Language, Tab } from '../types';
import type { DateFilter, TypeFilter } from '../lib/dateFilter';
import { t } from '../lib/i18n';
import { formatBytes, useStorageEstimate } from '../lib/storage';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import type { TagOption } from '../lib/tagOptions';
import { NAV_ITEMS } from './BottomNav';
import AccountMenu from './AccountMenu';
import TagRail from './TagRail';
import FilterRail from './FilterRail';

interface Props {
  active: Tab;
  onChange: (tab: Tab) => void;
  onBrandClick?: () => void;
  language: Language;
  reviewCount: number;
  memoriesCount: number;
  trashCount?: number;
  session: AuthSession;
  onSignOut: () => Promise<void> | void;
  onDeleteAccount: () => Promise<void> | void;
  onResetDemo?: () => Promise<void> | void;
  technical?: boolean;
  onToggleTechnical?: () => void;
  cloudExtract?: boolean;
  onToggleCloudExtract?: () => void;
  tags?: TagOption[];
  activeTags?: string[];
  onToggleTag?: (tag: string | null) => void;
  untaggedCount?: number;
  showUntagged?: boolean;
  suggestionCount?: number;
  onReviewSuggestions?: () => void;
  onRefreshSuggestions?: () => void;
  typeFilter?: TypeFilter;
  onTypeFilterChange?: (value: TypeFilter) => void;
  dateFilter?: DateFilter;
  onDateFilterChange?: (value: DateFilter) => void;
  groupByTag?: boolean;
  onGroupByTagChange?: (next: boolean) => void;
  typeCounts?: Record<TypeFilter, number>;
}

export default function SideNav({
  active,
  onChange,
  onBrandClick,
  language,
  reviewCount,
  memoriesCount,
  trashCount = 0,
  session,
  onSignOut,
  onDeleteAccount,
  onResetDemo,
  technical = false,
  onToggleTechnical,
  cloudExtract = false,
  onToggleCloudExtract,
  tags = [],
  activeTags = [],
  onToggleTag,
  untaggedCount = 0,
  showUntagged = false,
  suggestionCount = 0,
  onReviewSuggestions,
  onRefreshSuggestions,
  typeFilter = 'all',
  onTypeFilterChange,
  dateFilter = 'all',
  onDateFilterChange,
  groupByTag = false,
  onGroupByTagChange,
  typeCounts,
}: Props) {
  const online = useOnlineStatus();
  const storageUsage = useStorageEstimate();

  return (
    <nav
      aria-label={t(language, 'ariaMainNav')}
      className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line bg-canvas px-3 py-5 md:flex"
    >
      <button
        type="button"
        onClick={onBrandClick}
        aria-label={t(language, 'appName')}
        className="mb-6 flex min-h-11 items-center gap-2 rounded-xl px-2 text-left hover:bg-surface2"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-accent text-white">
          <Fingerprint size={18} />
        </span>
        <span className="block text-md font-black tracking-tight">{t(language, 'appName')}</span>
      </button>

      {NAV_ITEMS.map(({ id, icon: Icon, key }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-md font-semibold ${
              isActive ? 'bg-accent-soft text-accent' : 'text-ink2 hover:bg-surface2'
            }`}
          >
            <Icon size={18} strokeWidth={isActive ? 2.6 : 2} />
            <span className="flex-1 text-left">{t(language, key)}</span>
            {id === 'memories' && memoriesCount > 0 && (
              <span className="rounded-full bg-surface2 px-2 text-xs font-bold text-ink2">
                {memoriesCount}
              </span>
            )}
            {id === 'forget' && reviewCount > 0 && (
              <span className="rounded-full bg-accent px-2 text-xs font-bold text-white">
                {reviewCount}
              </span>
            )}
            {id === 'trash' && trashCount > 0 && (
              <span className="rounded-full bg-surface2 px-2 text-xs font-bold text-ink2">
                {trashCount}
              </span>
            )}
          </button>
        );
      })}

      {/* Tag rail: desktop-only, and only where the shared activeTags scope
          means something (Memories filters, Ask scopes answers). */}
      {onToggleTag && (active === 'memories' || active === 'ask') && (tags.length > 0 || showUntagged) && (
        <div className="mt-4 flex flex-col">
          <TagRail
            language={language}
            tags={tags}
            activeTags={activeTags}
            onToggleTag={onToggleTag}
            showUntagged={showUntagged}
            untaggedCount={untaggedCount}
            suggestionCount={suggestionCount}
            onReviewSuggestions={onReviewSuggestions}
            onRefreshSuggestions={onRefreshSuggestions}
          />
        </div>
      )}

      {/* Filters are a Memories-only axis; Ask scopes by tag, Forget/Trash
          have no browse filters. */}
      {active === 'memories' && onTypeFilterChange && onDateFilterChange && onGroupByTagChange && typeCounts && (
        <div className="mt-4 border-t border-line pt-3">
          <FilterRail
            language={language}
            typeFilter={typeFilter}
            onTypeFilterChange={onTypeFilterChange}
            dateFilter={dateFilter}
            onDateFilterChange={onDateFilterChange}
            groupByTag={groupByTag}
            onGroupByTagChange={onGroupByTagChange}
            typeCounts={typeCounts}
          />
        </div>
      )}

      <div className="mt-auto space-y-2 pt-4">
        <div className="rounded-xl border border-line bg-bg px-3 py-2">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${online ? 'bg-teal' : 'bg-gold'}`} />
            <span className="truncate text-xs font-bold text-ink2">
              {t(language, online ? 'onlineLive' : 'offlineLive')}
            </span>
          </div>
          {cloudExtract && (
            <div className="mt-1 flex items-center gap-1.5 text-gold" title={t(language, 'cloudExtractOn')}>
              <Cloud size={11} className="shrink-0" />
              <span className="truncate text-xxs font-bold">{t(language, 'cloudExtractOnShort')}</span>
            </div>
          )}
          {technical && storageUsage !== null && (
            <p className="mt-1 truncate text-xxs text-ink3">
              {formatBytes(storageUsage)} {t(language, 'localStorage')}
            </p>
          )}
        </div>
        <AccountMenu
          session={session}
          language={language}
          onSignOut={onSignOut}
          onDeleteAccount={onDeleteAccount}
          onResetDemo={onResetDemo}
          variant="card"
          technical={technical}
          onToggleTechnical={onToggleTechnical}
          cloudExtract={cloudExtract}
          onToggleCloudExtract={onToggleCloudExtract}
        />
      </div>
    </nav>
  );
}
