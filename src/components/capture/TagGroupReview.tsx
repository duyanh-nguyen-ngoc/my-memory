import { useRef } from 'react';
import { Check, Pencil, Sparkles, X } from 'lucide-react';
import type { CaptureRecord, Language, TagGroupProposal } from '../../types';
import { t } from '../../lib/i18n';
import { thumbnailFor } from '../../lib/thumbnails';
import { useDialog } from '../../lib/useDialog';

interface Props {
  language: Language;
  groups: TagGroupProposal[];
  captures: CaptureRecord[];
  selections: Record<string, string[]>;
  onSelectionsChange: (next: Record<string, string[]>) => void;
  renamingId: string | null;
  renameValue: string;
  onRenamingChange: (id: string | null, value?: string) => void;
  technical?: boolean;
  onAccept: (group: TagGroupProposal, selectedIds: string[]) => void;
  onDismiss: (group: TagGroupProposal) => void;
  onRename: (group: TagGroupProposal, label: string) => void;
  onClose: () => void;
}

/** Tag suggestions stay proposals until an explicit Accept (never auto-written). */
export default function TagGroupReview({
  language, groups, captures, selections, onSelectionsChange,
  renamingId, renameValue, onRenamingChange, technical = false,
  onAccept, onDismiss, onRename, onClose,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, true, onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t(language, 'groupsTitle')}
        className="animate-sheet flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-3xl border border-line bg-canvas p-4 shadow-xl outline-none sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2">
          <h2 className="flex items-center gap-1.5 text-lg font-bold">
            <Sparkles size={14} className="text-accent" /> {t(language, 'groupsTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'cancel')}
            className="grid min-h-11 min-w-11 place-items-center rounded-full text-ink3 hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>
        <div className="space-y-2.5 overflow-y-auto pr-0.5">
          {groups.map((group) => {
            const members = group.captureIds
              .map((id) => captures.find((c) => c.id === id))
              .filter((c): c is CaptureRecord => Boolean(c));
            if (members.length < 2) return null;
            const selectedIds = selections[group.id] ?? members.map((m) => m.id);
            const isRenaming = renamingId === group.id;
            const commitSuggestedRename = () => {
              const next = renameValue.trim().replace(/^#+/, '');
              onRenamingChange(null);
              if (next && next !== group.label) onRename(group, next);
            };
            return (
              <div key={group.id} className="rounded-xl border border-line bg-surface2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles size={13} className="text-accent" />
                    {isRenaming ? (
                      <input
                        value={renameValue}
                        onChange={(event) => onRenamingChange(group.id, event.target.value)}
                        onKeyDown={(event) => { if (event.key === 'Enter') commitSuggestedRename(); }}
                        onBlur={commitSuggestedRename}
                        aria-label={t(language, 'renameGroup')}
                        className="min-h-11 w-36 rounded-lg border border-accent bg-canvas px-2 py-0.5 text-base font-bold outline-none"
                      />
                    ) : (
                      <span className="rounded-full border border-dashed border-accent bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent">
                        #{group.label}
                      </span>
                    )}
                  </div>
                  {technical && (
                    <span className="text-xs font-semibold text-ink3">
                      {t(language, 'match')} {group.meanSimilarity.toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {members.map((member) => {
                    const checked = selectedIds.includes(member.id);
                    return (
                      <label key={member.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? selectedIds.filter((id) => id !== member.id)
                              : [...selectedIds, member.id];
                            onSelectionsChange({ ...selections, [group.id]: next });
                          }}
                          className="accent-teal"
                        />
                        {member.originalRef && member.type === 'photo' ? (
                          <img src={thumbnailFor(member)} alt="" loading="lazy" decoding="async" className="h-7 w-7 shrink-0 rounded object-cover" />
                        ) : null}
                        <span className="min-w-0 flex-1 truncate font-medium text-ink">{member.summary}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex items-center gap-1.5">
                  {onAccept && (
                    <button
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={() => { onAccept(group, selectedIds); onRenamingChange(null); }}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full bg-teal py-1.5 text-xs font-bold text-white disabled:opacity-40"
                    >
                      <Check size={13} /> {t(language, 'acceptGroup')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isRenaming) onRenamingChange(null);
                      else onRenamingChange(group.id, group.label);
                    }}
                    className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-bold text-ink2"
                  >
                    <Pencil size={12} /> {t(language, 'renameGroup')}
                  </button>
                  {onDismiss && (
                    <button
                      type="button"
                      onClick={() => { onRenamingChange(null); onDismiss(group); }}
                      className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-bold text-ink3 hover:text-ink"
                    >
                      {t(language, 'dismissGroup')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
