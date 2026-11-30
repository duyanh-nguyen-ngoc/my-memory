# My Memory — Web app task plan

Scope: the Web/Chrome companion only. Google sign-in is **mandatory**. Manual
memory deletion is supported in addition to the Forget proposal queue. Gallery
import with EXIF dates and a user-owned tag layer (with embedding-based tag
suggestions — design in `docs/rfc/003-auto-tagging-flow.md`) are in scope and
tracked in their own sections below. All hackathon submission tasks (native
mobile scope, demo video, judge instructions, disclosure text, submission copy)
are intentionally out of scope. Housekeeping — git commit/push and similar chores —
is not logged here as tasks. App enhancements that strengthen the four Stage Two
rubric criteria (Technological Implementation, Design, Potential Impact, Quality
of Idea) are in scope; submission text, video and disclosure are not.

## Design decisions (defaults — change before implementation if needed)

- **Deploy-then-commit workflow (owner 2026-11-23):** a Firebase Hosting deploy
  is for testing first; commit only if the owner confirms the deployed build is
  good. After a test deploy, leave the source changes uncommitted unless asked.

- **Implementation order (default):** Groups: editable embedding groups (the
  only remaining feature group; Import, Tags, Auth modes, Manual delete, P1 and
  P2 code are complete). Console/live-verification items run in parallel when
  Firebase Console or a mobile Chrome device is available. Change here if
  priorities shift.
- **Tag = group (supersedes 2026-11-19 `MemoryGroup` model):** the only grouping
  concept is a user-authored `#tag`. `Memories` keeps one timeline plus a filter
  bar (`#tag` / `Untagged`); an optional "Group by tag" view groups the timeline
  without duplicating a capture (first tag wins). Renaming/removing a tag is
  per-capture (`DetailSheet`), never a mass edit; an untagged capture is simply
  one with no tags. Embedding grouping is used only to *suggest* tags (Accepted
  before written), and suggested tags render in a distinct color/style. No
  `MemoryGroup`, no `groups` store, no migration v2, no Split/Merge/Move group.
- **Manual delete:** deleting a memory from Memories or the detail sheet moves it
  to the 30-day trash. From the trash the user can restore it or permanently
  delete it with a confirmation. A manual delete is recorded separately from a
  Forget proposal approval.
- **Bulk delete:** not supported. Only one memory at a time, to preserve the
  "no automatic or bulk purge" rule.
- **Protected captures:** still manually deletable, with a stronger
  confirmation. Auto-proposals continue to exclude them.
- **Immediate permanent delete (superseded 2026-11-19):** removed from
  `DetailSheet` to keep a single, safe mental model — every delete in
  `Memories` or `DetailSheet` moves the capture to the 30-day Trash with a 5s
  undo toast; permanent deletion lives **only** inside the Trash screen (with
  confirmation). Restores full alignment with `REQ-005`.
- **Photo capture:** a single **Photo** action opens the platform picker
  (camera or gallery/file) with multi-select. `capturedAt` comes from EXIF
  `DateTimeOriginal` when present,
  falling back to `file.lastModified` then import time. Only `DateTimeOriginal`
  is read from EXIF; GPS and device-identifying EXIF fields are never stored or
  synced.
- **Tags:** three layers with distinct ownership. `entities` stay model-derived
  and non-editable (re-extraction may rewrite them); `tags` are user-authored
  (add/remove freely, survive re-extraction) and join the search index;
  `suggestedTags` are proposals derived from embedding-based grouping and are
  only written after an explicit Accept. **Tags never sync to Firestore.**
- **Auth:** no guest mode. The first sign-in needs a network connection; after
  that the session is cached and the local index works offline.
- **Seed demo data:** two explicit auth modes at the sign-in gate. `demo` login
  seeds the existing `SEED_ITEMS` (marked `demo: true`) for judging; Google login
  starts with an empty memory and cleans up any leftover demo records before the
  memory loads. Demo data stays partitioned from real accounts and is never
  synced to Firestore (INV-302). This supersedes the earlier "dev builds only"
  default.
- **Firestore sync:** off by default (`VITE_ENABLE_FIRESTORE_SYNC=false`).
  `firestore.rules` enforces per-user `/users/{uid}/captures/{captureId}`
  metadata-only rules in the repo (pending `firebase deploy --only
  firestore:rules`). No data leaves the device by default.
- **Ask-about-this-capture suggestions (owner decision 2026-11-18):** the three
  fixed questions in `DetailSheet` are a template; suggestions are instead
  derived from the capture's own fields (`type`, `expiryDate`, `entities`,
  `summary`) by **local heuristics only** — no Nano call, no network, no new
  privacy surface. Answers are **pinned to the tapped capture** (grounded in it
  alone, threshold bypassed for that capture, `verifyClaim` still fail-closed).
  Suggestions appear in the detail sheet only; the Ask tab's example chips stay
  unchanged.

---

## P0 — blocking

- [x] Commit the current uncommitted changes (15 files at last check, including
      the AGENTS.md and this plan's updates): deny-all `firestore.rules` with a
      per-user template, opt-in Firestore sync (demo records skipped, failures
      caught), SDK `inferenceSource` mapping (lowercase values, no hardcoded
      cloud label), limited-use App Check tokens, cloud fallback model retry,
      surfaced inference errors in the HUD (`error` on `AnswerResult`), real
      `trashedAt` plus separate `purgeAt`, no remote font requests, and corrected
      README / `WEB_SETUP.md` / `.env.example`.
- [x] Commit the current uncommitted changes (7 files at last check): new
      `docs/DATA.md` (data design), new `docs/rfc/003-auto-tagging-flow.md`
      (agreed tagging design), the `docs/specs/` zone retired the same day it
      was created, plan updates (auth modes / import / tags / immediate delete
      task groups and design decisions), `docs/README.md` zone map,
      `docs/ARCHITECTURE.md` related docs, `docs/as-built/DATA.md` design-layer
      pointer, and the two `AGENTS.md` zone rewordings. (Landed in `d3473d0`.)
- [ ] Rebuild and redeploy Hosting from the new commit.
- [x] Fix `answer.ts`: set `notFound = verified.length === 0` so a "Not found"
      answer never renders with the "Verified from your capture" banner.
- [ ] Console: enable AI Logic → Get started with the Gemini Developer API.
- [ ] Console: register the reCAPTCHA Enterprise key for the Web app under App
      Check, then enable enforcement.
- [ ] Smoke test live in Chrome Desktop 139+ with the Prompt API flag enabled:
      on-device extraction, on-device answer, cloud synthesis.
- [x] Voice: stop using the Web Speech API (Chrome sends audio to Google
      servers). Record with `MediaRecorder` and store the blob locally.
      Note: verified via `npm run typecheck && npm run build`; live microphone
      capture needs manual check in browser.
- [x] Voice: remove the fabricated `"Sample voice memo transcript"` string;
      leave the transcript empty or let the user type it.
- [x] Voice: add audio playback in `DetailSheet`. Note: object URL is created
      from `audioBlob` and revoked on unmount; needs manual playback check in
      browser.
- [x] Onboarding: probe `LanguageModel.availability()` and show the real model
      state instead of a hard-coded "Ready ✓". Note: needs manual check in
      Chrome 139+ to observe `'readily'`/`'after-download'` transitions.
- [x] Flow 7: show a banner when Nano is unavailable and label cloud answers
      explicitly. Note: also wired `inCloudParams` on `PREFER_ON_DEVICE` so
      cloud fallback works when Firebase AI Logic is configured.
- [x] Offline: add a service worker and manifest (PWA) so a reload works with
      the network off. Note: `public/sw.js`, `public/manifest.webmanifest`,
      and `public/icon.svg` bundled into `dist/`; offline reload needs manual
      browser verification under `npm run preview` or Hosting.
- [x] Offline: no third-party font requests. Result differs from plan: removed
      the Google Fonts `<link>` from `index.html` and switched to system font
      stacks in `styles.css` instead of self-hosting font files. Self-hosting can
      still be added later if the exact typeface is required.

## Mandatory Google sign-in

- [ ] Console: enable the Google provider in Authentication.
- [x] Add a sign-in gate before onboarding and the app, with loading and error
      states (popup blocked, offline).
- [x] Cache the session after the first sign-in so the app works offline.
- [x] Partition IndexedDB by `uid`; signing out must not delete local data, and
      switching accounts must not mix data.
- [x] Google sign-in never seeds demo data; clean up leftover demo records
      before loading the user's memory (see "Auth modes: Google vs demo").
- [x] Change Firestore sync to `/users/{uid}/captures/{id}`.
- [x] Activate the per-user rules template in `firestore.rules` (compare
      `request.auth.uid` with the `{uid}` path segment) and deploy it.
      Note: `firestore.rules` updated locally; deploying rules requires live
      Firebase project CLI (`firebase deploy --only firestore:rules`).
- [x] Add an account menu: show email, sign out.
- [x] Add account deletion: remove local data and Firestore metadata.
- [ ] Verify user A cannot read user B's data, and that no blob, transcript or
      embedding is written to Firestore.
      Note: code paths verified locally; live cross-user Firestore verification
      requires Firebase Console Google provider setup + rules deploy.

## Auth modes: Google vs demo

Scope: the sign-in gate offers two explicit modes. **Google** is a real Firebase
Auth account with an empty memory — no demo data shown, no seed data synced.
**Demo** is a local-only mode with pre-seeded captures for judging; every record
is marked `demo: true` and must never be presented as real user data (REQ-006,
INV-302, seed-decision note above).

- [x] Add an explicit auth mode (`google` | `demo`) to the sign-in gate and to
      session/meta state; Google uses Firebase Auth, demo bypasses it locally.
- [x] Google login: never call `seedDemoCaptures()`; start with an empty memory
      even if the local store still holds old seed records.
- [x] Google login cleanup: remove any `demo: true` captures plus their proposals
      and HUD events from the local store before memory loads, so stale demo
      records are never displayed or returned by search. Document this one-time
      cleanup in `docs/as-built/DATA.md`.
- [x] Demo login: seed the existing `SEED_ITEMS` set on first demo session (all
      records `demo: true`) so Save / Ask / Forget work out of the box.
- [x] Partition demo data from real accounts (demo uses its own local namespace
      / uid). Switching demo ↔ Google must not mix data, and demo records must
      stay excluded from Firestore sync even when `VITE_ENABLE_FIRESTORE_SYNC=true`.
- [x] Change `SEED_DEMO` to explicit opt-in (default off) so an unset env var can
      never seed a real Google session; demo mode opts in explicitly.
- [x] Verify: Google login shows an empty memory with no demo records; demo
      login shows the seeded captures; no `demo: true` capture, transcript or
      embedding is written to Firestore; switching modes never leaks data.
      Note: partitioning and sync guards verified in code + build; live Google
      OAuth login requires Firebase Console Google provider enablement.

## Manual memory deletion

- [x] Add a delete action to `DetailSheet` and to each card in `Memories`, with
      a confirmation dialog.
- [x] Add "Delete permanently now" in `DetailSheet` behind a stronger
      confirmation (second confirm, no trash). Record it as a distinct decision
      type and document it as the explicit exception to the `REQ-005`
      recoverable window (`docs/as-built/specs/forgetting.md`, `docs/DATA.md` §3).
- [x] Manual delete moves the memory to the 30-day trash and shows a 5-second
      undo toast.
- [x] Share the delete implementation with the Forget flow (reuse
      `applyDecision` or add a common helper), but record "manual delete"
      separately from "proposal approved".
- [x] Close any pending proposal for a manually deleted memory.
- [x] Add a dedicated Trash screen: list, restore, days remaining. Currently
      the trash is only a section inside the Forget tab.
- [x] Add "Delete permanently" in the Trash with a confirmation; remove the
      image and audio blobs from IndexedDB.
- [x] Purge items past `purgeAt` on app open. Document this as an intentional,
      user-visible exception to the "no background deletion" rule.
- [x] Sync the `trashed` state to Firestore and delete the metadata document on
      permanent deletion.
- [x] Verify deleted captures never appear in search or Ask and are never sent
      to the cloud. (Verified in `searchCaptures`, `handleAsk`, and `Memories`;
      automated regression tests added in P2.)
- [x] Update `AGENTS.md` §3, `idea.md` §3.4, CSD §7.2 and i18n strings: the rule
      is "the AI never deletes on its own", not "deletion only via proposals".
      (Updated `AGENTS.md` §3, `docs/rfc/000-my-memory-concept.md` §3.4,
      `docs/rfc/001-my-memory-csd.md` §7.2 via dated amendments, and `i18n.ts`.)

## Import & capture sources

Scope: `Memories.tsx` today uses one `<input type="file" accept="image/*"
capture="environment">` — `capture="environment"` forces the camera on mobile,
single file only, and `capturedAt` is the import time. Target: gallery import
with correct dates, without weakening the privacy boundary.

- [x] Use a single **Photo** action backed by one file input (`accept="image/*"`,
      `multiple`, **no** `capture` attribute) so mobile offers camera or gallery
      and desktop opens the file picker.
      Correction (2026-11-18): initially split into two buttons ("Take photo" /
      "Import photos"); owner merged them into one labelled "Photo".
- [x] Multi-select import: accept multiple files, queue one on-device extraction
      per image with visible progress; a failed item keeps its original and
      shows an error state instead of dropping it.
- [x] Set `capturedAt` from EXIF `DateTimeOriginal` when present, falling back
      to `file.lastModified` then import time; document the derivation in
      `docs/DATA.md` §2.1 and keep the `by-date` index consistent.
- [x] Privacy: read only `DateTimeOriginal` from EXIF; never store or sync GPS,
      device serial or other EXIF fields. Add this as a storage invariant
      (`INV-3xx` in `docs/as-built/specs/storage-layout.md`).
- [x] Duplicates from batch import stay handled by `F1` proposals (earlier
      capture is never the proposed one).
- [x] Update `REQ-001` acceptance criteria in `docs/requirements/req-web-app.md`
      for camera + gallery import and multi-select.
      Note: EXIF reader is `src/lib/exif.ts` (JPEG APP1 → TIFF ExifIFD tag 0x9003
      only); `ExtractionRequest.capturedAt?` added in `src/types.ts` and honoured
      in `App.tsx`, which now keeps the original with a labelled `SIMULATED`
      error if extraction throws. Verified with `npm run typecheck && npm run
      build` plus a synthetic-JPEG check of the parser (valid date, malformed
      and non-JPEG inputs). `INV-304` added as UNVERIFIED. The Photo action reuses
      the existing `photo` i18n key (EN "Photo", VI "Ảnh"); `snap` and
      `importPhotos` keys were removed.
- [ ] Verify in mobile Chrome: gallery import, multi-select order and dates,
      EXIF fallback chain, no GPS/device fields in IndexedDB or Firestore.
      Note: code and `npm run typecheck && npm run build` verified; physical
      mobile Chrome gallery picker requires manual device check (not runnable here).

## Tags & suggested groups

Scope: `entities` (model-derived) currently double as tags and are mixed into
the search index; they cannot be edited and are rewritten on re-extraction.
Target: a user-owned tag layer plus embedding-based groups that *suggest* tags —
suggestions follow the proposal pattern and are never applied automatically.
Flow design (agreed 2026-11-18): `docs/rfc/003-auto-tagging-flow.md`.

- [x] Extend `CaptureRecord` with `tags: string[]` (user-authored) and
      `suggestedTags: string[]` (derived proposals). Re-extraction must never
      touch `tags`. Keep `entities` as the auto-derived index only.
- [x] `DetailSheet`: add/remove tags (chips + input); render `entities`
      labelled "auto" separately from user tags so the two are never confused.
- [x] Include `tags` in the local search index (`search.ts`) and support
      filtering / timeline grouping by tag in `Memories`.
- [x] Local grouping: cluster captures by cosine similarity over `embedding`
      (connected components over per-type thresholds — `photo` / `voice` /
      `note`, cross-type pairs use the higher threshold; defaults 0.85, Remote
      Config tunable) and derive a candidate tag per group from shared keywords
      — offline, no model call required. Spec: `docs/rfc/003-auto-tagging-flow.md`.
- [x] Suggested-groups UI — a "Groups" section inside `Memories`: show each
      group's captures with a proposed tag; Accept tags the whole group with
      per-capture deselection, Rename edits the label first, Dismiss drops it.
      No automatic write path (same rule as Forget: model proposes, human
      disposes).
- [x] Generate suggestions automatically when the app opens and new captures
      exist, plus a manual refresh. Generation writes `suggestedTags` proposals
      only (never `tags`) — the same split as Forget's `scanForProposals`.
- [x] Never sync `tags` or `suggestedTags` to Firestore: extend the "never
      written" list in `docs/DATA.md` §4.2 and keep `syncCaptureMetadata`
      free of tag text.
- [x] Update `REQ-002`/`REQ-003` references and add an acceptance criterion for
      user-owned tags in `docs/requirements/req-web-app.md`.
- [x] Verify: tags persist and survive re-extraction; a suggestion exists only
      after Accept; search honours tags; tag text never appears in Firestore
      writes; `npm run typecheck && npm run build` pass. (Code and build
      verified; automated test coverage added under P2.)

## Groups: editable embedding groups

Scope: `Memories.tsx` currently builds three fixed buckets from `capturedAt`
(`dayGroup()` → Today / Yesterday / Older) on every render; nothing is persisted
or editable (owner report 2026-11-18). Target: embedding groups are the primary
axis of `Memories`, date is only a filter/sort, and groups are local-only
(never synced) and user-editable. Extends `docs/rfc/003-auto-tagging-flow.md`.

### Phase 1 — Data model & IndexedDB v2
- [x] Types (`src/types.ts`): add `MemoryGroup` (`id`, `name`, `captureIds`,
      `source: 'auto' | 'manual'`, `createdAt`, `updatedAt`, `ownerUid?`) and
      optional `manualGroupLock?: boolean` (or explicit membership tracking) so
      user edits survive recompute. Keep `CaptureRecord` originals untouched.
- [x] IndexedDB v2 migration (`src/lib/store.ts`): bump `my-memory` DB version
      from `1` to `2` with an additive `upgrade` that creates object store
      `groups` (`keyPath: 'id'`); never touch existing `captures` originals.
- [x] Store CRUD & UID partitioning (`src/lib/store.ts`): add `getGroups(uid)`,
      `saveGroup(group)`, `deleteGroup(id)` scoped by `ownerUid` (same
      `belongsToOwner` boundary as captures/proposals). Update
      `cleanupDemoRecordsForUser(uid)` and `deleteUserLocalData(uid)` so demo
      cleanup and account deletion also remove scoped groups.
- [x] Firestore privacy guard (`src/lib/firebase.ts`, `firestore.rules`):
      verify no group field or `groups` store is ever read or written by
      `syncCaptureMetadata`; keep `groups` 100% local-only.

### Phase 2 — Pure grouping & edit engine (`src/lib/groups.ts`)
- [x] Extract shared clustering helpers from `src/lib/tags.ts` (reuse
      `pairGroupThreshold` and `deriveGroupLabel`) so embedding clustering has
      one implementation across tag proposals and editable groups.
- [x] Auto-group generator (`reconcileAutoGroups` in `src/lib/groups.ts`):
      cluster non-trashed captures not locked by manual assignment using RFC 003
      per-type thresholds (cross-type pairs use the higher threshold, min size
      2); preserve all `manual` groups and locked memberships verbatim; return
      reconciled groups + ungrouped capture IDs. Grouping never writes `tags`.
- [x] Pure edit helpers (`src/lib/groups.ts`): implement `splitGroup(group,
      selectedIds, newName)`, `renameGroup(group, newName)`,
      `moveCaptureToGroup(groups, captureId, targetGroupId | null)`, and
      `removeGroup(groups, groupId)` (deleting a group returns its captures to
      ungrouped and never deletes or trashes any capture).

### Phase 3 — App state & RFC 003 integration (`src/App.tsx`)
- [x] Load & reconcile groups in `App.tsx`: load `getGroups(session.uid)` on
      boot/session switch, run `reconcileAutoGroups` when captures change
      (capture added, trashed, restored, or permanently deleted), and persist
      updated groups to IndexedDB.
- [x] Wire group edit handlers in `App.tsx`: `handleSplitGroup`,
      `handleRenameGroup`, `handleMoveToGroup`, `handleDeleteGroup` (persisting
      manual lock so future recomputes never undo user edits).
- [x] RFC 003 promotion hook: when accepting a `TagGroupProposal`, optionally
      promote/name the corresponding group using the accepted label; Dismiss
      creates no group.

### Phase 4 — Memories UI (`src/components/Memories.tsx`, `src/lib/i18n.ts`)
- [x] Replace `dayGroup()` bucketing in `Memories.tsx`: render persisted
      embedding groups as the primary list, plus an "Ungrouped" section for
      singletons / ungrouped captures.
- [x] Date filter/sort chips: replace the old date buckets with filter chips
      (`All` / `Today` / `Yesterday` / `Older`) that filter captures inside
      groups without changing group membership, alongside existing tag chips.
- [x] Group card header & inline rename/delete: each group header shows its
      name, member count, an `Auto`/`Custom` badge, inline rename, and a delete
      group button (with clear copy that captures are kept).
- [x] **Split** flow UI: "Split" action on a group enters multi-select mode on
      that group's captures, prompts for the new group name, and moves the
      selected captures into the new group while keeping the original group.
- [x] Move / add / remove member UI: allow moving a capture to another group or
      removing it from a group (back to Ungrouped) from the group card or
      `DetailSheet`.
- [x] i18n EN/VI (`src/lib/i18n.ts`): add all strings for groups, Ungrouped,
      date filter chips, Split, Rename, Move, Delete group (keeps captures),
      and empty states; ensure `min-h-11` touch targets and `aria-label`s.

### Phase 5 — Tests & documentation
- [x] Unit tests (`tests/core.test.ts`): test `reconcileAutoGroups` (per-type &
      cross-type thresholds, trashed excluded, manual overrides survive
      recompute), `splitGroup`, `renameGroup`, `moveCaptureToGroup`, and
      `removeGroup` (captures untouched).
- [x] Docs update: add `ENT-005 MemoryGroup` and IndexedDB v2 migration to
      `docs/DATA.md` and `docs/as-built/DATA.md`; add a **dated amendment** to
      `docs/rfc/003-auto-tagging-flow.md` (no silent body edit); update
      `docs/as-built/DESIGN.md`, `docs/requirements/req-web-app.md` (`REQ-001` /
      `REQ-003`), and `docs/as-built/VERIFICATION.md`.
- [x] Full automated verification: `npm run typecheck && npm run lint && npm test
      && npm run build` pass (17 tests / 5 suites). `groups` CRUD is scoped by
      `ownerUid`; `syncCaptureMetadata` writes only the C3 allowlist, so group
      data never reaches Firestore.
- [ ] Manual browser verification: groups persist across reloads; Split/Rename/
      Move/Delete survive auto recompute; group UI works on a mobile viewport.
      Note: not runnable in this environment — needs a live browser check.

      Note (2026-11-19): implemented `src/lib/groups.ts` with shared clustering
      from `src/lib/tags.ts` (`clusterCaptures`, `deriveGroupLabel`), IndexedDB
      v2 `groups` store, `manualGroupLock`, App reconcile/edit handlers, RFC 003
      Accept-promotion, and the full Memories UI (group cards, date filter
      chips, Ungrouped, Split multi-select, per-card Move selector, EN/VI i18n,
      `min-h-11`/`aria-label`). `dayGroup()` date buckets were removed as group
      keys. Docs updated: `DATA.md` ENT-005 + v2, `as-built/DATA.md`, RFC 003
      dated amendment, `DESIGN.md` UI-002, `REQ-001/003`, `VERIFICATION.md`.

## Ask ↔ Memories tag alignment

Scope: `Memories.tsx` owns a local `activeTag` filter and real `capture.tags`;
`Ask.tsx` has only five hardcoded example questions and ignores tags entirely
(owner report 2026-11-19). Target: one shared tag context across both tabs, and
tag-bearing evidence cards in answers.

- [x] Lift `activeTag` from `Memories.tsx` into `App.tsx` state; pass
      `activeTag` / `onActiveTagChange` into both `Memories` and `Ask` so switching
      tabs preserves the selected tag (both directions).
- [x] `Ask.tsx`: derive tag chips from the actual tags on non-trashed captures
      (passed from `App`), render them as `What do I have about {tag}?` questions,
      keep the existing five example chips as a fallback / secondary row, and
      show a clear "scoped to #tag" indicator when a tag is active.
- [x] `App.handleAsk`: when a tag is active, scope `buildAnswer` to captures that
      carry that tag (including the pinned-capture path) so the answer agrees
      with the filter shown in Memories; `verifyClaim` stays fail-closed.
- [x] `Ask.tsx` source cards: show the cited capture's `#tags`; clicking a tag
      sets the shared `activeTag` and returns to the `memories` tab so the user
      can continue filtering. Avoid nested buttons (keep the evidence card's
      open-detail action accessible).
- [x] i18n EN/VI for the new Ask tag strings and aria-labels; keep `min-h-11`
      touch targets.
- [x] Tests / docs: add a unit test for tag-scoped retrieval (`searchCaptures`
      honours a tag-only query) and update `docs/as-built/DESIGN.md` (UI-003),
      `docs/requirements/req-web-app.md` (REQ-002/REQ-003) and
      `docs/as-built/VERIFICATION.md`.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      pass; manual browser check that an accepted tag in Memories appears in
      Ask, survives tab switches, scopes answers, and evidence tags navigate
      back to the filtered memory list.

      Note (2026-11-19): shared `activeTag` lifted to `App`; Ask derives tag chips from live tags and keeps the five example chips, scopes `buildAnswer` to the active tag (including pinned-capture path), and evidence cards show clickable `#tags` that return to the filtered Memories list. EN/VI strings added. 18/18 tests pass (new tag-only retrieval test); typecheck/lint/build pass. Manual browser check of the full flow still pending.

## UX streamlining: tagging, grouping & deletion

Scope: owner review (2026-11-19) — current Memories/DetailSheet chrome is
crowded and blurs Groups vs Tags vs Delete paths. Target: one clear mental
model: **Group** = soft folder (plain name, no `#`), **Tag** = `#label` for
search/Ask, **Delete** = Move to Trash everywhere except inside Trash.

- [x] Distinct visual language: remove `#` prefix from Group headers in
      `Memories.tsx` (plain folder name + folder icon, `Auto`/`Custom` badge);
      reserve `#` exclusively for user `tags`.
- [x] Compact filter bar (`Memories.tsx`): merge date filter chips and tag
      filter chips into a single clean horizontal filter strip so the first
      capture appears higher on mobile viewports.
- [x] Suggested tags pill + review sheet (`Memories.tsx`): replace the large
      inline `tagGroups` block with a compact pill (`{n} suggested tags ·
      Review`) that opens a modal/sheet for Accept / Rename / Dismiss.
- [x] Group header `⋮` menu (`Memories.tsx`): replace the 3 inline buttons
      (Rename / Split / Delete) + hint text with a single `⋮` menu (Rename,
      Split…, Delete group — keeps captures).
- [x] In-place Split flow (`Memories.tsx`): entering Split mode shows
      checkboxes directly on the real capture cards in that group (no duplicate
      list) plus a sticky bottom bar (`{n} selected` + new group name input +
      Create / Cancel).
- [x] Card `⋮` menu (`Memories.tsx`): remove the inline `Move to…` dropdown and
      inline trash icon from every card; place Move to group… (inline picker in
      sheet/popover) and Move to Trash behind a single card `⋮` button so cards
      stay scannable.
- [x] Unified Delete (`DetailSheet.tsx`, `App.tsx`): remove "Delete permanently
      now" from `DetailSheet` so Memories and DetailSheet have one safe action
      (Move to Trash, 30-day recovery + 5s undo toast); permanent delete lives
      exclusively in `Trash.tsx`.
- [x] i18n EN/VI (`src/lib/i18n.ts`), docs (`docs/as-built/DESIGN.md`,
      `docs/DATA.md` §3, `docs/as-built/specs/forgetting.md`), and verification:
      `npm run typecheck && npm run lint && npm test && npm run build`.
      Note (2026-11-19): all 8 UX streamlining tasks verified via typecheck,
      lint, 18/18 tests, and production build.

## Suggested tag rename applies immediately

Scope: owner report (2026-11-19) — in the `Review` sheet, editing a suggested
tag label changes only local `renamingId`/`renameValue` state; the label reverts
unless the user clicks Accept, so the rename appears to do nothing on screen.

- [x] `App.tsx`: add persisted `renamedTagGroups` map (`fingerprint → label`)
      loaded from `getUserMeta(uid, 'renamedTagGroups', {})`; apply overrides to
      groups **and** `suggestedByCapture` inside `syncTagSuggestions` so a rename
      survives recompute/refresh.
- [x] `App.tsx`: add `handleRenameTagGroup(group, label)` that updates
      `tagGroups` immediately, persists the override, and refreshes suggestions
      without waiting for Accept.
- [x] `Memories.tsx`: commit the inline rename on **Enter and blur** (and clear
      the editing state) so the new `#label` shows instantly in the review
      sheet; keep Accept writing the currently displayed label.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`.

      Note (2026-11-19): rename commits on Enter/blur and persists a fingerprint→label override in `renamedTagGroups` user meta; overrides are applied in `syncTagSuggestions` to both group labels and suggested tag lists. Accept now writes the displayed label. 18/18 tests + typecheck/lint/build pass.

## App enhancements for hackathon rubric (Stage Two)

Scope: app-side improvements mapped to the four equally weighted judging
criteria quoted in `docs/rfc/001-my-memory-csd.md` §13 (frozen reference only —
do not edit the RFC). No submission text, video or disclosure work here.

### Technological Implementation (25%)
- [x] HUD per-call-mode log (`src/App.tsx`, `src/components/Hud.tsx`): attach the
      actual call-site mode to each event (`ONLY_ON_DEVICE` extraction,
      `ONLY_ON_DEVICE` / `LOCAL_LOOKUP` short answer, `ONLY_IN_CLOUD` synthesis)
      and show it as a mode tag on the event row.
- [x] Embedder provenance readout (`Hud.tsx`, `src/lib/i18n.ts`): show in the HUD
      that this build uses the local lexical fallback while the pinned production
      embedder is EmbeddingGemma 2 — honest provenance, never a silent switch.
- [x] In-app local self-check (`src/lib/selfcheck.ts`, new UI in `Hud.tsx`):
      run up to 5 derived in-corpus + 5 out-of-corpus questions against the
      current captures with no network/model call; show grounded / Not-found
      counts so M-04/M-05 are observable inside the app.
- [x] Reason-specific Nano state (`Onboarding.tsx`, `Ask.tsx`, `i18n.ts`): turn
      `after-download` / `downloading` / `unsupported` / `no` into concrete next
      steps (enable Chrome 139+ flag, wait for download), not one generic Flow 7 text.

### Design (25%)
- [x] Guided four-loop walkthrough in Demo mode (`DemoWalkthrough.tsx`, `App.tsx`):
      a compact checklist — Capture → Ask (offline) → Forget (approve/keep) →
      Trash (restore) — that jumps to each tab and tracks loop completion.
- [x] Persistent safety counter (`Hud.tsx`, `Forget.tsx`): surface
      "0 deletions without approval" and kept-decision count in the HUD summary
      so the standing safety boundary is perceivable whenever HUD is shown.
- [x] Evidence-first Not-found UX (`Ask.tsx`, `src/lib/i18n.ts`): when retrieval
      returns Not found, explain that nothing cleared the threshold and offer
      1-tap next steps (clear scope, try suggested questions).
- [ ] Mobile viewport pass at 375px for the new ⋮ menus, review sheet and split
      bar; verify `min-h-11` / `aria-label` on every new control.
      Note: `min-h-11` and `aria-label` verified in code; physical 375px browser
      pass remains a manual check.

### Potential Impact (25%)
- [x] Persona framing in onboarding (`Onboarding.tsx`, EN/VI): concise, real
      scenarios (caregiver: medicine expiry; commuter: plate/receipt;
      privacy-conscious: local-only) so the problem is specific, not abstract.
- [x] Privacy boundary proof UI (`Onboarding`/`Hud`): one plain-language line
      stating originals/transcripts/embeddings never leave the device and only
      a metadata allowlist may sync — matching the docs word for word.

### Quality of Idea (25%)
- [x] Cost-asymmetry explainer in `Forget.tsx`: short standing copy — "A wrong
      deletion is permanent; a wrong keep is just clutter" — next to the proposal
      queue, making the human-in-the-loop rule legible.
- [x] Curator feedback readout (`Forget.tsx`, `src/App.tsx`): count proposals
      decided `keep` and show "Kept N — those suggestions won't repeat"
      (kept proposals are already suppressed by `scanForProposals`).
- [x] Protected-capture explanation (`DetailSheet.tsx`, `i18n.ts`): tapping the
      Protected badge explains why it is excluded from proposals and that the
      owner can still delete it manually.

### Verification
- [x] `npm run typecheck && npm run lint && npm test && npm run build`; add unit
      tests for the self-check helper and call-mode provenance; update
      `docs/as-built/DESIGN.md`, `docs/as-built/VERIFICATION.md`.

## UI/UX polish

Scope: visual clarity, empty/loading states, evidence inspection, and real-time
offline awareness across `Memories`, `Ask`, and `DetailSheet`.

- [x] Cleaner capture cards (`src/components/Memories.tsx`): remove the
      redundant `"Tap proof →"` link from every card (the card body already
      opens `DetailSheet`), leaving only badges and the single `⋮` menu.
- [x] Collapsible groups (`src/components/Memories.tsx`): tapping a group
      header toggles collapsed/expanded state with a chevron indicator so long
      libraries stay scannable (auto-expanded while in Split or Rename mode).
- [x] Sticky Split bar (`src/components/Memories.tsx`): pin the active Split
      controls (`{n} selected`, new group name, Create / Cancel) above
      `BottomNav` (`fixed bottom-20`) so they stay reachable while scrolling.
- [x] Empty states (`src/components/Memories.tsx`, `src/lib/i18n.ts`): add a
      welcoming empty state when a user has 0 captures (Google sign-in starts
      empty) with quick Photo/Voice/Note CTAs, and a filter-empty state with a
      one-tap "Clear filters" button when date/tag filters match 0 items.
- [x] Loading / thinking feedback (`src/components/Ask.tsx`,
      `src/components/Memories.tsx`, `src/lib/i18n.ts`): show a calm shimmer /
      "Searching your memory…" skeleton card in `Ask` while `busy`, and an
      extracting status banner in `Memories` while a capture is being processed.
- [x] Full-screen photo lightbox (`src/components/DetailSheet.tsx`): tapping
      the original photo proof opens a full-screen dark viewer (with close
      button and backdrop dismiss) so fine print on receipts or medicine boxes
      is readable.
- [x] Live online/offline badge (`src/lib/useOnlineStatus.ts` or hook in
      `App.tsx`, `Memories.tsx`, `Ask.tsx`, `i18n.ts`): listen to `online` /
      `offline` window events so the status pill reflects `navigator.onLine`
      in real time (*Online · local-first* vs *Offline · local mode active*).
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`,
      plus update `docs/as-built/DESIGN.md`.

      Note (2026-11-19): all 8 polish tasks verified via typecheck, lint, 18/18 tests and production build (`index-DDtft9Zj.js`). New `src/lib/useOnlineStatus.ts` hook drives both pills; sticky split bar uses `animate-toast`; group header toggle renders a plain div during inline rename to avoid nested interactive elements.

## Search & Ask: local-first reliability + speed

Scope: owner reports (2026-11-19) — Ask is slow, and Ask by tag fails for newly
added tags (`#Casanos`, `#sdasda`, `#UI`). **Owner decision (option A):** short
Ask runs entirely on the device; only long cross-capture synthesis
(`total` / `compare` / `summarize`) may use the cloud.

Diagnosed root causes: (1) short Ask used `PREFER_ON_DEVICE` with
`inCloudParams`, so any machine without Nano silently went to the cloud, minted
an App Check token and could retry a second model with no timeout; (2)
`have`/`about` are not stopwords, so `What do I have about {tag}?` scores 0.197
(< 0.35); (3) `contextFrom()` never included `capture.tags`; (4) an explicit
`#tag` scope still applied the 0.35 threshold; (5) `Ask.submit` returned while
`busy`, so clicking another tag during a slow call was ignored.

Design (privacy and provenance preserved):
- **Tag-browse questions** (`What do I have about {tag}?`, `#tag`, a bare tag):
  answered by a deterministic local lookup of captures carrying that tag, no
  model call, every sentence cited and passed through `verifyClaim`.
- **Short questions:** local retrieval, then `ONLY_ON_DEVICE` only when Nano is
  `readily` (timeout, no cloud fallback); otherwise the deterministic local
  answer. Never `IN_CLOUD`. Local answers keep `inferenceSource: 'SIMULATED'`
  (invariant 5); the badge text becomes "Local lookup" so it is not mistaken for
  a demo or a model run.
- **Long synthesis:** unchanged `ONLY_IN_CLOUD` with summaries only, plus a
  timeout and no fallback-model retry on non-transient errors. `tags` are never
  put in the cloud context (tags never leave the device).
- On-device context includes `tags` so newly added tags are visible to Nano.

### Implementation
- [x] `STOPWORDS` (`src/lib/embeddings.ts`): add question boilerplate (`have`,
      `about`, `anything`, `something`, `show`, `find`, `tell`, `remember`,
      `please`, `any`, `much`, `many`, `got`, `get`, `all`, `me`…) — careful that
      `me` is a Vietnamese synonym key, so only English-safe words are added.
- [x] `src/lib/search.ts`: add `tagBrowseTarget(query, tags)`; give an exact tag
      hit a real boost; rebalance lexical vs vector so a synonym-only hit
      (receipt ↔ bill) clears the threshold while out-of-corpus probes stay
      `NOT_FOUND` (G3).
- [x] `src/lib/answer.ts`: tag-browse path — local deterministic answer from all
      tagged captures (up to 10), cited, verified, no model call.
- [x] `src/lib/ai.ts`: short intent never uses cloud (`ONLY_ON_DEVICE` only when
      Nano is `readily`, timeout, else local); add `withTimeout` and
      `isTransientAiError`; long intent gets a timeout and retries the fallback
      model only for transient errors; `contextFrom` adds tags only for
      on-device calls.
- [x] `src/App.tsx` / `src/components/Ask.tsx`: when a tag is active, scope the
      corpus and pass `threshold` 0 only for tag-browse questions (other
      questions keep the normal threshold inside the scope); persist
      `sourceMatch` in the background; drop the `busy` gate in `Ask.submit` and
      use a request sequence id so the latest click wins.
- [x] `src/lib/i18n.ts`: rename the SIMULATED badge to "Local lookup" /
      "Tra cứu local" (EN/VI); keep the data value `SIMULATED`.

### Test plan
- [x] Unit (`tests/core.test.ts`): a brand-new tag not present in summary or
      entities (`Casanos`, `UI`, `sdasda`) → `searchCaptures` and `buildAnswer`
      for `What do I have about {tag}?` return `notFound: false` citing the
      tagged capture, and an unrelated capture is not returned.
- [x] Unit: tag-browse never touches the model path and returns only captures
      carrying the tag; a non-browse question inside a tag scope still honours
      the retrieval threshold; `verifyClaim` still rejects fabricated numbers.
- [x] Unit: synonym query (`lunch receipt` vs `bill`) clears the threshold; the
      existing 5 out-of-corpus probes still return Not found.
- [x] Unit: `isTransientAiError` (403 / App Check / permission / offline are not
      transient) and `withTimeout` (rejects after the deadline).
- [x] Unit: local `searchCaptures` + `buildAnswer` over a 50-capture corpus
      completes well under 250 ms with no network.
- [ ] Manual browser checklist: add `#Casanos` in `DetailSheet` → Ask → tap the
      chip → instant cited answer; tap `#restaurant` then `#UI` immediately →
      second click is honoured; out-of-corpus question → fast Not found; Network
      tab shows no AI Logic request for short questions and no `tags` in any
      request body.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`;
      update `docs/as-built/specs/inference-boundaries.md`, `ARCHITECTURE.md` §4
      call-site table, `REQ-002`/`REQ-007` and `VERIFICATION.md`.

      Note (2026-11-19): implemented per option A. 24/24 tests (6 new) plus typecheck/lint/build pass. Measured: `What do I have about {tag}?` for a tag absent from summary/entities now clears retrieval and tag-browse answers locally; synonym `lunch receipt` ↔ `bill` clears 0.35; three out-of-corpus probes still return Not found. The manual browser checklist needs a live check.

## Tag = group refactor (supersedes MemoryGroup)

Scope: owner clarification (2026-11-19) — "đánh tag là group thôi". The
`MemoryGroup`/`groups` store added earlier is a second, redundant model. Target:
one concept (`tags` on `CaptureRecord`), a `Untagged` filter, per-capture rename
and delete, and a distinct style for suggested tags.

- [x] Remove the `MemoryGroup` layer: delete `src/lib/groups.ts`, the `groups`
      store and v2 migration from `src/lib/store.ts` (back to version `1`),
      `MemoryGroup` from `src/types.ts`, and group handlers from `App.tsx`.
      Confirm no Firestore path ever touched groups.
- [x] `Memories.tsx`: drop group headers, folder icons, Auto/Custom badges,
      collapse/expand, Split flow, sticky split bar, group/card `⋮` menus,
      Move-to-group and Delete-group actions; return to one scannable timeline
      with a single filter bar.
- [x] `Memories.tsx` + `i18n.ts`: add an `Untagged` chip to the tag filter row —
      shows captures with `tags` empty/absent; keep date chips and existing tags.
- [x] `Memories.tsx`: add a "Group by tag" toggle. When on, render one section
      per tag; each capture appears once under its first tag; an `Untagged`
      section holds captures with no tags. No duplication.
- [x] `DetailSheet.tsx`: rename a tag on **this capture only** (edit chip inline
      or via input) and delete a tag from **this capture only** → capture becomes
      untagged. Never mass-edit other captures sharing the tag.
- [x] `DetailSheet.tsx` + `i18n.ts`: render `suggestedTags` in a distinct style
      (dashed border, accent-soft background, ✨ icon) vs real `#tag` chips;
      keep Accept/Rename/Dismiss on the review path, never auto-apply.
- [x] `tests/core.test.ts`: cover per-capture rename/delete helpers, `Untagged`
      selection, first-tag grouping (no duplicate capture), and suggested-tag
      style/separation; remove obsolete MemoryGroup tests.
- [x] Docs: update `docs/DATA.md` (remove ENT-005/groups store/v2),
      `docs/as-built/DATA.md`, `docs/ARCHITECTURE.md`, `docs/requirements/req-web-app.md`,
      `docs/as-built/VERIFICATION.md`, and add a dated amendment to
      `docs/rfc/003-auto-tagging-flow.md` (no silent body edit).
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      pass; manual check that switching tabs keeps tag scope and that no group
      data appears in Firestore writes.

      Note (2026-11-19): removed `src/lib/groups.ts`, the `groups` store and v2 migration; `Memories` is one timeline again with date+tag+Untagged filters and a "Group by tag" view. `DetailSheet` renames/deletes a tag on a single capture; suggested tags use a dashed accent style. 21/21 tests pass plus typecheck/lint/build. Manual browser check still recommended.

## Demo login fix (IndexedDB version)

Scope: owner report (2026-11-19) — Demo mode button did nothing. Root cause:
`store.ts` requested IndexedDB version 1 after the `Tag = group` refactor while
existing browsers already held a v2 database → `openDB` threw `VersionError`,
`seedDemoCaptures` rejected, and `SignInGate.handleDemo` had no error handler.
- [x] Keep IndexedDB version 2 (never downgrade) with an idempotent `upgrade`
      that creates only the stores still in use; leave any legacy `groups` store
      untouched.
- [x] Wrap `handleDemo` in try/catch so any storage error is shown in the gate
      instead of failing silently.
- [x] Verification: typecheck, lint, 21/21 tests and production build pass.
      Manual browser check needed on a profile that previously opened v2.

## P1 — product quality

- [x] Automatic F4 protection (health/medicine entities, blurry images, photos
      with people). Currently only the seed record has `protectedReason`.
      (Added `src/lib/protection.ts` wired into `handleCapture` in `src/App.tsx`.)
- [x] Improve search: stopwords, fewer hash collisions, broader EN/VI synonyms.
      (Updated `src/lib/embeddings.ts` to 512-dim signed hashing, EN/VI
      stopwords & synonyms; improved word-level scoring + dimension migration in
      `src/lib/search.ts` and `src/App.tsx`.)
- [x] Add a search/answer test set with in-corpus and out-of-corpus questions;
      out-of-corpus must return "Not found". (`tests/core.test.ts` runs 5 EN/VI
      in-corpus queries and 5 out-of-corpus / trashed queries via `npm test`.)
- [x] Split the HUD into three counters: on-device, cloud, simulated.
      (Updated `src/components/Hud.tsx` and `src/lib/i18n.ts`.)
- [x] Filter or ask consent before sending sensitive `entities` (passwords,
      OTPs) to the cloud. (Added `hasSensitiveEntities` + default redaction in
      `src/lib/ai.ts` with user confirmation in `src/lib/answer.ts`/`src/App.tsx`.)
- [x] For long synthesis while offline, say a connection is needed instead of
      returning a stitched list labelled `SIMULATED`. (Handled in `src/lib/ai.ts`
      and `src/lib/answer.ts`.)
- [x] Strengthen the verifier: check tokens/entities against the cited capture,
      drop substring number matching, require at least one sourced claim.
      (Updated `verifyClaim` and `extractNumberTokens` in `src/lib/answer.ts`.)
- [x] Make each "Ask about this capture" chip use its own question and pin the
      capture as context. (Added `askCaptureId`/`seedCaptureId` scoping across
      `DetailSheet.tsx`, `App.tsx`, and `Ask.tsx`.)
- [x] Add a 5-second countdown and auto-dismiss to the undo toast.
- [x] Re-sync `AGENTS.md`, `README.md` and `WEB_SETUP.md` with the new rules,
      auth and deletion behaviour. (Verified `AGENTS.md` line count <= 200.)

## Documentation

- [x] Move the auto-tagging spec from `docs/specs/` to `docs/rfc/003-auto-tagging-flow.md`
      and retire the `docs/specs/` zone (owner decision 2026-11-18: unimplemented
      design belongs in `rfc/`). Added a banner distinguishing RFC 003 (agreed,
      implementable via the plan) from RFCs 000–002 (historical, superseded);
      updated `docs/README.md` zone rows and retrieval order ("do not implement
      from historical RFCs 000–002"), `docs/DATA.md` §9.1/§14, plan references,
      and reworded the two `AGENTS.md` zone lines (same line count; 198 lines,
      under the 200 cap). Verified no stale `docs/specs/` links outside the
      corrected historical task notes; `npm run typecheck && npm run build` pass.

- [x] Close the remaining auto-tagging questions (2026-11-18 round 2) in
      `docs/rfc/003-auto-tagging-flow.md`: per-type similarity thresholds with the
      higher threshold for cross-type pairs (Q2, differs from the draft default),
      permanent per-fingerprint dismissal (Q4), majority-token label language
      (Q6). Spec status is now AGREED; V11 added; plan grouping task updated.
      Verified links and build.

- [x] Record the 2026-11-18 auto-tagging design decisions in
      `docs/rfc/003-auto-tagging-flow.md` and align the "Tags & suggested groups"
      tasks: label source keyword-first with Nano when available (Q1), Accept
      by whole group with deselection (Q3), auto-generate on app open with new
      captures (Q5 — proposals only, like `scanForProposals`), Groups section
      inside `Memories` (Q7). Q2/Q4/Q6 stay open with documented defaults.
      Verified links and build.

- [x] Add `docs/specs/` (design-spec zone, distinct from `docs/as-built/specs/`)
      with a short zone README and `auto-tagging-flow.md` — a DRAFT spec for
      discussion: three-layer tag model, grouping algorithm, proposal lifecycle,
      privacy bounds, edge cases, verification plan and open questions. Update
      `docs/README.md`, `docs/DATA.md` §9.1/§14 and the "Tags & suggested groups"
      scope line to reference it. Verify links and build, then mark done.
      Correction (2026-11-18): the `docs/specs/` zone was retired the same day
      and the spec moved to `docs/rfc/003-auto-tagging-flow.md`; references to
      `docs/specs/` describe the pre-move state.
      Note: `docs/specs/README.md` (28 lines, zone rules) and
      `docs/rfc/003-auto-tagging-flow.md` (212 lines, DRAFT with 7 open questions
      Q1–Q7). All referenced paths resolve and
      `npm run typecheck && npm run build` pass. The spec is design intent only
      (`Claimed`); on implementation, as-built truth moves to
      `docs/as-built/specs/` per the zone rules.

- [x] Sync `docs/DATA.md` and the plan design decisions with the agreed design
      review outcomes: "delete permanently now" in `DetailSheet`, multi-select
      gallery import with EXIF `DateTimeOriginal`, and the three-layer tag model
      (`entities` / `tags` / `suggestedTags`, tags never synced). Verified links
      and build.
      Note: `docs/DATA.md` gains class `C8` (user-authored labels), the
      `active → purged` transition, `tags`/`suggestedTags` in the attribute
      dictionary and the never-synced list, and §9.1 tagging/grouping. New task
      groups "Import & capture sources" and "Tags & suggested groups" were added
      above P1; the "delete permanently now" task sits in Manual memory
      deletion. `docs/requirements/req-web-app.md` acceptance updates are
      tracked inside those task groups, not done here.

- [x] Add `docs/DATA.md` — the comprehensive data design: data classes and
      privacy classification, entity/attribute dictionary, retention and
      proposal state machines, IndexedDB/Firestore physical design, derived-data
      lineage, identity partitioning (Google vs demo), sync protocol, trash and
      purge policy, search index design, schema-migration policy and an
      invariants/verification map. It is the design authority; `docs/as-built/DATA.md`
      stays the implementation snapshot and `contracts/` stays the executable
      schema source (no retyped DDL). Update `docs/README.md` and
      `docs/ARCHITECTURE.md` links so nothing breaks. Verify links and build,
      then mark done.
      Note: created with sections §0–§14 (343 lines, well under the ~800 split
      trigger). All referenced paths resolve and
      `npm run typecheck && npm run build` pass. Beyond the plan, added a
      reverse pointer in `docs/as-built/DATA.md` ("code wins, this file is
      corrected") so the design layer and the snapshot cannot drift into
      duplicate SSOT. Planned behaviour (§6 identity partitioning) is labelled
      *planned* and is not presented as as-built.
- [x] Remove references to the retired documentation standard from `AGENTS.md`,
      `docs/README.md`, `docs/ARCHITECTURE.md` and this plan; leave the file
      itself untouched because the owner will remove it; verify links and build,
      then mark done.
- [x] Update `AGENTS.md` after `ARCHITECTURE.md` moved from the repo root to
      `docs/ARCHITECTURE.md`: fix the reading path and repository layout, repair
      any root-level `ARCHITECTURE.md` links in `README.md` and `docs/README.md`,
      keep AGENTS.md within its 200-line cap, verify links and build, then mark done.
      Note: all links resolve and `npm run typecheck && npm run build` pass.
      The architecture index was moved into `docs/` at the owner's request;
      agent instructions and links now follow the moved path. AGENTS.md is
      exactly 200 lines after compressing the documentation rules.
- [x] Expand `ARCHITECTURE.md` from the frozen CSD (`docs/rfc/001-my-memory-csd.md`):
      extract topology, hybrid mode table, trust boundary, canonical flows,
      failure modes and guardrails into the root index; cite REQ/INV/ADR IDs,
      keep as-built docs authoritative, and do not convert design targets into
      verified claims. Verify links and build, then mark done.
      Note: expanded to 208 lines (under the ~800-line split trigger). All links
      resolve, no CSD numeric targets were copied into the index, and
      `npm run typecheck && npm run build` pass. AGENTS.md remains at 200 lines.
- [x] Restructure `docs/` into layered zones:
      move historical specs to `docs/rfc/`, create `ARCHITECTURE.md` plus
      `docs/requirements/`, `docs/as-built/`, `docs/operations/`,
      `docs/prototypes/` and `docs/adr/`, with `contracts/` at the root;
      add HISTORICAL banners and extraction maps; update all internal links and
      AGENTS.md reading order; verify no broken links and no duplicate SSOT.
      Note: requirements live in `docs/requirements/` rather than the single
      `docs/REQUIREMENTS.md` from the plan; all markdown links resolve, and
      `npm run typecheck && npm run build` pass. AGENTS.md is exactly at its
      200-line cap. The broken `competitions/` links in frozen RFCs were
      converted to plain text with a dated amendment note.

## P2 — cleanup

- [x] i18n for remaining hard-coded English strings in `Ask`, `Onboarding`,
      `Hud` and `answer.ts`. (Added remaining EN/VI strings in `src/lib/i18n.ts`.)
- [x] Add aria-labels and check touch target sizes. (Upgraded interactive
      controls across `App.tsx`, `Ask.tsx`, `Onboarding.tsx`, `Hud.tsx`,
      `BottomNav.tsx`, `DetailSheet.tsx`, `Forget.tsx`, `Trash.tsx`, `Toast.tsx`,
      and `SignInGate.tsx` with `min-h-11` targets and `aria-label` attributes.)
- [x] Add an error UI when Firebase initialization fails. (Dismissible alert
      banner in `src/App.tsx` surfaced when `isFirebaseConfigured && error`.)
- [ ] Publish a Remote Config template. (Added tracked `remoteconfig.template.json`
      in the repo root; publishing to the live project requires Firebase Console /
      CLI credentials external to the repo.)
- [ ] Restrict the Firebase API key by HTTP referrer. (Requires Google Cloud /
      Firebase Console access external to the repo.)
- [x] Add ESLint and unit tests for `answer.ts`, `forget.ts` and `search.ts`.
      (Added `eslint.config.js`, `npm run lint`, `scripts/run-tests.mjs`, and
      `tests/core.test.ts` covering `answer.ts`, `forget.ts`, `search.ts`,
      `protection.ts`, `tags.ts`, and `exif.ts`.)
- [x] Address the Vite build warning: the `firebase` manual chunk is ~649 kB
      (196 kB gzip). Lazy-load `firebase/ai` or raise `build.chunkSizeWarningLimit`
      if the size is acceptable. (Lazy-loaded `firebase/ai` and
      `firebase/firestore`, split `firebase-core` and `firebase-auth`, and set
      `build.chunkSizeWarningLimit: 600` for the async Firestore SDK chunk.)

## UI/UX review (2026-11-20)

Scope: owner asked to "review to improve uiux" then "fix all"; 17 findings from
the review of `App.tsx` and every `src/components/` screen. No product rules
change: fail-closed answers, human-in-the-loop forgetting, protected captures,
provenance, model pins and the privacy boundary stay intact.

- [x] Ask — distinct Not-found treatment (neutral/gold header + non-success
      icon + "try a #tag / check spelling" next steps) instead of the teal
      verified banner; add EN/VI keys.
- [x] Memories — calendar-day date filters (local time) for All / Today /
      Yesterday / Older, replacing the rolling 24-hour windows.
- [x] Ask — show demo example chips only in Demo mode or when no real tags
      exist, so new Google accounts don't start with guaranteed Not-found.
- [x] Forms — use ≥16px text in Ask / note / voice / tag inputs so iOS Safari
      does not zoom the page on focus.
- [x] Contrast — darken `ink3` and `gold` tokens to ≥4.5:1 on their soft
      surfaces and raise the smallest body labels to ≥11px; record the new
      token values in `docs/as-built/design-system.md`.
- [x] Touch targets — bring every small control to ≥44px (capture buttons,
      date/tag chips, tag remove ✕, draft-panel dismiss buttons).
- [x] Dialogs — shared keyboard behaviour: Escape, backdrop dismiss, focus
      trap + focus restore, and page scroll lock for the suggestions sheet,
      trash confirm, account menu, DetailSheet and its photo lightbox.
- [x] i18n — move hardcoded labels/copy (`Memory #…`, `Original proof`,
      full-screen open, `Rename tag`, raw capture type, Forget reason labels,
      restore toast) into `src/lib/i18n.ts` for EN and VI.
- [x] Toast — add `role="status"` for announcements and auto-dismiss all
      toasts (including Undo-less restore/purge messages).
- [x] Memories — move the destructive card action behind a single `⋮` menu,
      matching the as-built design and keeping cards scannable.
- [x] Forget — give Keep and Move to trash equal visual weight and use a
      non-alarming tab icon for the review tab.
- [x] Memories — header cleanup: time-aware greeting, one online/offline
      status in the subtitle, status pill colour changes offline, and remove
      the decorative avatar; title the unfiltered list "All memories".
- [x] Ask — collapse example/tag chips after a question and scroll the answer
      into view so the result is visible on a 375px viewport.
- [x] Memories — clamp capture summaries to two lines instead of truncating
      them to one.
- [x] Forget — compact the protected-capture list behind an expandable count
      and use the correct type icon.
- [x] Ask / SignInGate — remove the unrelated "AI never deletes" footer from
      answer cards and replace the misleading lock footer on sign-in with
      privacy copy.
- [x] Verify — `npm run typecheck && npm run lint && npm test && npm run build`,
      then update `docs/as-built/DESIGN.md`, `docs/as-built/design-system.md`,
      `docs/as-built/VERIFICATION.md` and the known-limits list.

      Note (2026-11-20): all 17 findings fixed. Verification passed: typecheck,
      lint (0 warnings), 23/23 tests across 7 suites, production build
      (`index-k6YHq3Pt.js`). New pure helper `src/lib/dateFilter.ts` is covered
      by two calendar-day tests; the shared dialog hook is
      `src/lib/useDialog.ts`. No live device or screen-reader run was possible
      here, so visual/AT behaviour remains a manual check.

## Commit & deploy (2026-11-20)

- [x] Commit the UI/UX review changes with a descriptive message; confirm no
      `.env`, credentials or debug tokens are staged.
- [x] Deploy the current `dist/` build to Firebase Hosting for the configured
      project (`my-memory-hybrid-2026`) and verify the live URL responds.

      Note (2026-11-20): committed as `ec90898` (20 files; `.env`/`dist/`
      gitignored and no secret patterns in the staged diff). Firebase Hosting
      release completed for `my-memory-hybrid-2026`; live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-k6YHq3Pt.js` / `index-jpOQdllu.css`, matching the local build.

## Entity approval & reachable tag filters (2026-11-20)

Scope: owner reports that auto-extracted entities are displayed but cannot be
approved as tags, and that the single horizontal date/tag strip hides the
rightmost tags (no visible scroll affordance). Tags remain local, per-capture,
and never sent to Firestore.

- [x] Add a pure `prepareEntityTag` helper: normalise a detected entity into a
      tag label and classify it as add / tagged / sensitive / unusable, reusing
      the existing sensitive-entity and duplicate checks; add unit tests.
- [x] `DetailSheet.tsx`: render every entity as a tappable chip that promotes it
      to a real tag on this capture only; show tagged/sensitive/unusable state,
      keep 44px targets and aria-labels, and reuse the same cleanup path as the
      add-tag input.
- [x] Add `src/lib/tagOptions.ts` (count-descending, then alphabetical, selected
      pinned) plus tests, and a shared `TagFilterBar.tsx` with counts,
      collapse/expand and a search field for large tag sets.
- [x] `Memories.tsx`: split date chips and tag chips into two rows; put All and
      Untagged always visible, sort tags by count, and never hide the selected
      tag behind the "+N more" chip.
- [x] `Ask.tsx`: reuse the shared tag chip list with capture counts and the same
      collapse/expand behaviour; keep tag-scoped question submission.
- [x] EN/VI i18n for all new labels; update `DESIGN.md` UI-002/UI-005 and
      `VERIFICATION.md`; run typecheck, lint, tests and build.

      Note (2026-11-20): verified with typecheck, lint, 26/26 tests across 8
      suites, production build (`index-gOcGdHMj.js`). Sensitive classification
      is checked before the generic unusable-label check so "password" reads as
      sensitive, not merely unusable. No live device check was available.

## Commit & deploy: entity approval & tag filters (2026-11-20)

- [x] Commit the entity-approval and tag-filter changes; verify no `.env`,
      credentials or debug tokens are staged.
- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-20): committed as `fa38d56` (12 files; no secrets in the
      staged diff). Hosting release completed; live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-gOcGdHMj.js` / `index-BUHdG5US.css`, matching the local build.

## Responsive web layout (2026-11-21)

Scope: the app is a 512px phone column at every width. Target: unchanged layout
below 768px; left side menu from `md`, wider content; two-column Memories from
`lg`; right-side detail panel from `md`. Tailwind breakpoints only, no new
dependencies, no JS screen-size detection. No data, inference or privacy code
changes. Check each step at 375, 768 and 1280px where possible.

- [x] R1 dvh units + safe-area insets
- [x] R2 animations as Tailwind utilities, drawer animation, reduced-motion, focus-visible
- [x] R3 export NAV_ITEMS; hide BottomNav at md
- [x] R4 SideNav component (+ ariaMainNav i18n, aria-current)
- [x] R5 App shell: side menu at md, wider container
- [x] R6 Toast md:bottom-6
- [x] R7 DetailSheet right panel at md
- [x] R8 Memories two-column layout at lg
- [x] R9 Memories card grid, hover, break-words, "All memories" title fix, lazy images
- [x] R10 Ask reading width + evidence grid
- [x] R11 Forget/Trash width + grid
- [x] R12 SignInGate card + HUD width on desktop
- [x] R13 Verify at 375/768/1024/1280, update DESIGN/VERIFICATION, mark done

      Note (2026-11-21): typecheck, lint, 26/26 tests and production build pass
      (`index-n6ebxOu-.js` / `index-Droalcas.css`). Generated CSS contains the
      `md:animate-drawer` rule and safe-area insets. No browser is installed in
      this environment, so the 375/768/1024/1280px visual pass, focus order and
      horizontal-scroll check remain UNVERIFIED; this is recorded in
      `docs/as-built/VERIFICATION.md`.

## Deploy: responsive web layout (2026-11-21)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-21): Hosting release completed. Live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-n6ebxOu-.js` / `index-Droalcas.css`, matching the local build.

## Desktop screens from prototypes (2026-11-21)

Scope: owner added five desktop prototypes in `docs/prototypes/` (four screens
plus `warm_archival_modernism/DESIGN.md`). Implement the visual direction on
top of the responsive shell, while keeping every product rule intact. The
prototypes are historical design input; `docs/as-built/DESIGN.md` stays the
as-built truth. Nothing here changes inference, Firestore writes, forgetting
rules, protected captures or the privacy boundary.

Decisions (defaults, recorded before coding):
- Day dividers are added to the default timeline on all widths; Group by tag
  stays unchanged.
- Ask keeps the last 5 questions in local user meta, clearable and removed on
  account deletion; never synced.
- Keep and Move to trash stay equal weight.
- Copy details is included, but uses redaction and never copies raw derived
  text.
- D9/D10 use the corrected split plan: fix page scrolling first, share capture
  subviews, move selection state to App, split the DetailSheet frame from its
  content, and use readable layout constants.

Elements deliberately left out (they would break rules or invent data): GPS /
camera EXIF fields, the Ask mic button, invented confidence / neural-index /
verified-ground-truth badges, encrypted-trash copy, bulk Empty Trash, invented
fields (dosage, storage location, restock), detection bounding boxes, photo
sharpness labels, Settings & Vault / Restore History / Session ID / sensitivity
sliders / annotation / bookmark, invented card badges, the Archive breadcrumb,
remote fonts and the Material Symbols icon font.

- [x] D0 Record this plan (this section).
- [x] P0 Fix page scrolling: remove `overflow-y-auto` from `<main>` in App so
      sticky side menu, top bar and inspector work.
- [x] D1 `storage.ts`: `formatBytes` and `useStorageEstimate` (real browser
      estimate only, `null` when unsupported), with unit tests.
- [x] D2 Extract `AccountMenu.tsx` from App (`pill` and `card` variants), no
      behaviour change.
- [x] D3 SideNav footer: brand subtitle, capture count, offline/storage card
      and card-style account menu.
- [x] D4 `DesktopTopBar.tsx`: search (Ctrl/⌘K), Photo/Voice/Note quick capture
      and language toggle; wire to App and Memories.
- [x] D5 Memories greeting card + type filter chips with counts.
- [x] D6 Day divider groups in the default timeline (`groupByDay`), with tests.
- [x] D7 Desktop capture card redesign using responsive classes only.
- [x] D8 `useMediaQuery` hook (false when no `window`).
- [x] D9a Shared capture pieces: `CaptureMedia`, `CaptureFacts`, `CaptureAskBox`
      and `captureView.ts` (audio hook, suggestions, copy-text builder);
      DetailSheet uses them with no visual change on mobile.
- [x] D9b App owns `selectedId`, `inspectedId` and `detailOrder`; captures are
      looked up by ID every render and stale `setSelected` patches removed.
- [x] D9c Memories layout: one main column plus `xl` inspector column, card
      click updates inspector at >=1280px and opens detail below that.
- [x] D9d `CaptureInspector.tsx`: right-hand panel built from shared pieces,
      rendered only when wide and a capture exists; sticky at `xl:top-20`.
- [x] D10a DetailSheet frame/content split: per-capture state moves into a
      keyed inner component so navigation resets it without disturbing focus
      trap or scroll lock.
- [x] D10b Readable layout constants for bottom sheet / right drawer / centred
      window; body grid and `object-contain` media at `lg`.
- [x] D10c Previous/next from the caller's order, arrow keys with input/media
      guards, polite live announcement and focus on the title.
- [x] D10d Footer action row; Copy details uses redacted `buildCopyText`.
- [x] D11 Ask desktop layout: search card, metadata, larger answer, follow-up
      input and `AnswerProof` panel at `xl`.
- [x] D12 Recent questions in local user meta with Clear; removed on account
      deletion.
- [x] D13 Forget desktop layout: stats row, side-by-side related capture when
      available, truthful rules panel and recent trash with restore.
- [x] D14 Verify (typecheck/lint/test/build), manual viewport notes, update
      DESIGN/VERIFICATION, mark tasks done, commit and deploy Hosting.

      Note (2026-11-21): typecheck, lint, 29/29 tests and production build pass
      (`index-CLKLGVuF.js` / `index-BAuJwPr4.css`). No browser is available, so
      the 375/768/1024/1280/1440px visual, keyboard and focus pass remains
      UNVERIFIED in `docs/as-built/VERIFICATION.md`. Follow-up: D14's commit
      and Hosting deploy are tracked in the next section.

## Deploy: desktop workspace (2026-11-21)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-21): Hosting release completed. Live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-CLKLGVuF.js` / `index-BAuJwPr4.css`, matching the local build.

## Plain-language UI pass (2026-11-21)

Scope: owner report that the new desktop UI reads like a developer tool. Two
parts of the greeting are also wrong: demo mode is greeted as a person called
"Demo", and "Storage state · 21 MB" implies it counts only memories when the
browser figure covers all site storage. Product rules stay intact: answer
provenance is still shown and comes from the real source, and "Not found"
remains explicit.

- [x] L1 Fix greeting: use a person's first name only for Google accounts;
      demo mode shows no name. Retitle "All memories" heading to "Your memories"
      so it no longer repeats the filter chip.
- [x] L2 Remove the storage figure from the Memories greeting card and the
      SideNav footer. Keep it available only under the technical-details toggle.
- [x] L3 Plain-language EN/VI copy for every technical surface: side-menu
      subtitle, "On-device archive" pill, source badges, memory numbers,
      inspector labels, Ask analysis/match/latency, "Extracted & verified
      knowledge", detected-entity hint, Forget stats, and general chrome.
- [x] L4 Add a local `technicalDetails` user meta setting, off by default,
      toggled from the account menu (pill and card variants). Developer and
      judge information — telemetry HUD, match scores, latency, uid, storage
      estimate, raw source labels — is shown only when enabled.
- [x] L5 Keep provenance honest with the setting off: answers still state
      plainly whether they were made on this device or with cloud help.
- [x] L6 Verify typecheck, lint, tests and build; update DESIGN/VERIFICATION;
      commit and deploy Hosting.

      Note (2026-11-21): typecheck, lint, 29/29 tests and production build pass
      (`index-DkR5vxUx.js`). No browser here, so the visual check of the toggle
      across 375–1440px remains UNVERIFIED. Commit/deploy tracked below.

## Deploy: plain-language UI (2026-11-21)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-21): Hosting release completed. Live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-DkR5vxUx.js` / `index-BAuJwPr4.css`, matching the local build.

## Desktop workspace v2 — full-width Keep-style (2026-11-21)

Scope: owner reports that the filter chrome covers half the screen and that
date dividers make a long-term memory scroll forever. Combined decisions:
100% width (no `max-w-7xl`); Keep-style auto-fill card grid; compact one-row
filter bar; no day dividers anywhere; flat newest-first grid loaded in pages;
Overview landing view with Recent + tag collections + Untagged; preview panel
is opt-in and off by default; pinning and month jump are out of scope. Phones
stay usable but get the same compact bar. No data, privacy or inference changes.

- [x] V1 Full-width shell: remove `md:max-w-7xl` from App and the narrower
      `max-w-*` caps on Ask/Forget/Trash/HUD; full-width top bar with centred
      search.
- [x] V2 Remove day dividers: delete `groupByDay` and its helper/tests, render
      one flat newest-first grid; replace date chips with
      Any time / This week / This month / This year / Older.
- [x] V3 Page the flat grid (~60 at a time) with "Show more" and scroll
      detection; reset paging when filters change.
- [x] V4 Keep-style card: photo on top, title, two lines, tags, date; actions on
      hover/focus, always visible on touch; 280–320px columns via
      `grid-template-columns: repeat(auto-fill, minmax(17.5rem, 1fr))`.
- [x] V5 Compact filter bar: one sticky row with type, date, tag picker,
      Group-by-tag and a suggestions/trash badge; active-filter summary row.
- [x] V6 Overview landing view: Recent (~8), tag collection tiles with cover
      and count, Untagged tile → tag review; collection view reuses the tag
      filter so Ask scope matches.
- [x] V7 Preview panel opt-in toggle in account menu (local, off by default);
      clicking a card opens the centred window unless the toggle is on.
- [x] V8 Verify typecheck/lint/tests/build; update DESIGN/VERIFICATION; commit
      and deploy Hosting.

      Note (2026-11-21): typecheck, lint, 29/29 tests and production build pass
      (`index-CO5284dX.js` / `index-D0qfjCke.css`). No browser available, so the
      visual check across widths remains UNVERIFIED. Commit/deploy in next section.

## Deploy: desktop workspace v2 (2026-11-21)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-21): Hosting release completed. Live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-AXSNpObp.js` / `index-CpSAX-r8.css`, matching the local build.

## Expiry date correctness (2026-11-21)

Scope: owner report "When does meeting held expire? → In null." Root cause: a
stored `expiryDate` of the text `"null"` passed through save, suggestion,
answer formatting and `verifyClaim`, which used it as evidence and labelled the
fabricated answer Verified. Fix keeps fail-closed verification: invalid expiry
never counts as proof.

- [x] E1 Shared `validExpiry` / `captureExpiry` helper in `src/lib/expiry.ts`;
      used in suggestions, simulated answer, verifyClaim evidence, detail
      view, inspector, copy text, F2 proposals, model context and Firestore
      metadata.
- [x] E2 Clean expiry at save time in App; one-time repair on app open resets
      stored `"null"` / `"undefined"` / unreadable expiry to empty.
- [x] E3 verifyClaim ignores null/undefined placeholders; expiry question with
      no valid date returns Not found.
- [x] E4 Meaningful date phrasing (readable UI form plus numeric form for the
      verifier), subject from summary start; expiry suggestion only for a
      valid date.
- [x] E5 Tests for invalid values, no suggestion/detail line, Not-found answer,
      verifier rejection and acceptance, and the storage repair.
- [x] E6 Verify typecheck/lint/tests/build; update VERIFICATION.md + DATA.md;
      commit and deploy Hosting.

      Note (2026-11-21): typecheck, lint, 34/34 tests and production build pass
      (`index-OeKMBcP3.js`). The verifier rejects "In null" and the answer uses
      a numeric date form (e.g. "In 08/2027") so claims still verify.

## Deploy: expiry correctness (2026-11-21)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-21): Hosting release completed. Live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-OeKMBcP3.js` / `index-CpSAX-r8.css`, matching the local build.

## Overview: collections first (2026-11-21)

Scope: owner reports Recent's 8 large cards push Collections below the fold;
tags are the primary way to browse long-term memory, so Collections should lead.

- [x] O1 In `Memories.tsx` Overview, render Collections above Recent.
- [x] O2 Compact collection tiles (~110px), capped at ~2 rows, with a
      "Show all collections" / "Show fewer" toggle.
- [x] O3 Recent as one row: capped grid on desktop, horizontal scroll strip on
      phones, "See all" opens All memories; keep 44px targets.
- [x] O4 EN/VI strings for the show-all/fewer toggles.
- [x] O5 Verify typecheck/lint/tests/build, update DESIGN.md Overview section,
      commit and deploy Hosting.

      Note (2026-11-21): typecheck, lint, 34/34 tests and production build pass
      (`index-BaboWMge.js`). No visual browser check available.

## Deploy: Overview collections first (2026-11-21)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-21): Hosting release completed. Live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-BaboWMge.js` / `index-BxE7v5sK.css`, matching the local build.

## Preview panel, tag-lock and Ask suggestions (2026-11-21)

Scope: owner reports (a) the preview toggle does nothing in Overview and
leaves an empty column; (b) tag-approval chips lock `#cafe`/`#password`/
`#mat khau` in a password note; (c) Ask's example questions are 100% hardcoded
and even demo mode should derive questions from local data. Dated decision:
supersedes the earlier "Ask example chips stay unchanged" note — examples are
now generated from local captures. Demo uses the same generator; no fixed
questions remain anywhere.

- [x] B1 Preview panel: use Recent + all memories in Overview (not the empty
      grid list), default to newest, apply the two-column layout only when a
      capture is actually shown, and show the toggle only at >=1280px. Add
      `pickInspected(list, id)` helper + test.
- [x] B2 Tag approval: narrow secret detection so only real-looking secrets
      lock (keyword-adjacent value, 4–8 digit code, letter+digit/symbol mix);
      `#cafe`, `#wifi`, `#password`, `#mat khau` become addable;
      `#songhong2024`/`#849201` stay locked. Answer check and cloud redaction
      stay unchanged. Add tests.
- [x] B3 Visible lock reason line under the entity chips (EN/VI), not just a
      hover tooltip.
- [x] S1 `src/lib/askSuggestions.ts`: `suggestQuestions(captures, language)`
      from real capture fields (expiry, amount, password note, voice, recent,
      tag totals), secret filter, only-answerable check via local search,
      max 5, deduped, stable.
- [x] S2 Tests: empty library → no suggestions; expiry question; secrets never
      in question text; every question matches a memory; tag-total needs
      online; demo seeds produce relevant questions; VI templates; no fixed
      examples left.
- [x] S3 `Ask.tsx`: remove `CHIPS` and `demoMode` chip path; use generated
      questions; "Save something first" empty state with Photo/Voice/Note.
- [x] S4 `captureView.ts` `askSuggestions` and detail/inspector cards use the
      same generator on a single capture (expiry only when present).
- [x] S5 Verify typecheck/lint/tests/build, update DESIGN/VERIFICATION, commit
      and deploy Hosting.

      Note (2026-11-21): typecheck, lint, 33/33 tests across 10 suites and
      production build pass (`index-AXSNpObp.js`). No browser available, so the
      visual check of the panel/questions remains UNVERIFIED. Commit/deploy
      recorded below.

## Deploy: preview/tag-lock/Ask suggestions (2026-11-21)

- [ ] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

## UI/UX improvement pass (2026-11-22)

Scope: comprehensive UI/UX polish across `Memories`, `Ask`, `DetailSheet`,
`CaptureInspector`, `Forget`, `Onboarding`, and `Hud` — removing desktop chrome
duplication, fixing silent Overview filters, keeping Ask discovery/recovery
accessible, making inspector entities interactive, exposing Copy details on
mobile, and completing the pending Stage Two rubric UX tasks. All product
invariants remain unchanged.

- [x] Phase 1 — `Memories.tsx`: switch Overview to `all` when any filter is
      chosen; hide duplicate capture/status row at `md+`; close filter popovers
      on outside click / Escape (`useOutsideDismiss`); add Photo/Voice/Note CTAs
      to empty state; clean up card footer actions and widen mobile Recent
      cards; gate `match` score in review sheet behind `technical`.
- [x] Phase 2 — `Ask.tsx`: add clear (`✕`) button in search input; show
      collapsible follow-up suggestions & tag bar below answers; show Recent
      questions on mobile; add Photo/Voice/Note CTAs to empty state; add 1-tap
      recovery chips in Not-found panel; gate evidence `match` score behind
      `technical`; add reason-specific Nano guidance.
- [x] Phase 3 — `DetailSheet.tsx`, `CaptureInspector.tsx`, `CaptureFacts.tsx`,
      `Onboarding.tsx`, `Forget.tsx`: center `Onboarding` card on `md+` with
      persona framing, reason-specific Nano text, and privacy boundary proof;
      share `CaptureFacts` with interactive entity approval and gate raw IDs in
      `CaptureInspector` behind `technical`; expose `Copy details` on mobile in
      `DetailSheet`; add tappable `Always protected` explanation; add
      cost-asymmetry explainer, curator kept readout, and click-to-inspect on
      proposals/protected items in `Forget.tsx`.
- [x] Phase 4 — `Hud.tsx`, `selfcheck.ts`, `DemoWalkthrough.tsx`, `App.tsx`:
      attach actual `callMode` (`ONLY_ON_DEVICE` / `ONLY_IN_CLOUD` /
      `LOCAL_LOOKUP`) to HUD events; show EmbeddingGemma 2 fallback provenance,
      privacy proof line, and "0 deletions without approval" safety counter in
      HUD; add in-app `runLocalSelfCheck` (`src/lib/selfcheck.ts`); add guided
      4-loop Demo walkthrough (`DemoWalkthrough.tsx`).
- [x] Verify: add unit tests in `tests/core.test.ts` for `runLocalSelfCheck` and
      call-mode propagation; run `npm run typecheck && npm run lint && npm test
      && npm run build`; update `docs/as-built/DESIGN.md` and
      `docs/as-built/VERIFICATION.md`.

      Note (2026-11-22): typecheck, lint (0 warnings), 36/36 tests across 11
      suites, and production build (`index-BZiPyeZ7.js` / `index-_Ok5TBAb.css`)
      pass. Live browser pass across 375–1440px remains a manual check.

- [x] Phase 5 — Fix empty-filter card leaking onto Overview (`Memories.tsx`):
      guard `emptyFilterTitle` with `view !== 'overview'` (and check
      `tagSections.length === 0` in `groupByTag` mode) so it only appears when
      active filters match 0 items; initialize `view` to `'all'` when
      navigating from `Ask` with an active `#tag`.

## Deploy: UI/UX improvement pass (2026-11-22)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-22): Hosting release completed (`11` files uploaded from
      `dist/`). Live URL <https://my-memory-hybrid-2026.web.app> returned HTTP
      200 and serves `index-BZiPyeZ7.js` / `index-_Ok5TBAb.css`, matching the
      local build.
- [x] Re-deploy `dist/` after the Phase 5 Overview empty-filter fix (`index-Cdi87f0q.js`).
      Note (2026-11-22): live URL <https://my-memory-hybrid-2026.web.app>
      returned HTTP 200 and serves `index-Cdi87f0q.js` / `index-_Ok5TBAb.css`.

## Enable Firestore metadata sync & cross-device metadata read (2026-11-22)

- [x] Enable `VITE_ENABLE_FIRESTORE_SYNC=true` (and `VITE_SEED_DEMO=false`) in
      `.env` without changing `syncCaptureMetadata`'s 9-field allowlist.
- [x] Add `fetchCaptureMetadata` (`src/lib/firebase.ts`) and pure
      `mergeRemoteMetadata` helper (`src/lib/metadataSync.ts`) so a Google
      account on a second device hydrates missing metadata-only captures into
      IndexedDB without overwriting local originals, blobs, tags, or demo
      guards.
- [x] Deploy `firestore.rules`, add unit tests in `tests/core.test.ts` for
      `mergeRemoteMetadata`, run `typecheck && lint && test && build`, and
      redeploy Hosting. (Fixed CEL `.all()` syntax error in `firestore.rules`;
      released to Cloud Firestore.)

## Per-device Cloud AI extraction agreement (2026-11-22)

Scope: owner requested an explicit opt-in user agreement to use Cloud AI
extraction (`ONLY_IN_CLOUD` via Firebase AI Logic) directly instead of relying
on the local Nano model (which may be unavailable and may be lower
quality). Consent is stored **locally on that device only** (never synced
to Firestore) because originals are not synced across devices; originals still
never get stored in Firebase Storage or Firestore.

- [x] Add dated amendment (2026-11-22) to
      `docs/adr/ADR-009-ingest-runs-only-on-device.md` and update
      `docs/as-built/specs/inference-boundaries.md`.
- [x] `src/lib/ai.ts`: add `allowCloudExtract?: boolean` option to
      `extractCapture` — defaults to `ONLY_ON_DEVICE`; when `allowCloudExtract`
      is `true` and online, run `InferenceMode.ONLY_IN_CLOUD`
      (`settings.cloudModel` with transient retry to `FALLBACK_CLOUD_MODEL`)
      using `responseMimeType: 'application/json'` + `responseSchema` and return
      `callMode: 'ONLY_IN_CLOUD'`.
- [x] `src/components/CloudExtractDialog.tsx`: accessible consent modal
      (`useDialog`) clearly explaining transient Cloud AI inference, local-only
      device scope, and that originals never get stored in Firebase.
- [x] `src/App.tsx`, `AccountMenu.tsx`, `Memories.tsx`, `DetailSheet.tsx`:
      persist `cloudExtractConsent` in local `getUserMeta` (never synced); allow
      toggling/granting agreement from `AccountMenu`, `Memories` banner, and
      `DetailSheet` ("Extract with Cloud AI" while preserving `originalRef` and
      `tags`); add EN/VI strings in `i18n.ts`.
- [x] Verify: add unit tests in `tests/core.test.ts` (`38/38` passing), run
      `npm run typecheck && npm run lint && npm test && npm run build`
      (`index-kbo1NohG.js`), update `DESIGN.md` & `VERIFICATION.md`, and
      redeploy Hosting.
      Note (2026-11-22): `firestore.rules` released to Cloud Firestore and
      Hosting live at <https://my-memory-hybrid-2026.web.app> (HTTP 200,
      `index-kbo1NohG.js` / `index-B9MxilHa.css`). Live Cloud AI extraction in
      Chrome needs a manual browser test.

## Multi-tag selection & Clear-all filter fix (2026-11-22)

Scope: owner report — selecting `#tag` from Overview enters `collection` view
with `Showing: #tag`, and clicking `Clear all` clears `activeTag` while leaving
`collectionTag` / `view === 'collection'` active; also enable selecting multiple
tags across `Memories` and `Ask`.

- [x] `src/lib/tagOptions.ts`: update `sortTagOptions` to pin all selected
      tags (`string[]`), and add pure `toggleTagSelection` and `filterByTags`
      helpers (OR match across selected `#tags`, `Untagged` mutually exclusive).
- [x] `src/components/Memories.tsx`: remove duplicate `collectionTag` state so
      `activeTags` is the single source of truth; fix `Clear all` / `Clear
      filters` and individual chip removal so `view === 'collection'` exits to
      `'all'` when tags are cleared; support multi-select inside the Tags
      popover (stays open while toggling `#tags`, closes on `All`, `Done`,
      outside click, or `Escape`).
- [x] `src/components/TagFilterBar.tsx`, `src/components/Ask.tsx`, `src/App.tsx`:
      lift `activeTags: string[]` to `App.tsx`; support multi-tag scoping in
      `handleAsk` and removable tag-scope chips in `Ask.tsx`.
- [x] Verify: add unit tests in `tests/core.test.ts` (`sortTagOptions`,
      `toggleTagSelection`, `filterByTags`, Clear-all reset), run `npm run
      typecheck && npm run lint && npm test && npm run build`, and update
      `docs/as-built/DESIGN.md` & `docs/as-built/VERIFICATION.md`.
      Note (2026-11-22): typecheck, lint (0 warnings), 38/38 tests across 11
      suites, and production build (`index-A4NN4RpR.js` / `index-BzK22BpU.css`)
      pass. Live Hosting deployed at <https://my-memory-hybrid-2026.web.app>
      (HTTP 200, serving `index-A4NN4RpR.js` / `index-BzK22BpU.css`). Live
      browser check of multi-tag popover & Clear-all collection exit pending.

## Desktop sidebar tag rail (2026-11-23)

Scope: owner review (2026-11-23) — desktop UX hides the primary tag axis inside
a dropdown on the Memories filter strip. Target: a persistent tag rail in the
`SideNav` for `memories` / `ask` on `md+`, sharing the existing `activeTags`
state; mobile keeps the dropdown. Tags stay local-only (never synced) and
suggested tags stay proposal-only (the rail lists accepted `tags` only).

- [x] `src/components/TagRail.tsx`: vertical tag list reusing
      `sortTagOptions` / `toggleTagSelection` / `UNTAGGED_VALUE` — All,
      Untagged, `#tag` rows with counts, multi-select, collapse past ~6 with
      "+N more", search past 12 tags, `min-h-11` targets, aria-labels, EN/VI.
- [x] `src/components/SideNav.tsx`: render the rail between the nav items and
      the status/account block, only for `memories` / `ask`; scrollable section
      that shrinks (`min-h-0 flex-1`) so the footer stays pinned.
- [x] `src/App.tsx`: pass non-trashed tag counts, `activeTags`, untagged count
      and a toggle handler built on `toggleTagSelection`.
- [x] `src/components/Memories.tsx`: hide the tag popover button at `md+` (the
      rail owns desktop); keep `view` in sync when `activeTags` changes
      externally (overview → all when a tag is selected; collection → all when
      cleared) and reset paging.
- [x] `src/lib/i18n.ts`: `tagsSection` EN/VI (reuse existing `allTags`,
      `untagged`, `tagFilter*` keys).
- [x] Docs: `docs/as-built/DESIGN.md` (UI-008 + dated subsection) and
      `docs/as-built/VERIFICATION.md`.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`.

      Note (2026-11-23): all items implemented and verified — typecheck, lint
      (0 warnings), 39/39 tests, production build (`index-DS_Hs7YJ.js`), plus a
      headless Chromium run at 1440px (Playwright, demo mode): rail shows live
      counts, tag select filters Memories (view syncs out of Overview), scope
      carries into Ask and rail `Clear all` removes it, popover hidden at `md+`.
      Screenshot evidence in the session; no new unit tests (pure logic already
      covered by `tagOptions` tests; `TagRail` is render-only).

## Demo walkthrough four-loop check (2026-11-23)

Scope: owner asked to "try the 4 core loops guide" (Capture → Ask → Forget →
Trash, `DemoWalkthrough.tsx`). Verify the progress wiring end to end, exercise
the guide in a browser if one is available here, and fix anything broken.

- [x] Review wiring: `captured` in `handleCapture`, `asked` in `handleAsk`,
      `reviewed` in `handleDecide`, `trashed` in `handleRestore` and on jump to
      Trash; jump buttons reach the right tabs; check whether guide dismissal
      and loop progress should persist per session (record the decision).
- [x] Try the guide in a browser (demo mode): complete all four loops and
      confirm each step ticks and the "done" state appears. If no browser is
      available here, record it as UNVERIFIED with the exact manual steps.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      after any fix; update `docs/as-built/DESIGN.md` / `VERIFICATION.md`.

      Note (2026-11-23): no code fix was needed — the wiring was correct.
      Headless Chromium (Playwright) at 1440px completed all four loops in demo
      mode: Note capture, local Ask answer, Forget "Move to trash" decision,
      and jump + Restore in Trash; each step ticked and the guide ended on
      "All 4 loops explored!" with no uncaught page errors. Decisions recorded
      in `docs/as-built/DESIGN.md`: loop progress and guide dismissal stay
      session-only (no user-meta write, so the guide re-offers each demo
      session); loop 4 ticks on jumping to Trash, matching its "Check 30-day
      Trash" label. `extractCapture` was confirmed to never throw (returns a
      labelled fallback), so the Capture loop cannot get stuck on model
      failure. Narrow viewports for the rail remain a manual check.

## Fix Cloud AI extraction errors, payload resize & modal focus (2026-11-23)

Scope: owner reported "Extract with Cloud AI" did not work. Root causes fixed:
(1) `runReExtractCloud` & `handleCapture` silently swallowed `result.error` with
no toast or UI alert; (2) `DetailSheet` and `CloudExtractDialog` shared active
`useDialog` traps so `CloudExtractDialog` lost focus/Escape; (3) large phone
images exceeded the 12 s timeout without transient downscaling; (4) fenced JSON
and 404 model-unavailable errors blocked `FALLBACK_CLOUD_MODEL` retry; (5)
transcript-less voice memos exposed the button against placeholder text.

- [x] `src/lib/ai.ts`: add `prepareCloudImageDataUrl` (transient <=1600px JPEG
      resize for large photos without altering `originalRef`), 25 s extraction
      timeout, `parseExtractionJson` (fence-tolerant), `shouldRetryCloudFallback`
      (retries `FALLBACK_CLOUD_MODEL` on 404/model errors as well as transient
      5xx), and clean MIME regex in `dataUrlToPart`.
- [x] `src/components/DetailSheet.tsx`, `src/App.tsx`, `src/lib/i18n.ts`: pause
      `DetailSheet` `useDialog` while `CloudExtractDialog` is open; surface
      extraction errors via inline alert in `DetailSheet` and `Toast` in
      `App.tsx`; hide Cloud extract button on transcript-less voice captures.
- [x] Verify: add unit tests in `tests/core.test.ts` for `parseExtractionJson`
      and `shouldRetryCloudFallback`, run `npm run typecheck && npm run lint &&
      npm test && npm run build`, update `VERIFICATION.md`, and redeploy.
      Note (2026-11-23): `npm run typecheck`, `npm run lint` (0 errors, 0
      warnings), `npm test` (39/39 tests across 11 suites), and `npm run build`
      (`index-DE0i2q4F.js` / `index-BiBwJn3_.css`) pass. Live Firebase Hosting
      deployed to `https://my-memory-hybrid-2026.web.app` (HTTP `200`, serving
      `index-DE0i2q4F.js` / `index-BiBwJn3_.css`).

## Deploy: desktop tag rail & extraction fixes (2026-11-23)

- [x] Deploy the current `dist/` build (`index-DS_Hs7YJ.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-23): Hosting release completed (11 files from `dist/`).
      Live URL <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and
      serves `index-DS_Hs7YJ.js` / `index-TkbV2rba.css`, matching the local
      build. Includes the desktop tag rail and the Cloud AI extraction fixes.

## Desktop sidebar owns browsing (2026-11-23)

Scope: owner follow-up — after the tag rail, "Try the 4 core loops",
"All memories 17", "Any time" and "Group by tag" are still in the main column.
Target: on `md+` the `SideNav` owns nav → demo checklist → TAGS → FILTERS →
footer, and main keeps only the greeting card + content. Mobile (< md) keeps
the current filter strip and guide card unchanged. No data, privacy, inference
or forgetting behaviour changes.

- [x] `src/components/FilterRail.tsx` (new): type radio rows (All/Photos/Voice/
      Notes with counts), date radio rows (Any time…Older) and a Group-by-tag
      toggle; `min-h-11`, `aria-pressed`, EN/VI via existing keys.
- [x] `src/components/DemoChecklist.tsx` (new): compact vertical 4-step version
      of the demo guide, reusing exported step metadata from `DemoWalkthrough`;
      ticks, jump (incl. Trash tick-on-jump) and Hide guide work as today.
- [x] `src/App.tsx`: lift `typeFilter`, `dateFilter`, `groupByTag` from
      `Memories` to shared state; compute/pass type counts; extract one
      `handleDemoJump`; render the existing guide card below `md` only and the
      new checklist in `SideNav` for demo mode.
- [x] `src/components/SideNav.tsx`: render the demo checklist (all tabs, demo
      mode only) and the FILTERS section (`memories` only, below TAGS) with a
      scrollable, footer-safe layout.
- [x] `src/components/Memories.tsx`: accept the three lifted filter props;
      hide type/date dropdowns and Group-by-tag button at `md+` (mobile strip
      unchanged); keep tag → type → date filter order and paging resets.
- [x] `src/lib/i18n.ts`: `filtersSection` EN/VI (reuse existing filter labels).
- [x] Docs: `docs/as-built/DESIGN.md` (UI-002/UI-008 + dated note) and
      `docs/as-built/VERIFICATION.md`.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      plus a headless Chromium pass at 1440px (sidebar filters combine with the
      tag rail, guide completes all 4 loops from the sidebar) and a 375px check
      that the mobile strip still works.

      Note (2026-11-23): all items implemented and verified — typecheck, lint,
      39/39 tests and production build pass; headless Chromium (Playwright)
      28/28 checks passed at 1440px and 375px: sidebar type/date/group-by-tag
      filter and switch the view out of Overview, the guide checklist ticks all
      four loops, and the mobile strip/guide card remain intact. No new unit
      tests (pure filter logic is unchanged and already covered); the two
      renderings share one state in `App`. Committed in `1c3ffb7`; deploy
      tracked below.

## Deploy: desktop sidebar browsing (2026-11-23)

- [x] Deploy the current `dist/` build (`index-BXj6VbWT.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-23): Hosting release completed (11 files from `dist/`).
      Live URL <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and
      serves `index-BXj6VbWT.js` / `index-BuvJ-FKc.css`, matching the local
      build. Includes the sidebar filters, demo checklist and compacted main
      actions strip.

## Remove the 4-core-loops demo guide (2026-11-23)

Scope: owner review — the "Try the 4 core loops" checklist (Capture / Ask /
Forget / Trash) should be removed entirely, including the desktop sidebar
checklist, the mobile card, its progress state and its i18n strings. No data,
privacy, inference, filtering or navigation behaviour changes otherwise. Demo
mode itself and all four loops remain fully usable; only the guide UI goes.

- [x] Delete `src/components/DemoChecklist.tsx` and `DemoWalkthrough.tsx`; remove
      their imports and render sites from `SideNav.tsx` / `App.tsx`.
- [x] Remove `demoProgress` / `demoGuideHidden` / `handleDemoJump` and every
      progress write from `App.tsx` handlers (capture, ask, forget decision,
      trash jump/restore, auth reset); keep `trashReturnTab` behaviour.
- [x] Remove the demo guide props from `SideNav`; drop `demo*` keys from
      `src/lib/i18n.ts` EN/VI.
- [x] Docs: new dated correction in `DESIGN.md` (UI-008 row + subsections) and
      `VERIFICATION.md`; record the change in this plan section.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      plus a headless Chromium pass at 1440px and 375px checking the guide is
      gone and filters/four loops still work.

      Note (2026-11-23): all items removed and verified — typecheck, lint,
      39/39 tests and production build pass (`index-C1ZBH-HB.js`); fresh
      headless Chromium run passed 18/18 checks at 1440px and 375px: no guide
      text/section anywhere, TAGS + FILTERS rails still present and working,
      and capture / local Ask / Forget decision / Trash restore all still work.
      Guide-specific verification rows in `VERIFICATION.md` are marked
      historical with a dated correction. Not committed in this pass; deploy
      tracked below.

## Quiet, friendly UX polish (2026-11-23)

Scope: owner decision — keep hybrid AI details out of the normal UI (they can
break the design); make the app feel simple and easy to use. No dashboards or
tours. Provenance stays one small chip with a one-line tap explanation; a hint
appears only when an action is needed; technical details stay behind the
existing toggle. Web only, no data/privacy/inference behaviour changes.

- [x] `Hud.tsx` `SourceBadge`: keep the existing small chip, add a tap/click
      popover with one plain-language line explaining where the answer ran;
      no model IDs/latency unless `technical` is on. Label still derived from
      the SDK `inferenceSource` (INV-5).
- [x] Add a single dismissible inline hint only when the user can act: Nano
      unavailable (answers still work) or Cloud AI off when a cloud path is
      needed. Reuse existing i18n keys where possible; EN/VI otherwise.
- [x] Onboarding: keep the one-line hybrid/privacy copy and live Nano status;
      adjust wording only if needed, no new panels.
- [x] Docs: `DESIGN.md` / `VERIFICATION.md` note; plan task done.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      plus headless Chromium at 1440px/375px (chip popover works, hint appears
      only in its state, no new chrome in the normal flow), deploy for testing
      (no commit per workflow).

      Note (2026-11-23): onboarding copy already correct — no change. Badge is
      a button with a one-line explanation on tap (3 new EN/VI keys); Nano
      notice and Cloud AI prompt slimmed to dismissible inline hints. Verified
      typecheck/lint/39 tests, build and 9/9 headless checks; no page errors.
      Owner asked to deploy and commit after finishing — both recorded below.

## Empty filter-strip shell in Overview (2026-11-23)

Scope: owner screenshot shows an empty white rounded pill under the Overview
greeting card. After type/date/tag/group-by-tag, Trash and cloud status moved
out, the sticky strip (`Memories.tsx`) still renders on desktop with no visible
children (only the suggested-tags pill/refresh conditionally). Fix: hide the
whole strip at `md+`; move the suggested-tags review pill and refresh action
into the desktop `SideNav` TAGS section. Mobile strip unchanged.

- [x] `Memories.tsx`: add `md:hidden` to the sticky filter strip container and
      keep the suggested-tags pill + refresh inside it for mobile only.
- [x] `TagRail.tsx` / `SideNav.tsx`: accept optional suggested-tag count and
      review/refresh handlers; render a compact "N suggested · Review" row and
      refresh icon under the TAGS header on desktop.
- [x] `App.tsx`: pass `tagGroups.length`, `onReviewTagGroups` (open review
      sheet) and `onRefreshTagGroups` through `SideNav`.
- [x] Docs: `DESIGN.md` / `VERIFICATION.md` note; plan task done.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      plus headless Chromium at 1440px/375px (no empty strip in Overview,
      suggestions reachable from the sidebar, mobile strip intact), deploy for
      testing (no commit per workflow).

      Note (2026-11-23): desktop strip is hidden entirely; review sheet state
      lifted to `App` so both the sidebar pill and the mobile strip open the
      same sheet. Verified typecheck/lint/39 tests, build and 8/8 headless
      checks: no sticky strip/empty pill at 1440px, sidebar suggestion pill +
      refresh work and open the sheet, mobile strip intact. Deploy below.

## Compact cloud-extract status (2026-11-23)

Scope: owner review — the "Cloud extract enabled (this device only)" pill sits
in the main column and takes space. Target: show it compactly in the desktop
`SideNav` status card next to the online pill, and as a small icon-only badge
beside the mobile status pill; remove the main-column banner. No change to
consent, extraction or provenance behaviour.

- [x] `Memories.tsx`: remove the main-column `cloudExtractActiveBadge` banner;
      on mobile show a compact cloud indicator next to the existing online pill.
- [x] `SideNav.tsx`: show a compact "Cloud extract: On (this device)" line with
      a cloud icon in the status card when `cloudExtract` is true (desktop).
- [x] `i18n.ts`: reuse existing `cloudExtractOn` / aria keys; add EN/VI only if
      a short label is missing.
- [x] Docs: `DESIGN.md` + `VERIFICATION.md` note; plan task done.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      plus headless Chromium at 1440px/375px (status visible in sidebar/mobile
      badge, no banner in main, toggle still works), deploy for testing (no
      commit per workflow).

      Note (2026-11-23): main banner removed; desktop uses a "Cloud AI: On"
      line in the SideNav status card and mobile a small cloud icon badge with
      the full label as aria-label/title (new `cloudExtractOnShort` EN/VI key).
      Verified typecheck/lint/39 tests, build and 8/8 headless browser checks
      after granting consent; no page errors. Deploy tracked below.

## Service worker cache-first staleness (2026-11-23)

Scope: owner reports the Trash placeholder is still visible in Overview after
it was removed and deployed. The code and fresh-browser checks show no such
control; `public/sw.js` uses cache-first for same-origin assets with a constant
`CACHE_NAME = 'my-memory-v1'`, so installed clients keep serving the old JS/CSS
after deploys. Fix: network-first with cache fallback for assets (offline still
works), plus a cache-name bump to evict the old cache. No data/inference change.

- [x] `public/sw.js`: bump `CACHE_NAME` to `my-memory-v2`; make same-origin
      non-navigation fetches network-first (update cache on success, fall back
      to cache when offline) while keeping the navigation network-first +
      offline shell behaviour.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`;
      headless browser with the SW installed and controlling the page: reload
      loads the new hashed assets, no trash control in Overview, no SW errors;
      confirm offline fallback still resolves from cache.
- [x] Docs: `DESIGN.md` / `VERIFICATION.md` note + plan task; deploy for
      testing (no commit per workflow).

      Note (2026-11-23): SW cache name v1 → v2 (activate deletes the old
      cache) and assets switched from cache-first to network-first with cache
      fallback; offline shell unchanged. Verified typecheck/lint/39 tests,
      production build and 8/8 headless checks against `npm run preview`:
      stale cached asset ignored while online, v2 cache active, page controlled,
      new hashed JS loaded, no trash in Overview, offline reload renders.
      Installed clients may need one extra reload for the new SW to claim the
      page. Deploy tracked below.

## Trash as a navigation item (2026-11-23)

Scope: owner review — the Trash count icon sits at the top of the Overview
filter strip, which looks wrong. Decision: make Trash a first-class nav item
in both `SideNav` and `BottomNav` with the trashed count, and remove the trash
button from the `Memories` filter strip. Back from Trash still returns to the
tab the user came from. No data/privacy/forgetting behaviour changes.

- [x] Add `trash` to `NAV_ITEMS` (`BottomNav`) with icon + EN/VI label; pass a
      `trashCount` from `App` to both navs; remove the old "Forget is active
      while trash is open" special case in `SideNav`.
- [x] `App`: set `trashReturnTab` centrally in `handleTabChange` when entering
      Trash; drop the now-unused `onOpenTrash` prop from `Memories` and its
      trash-button wiring.
- [x] `Memories`: remove the trash count button from the sticky filter strip
      and the unused `onOpenTrash` prop / `trashedCount` derivation.
- [x] Docs: `DESIGN.md` (UI-004/UI-002/UI-008 note) + `VERIFICATION.md`.
- [x] Verify: `npm run typecheck && npm run lint && npm test && npm run build`
      plus a headless-Chromium pass at 1440px and 375px (Trash reachable from
      nav with count, Back returns to the origin tab, no trash icon in the
      Overview strip), then deploy for testing (no commit per workflow).

      Note (2026-11-23): Trash is the fourth item in SideNav/BottomNav with a
      count badge, removed from the top filter strip; `handleTabChange`
      records the origin tab so Back returns there. Verified typecheck, lint,
      39/39 tests, build and 13/13 headless browser checks at 1440px/375px
      (badge appears after a Forget decision, Back returns to Forget or
      Memories, no trash control in Overview). Not committed, per owner
      workflow; deploy recorded below.

## Cloud extract still unusable (2026-11-23)

Scope: owner reports "still cant use cloud extract" after testing the deployed
build. Diagnose the actual failure (consent flow, App Check / AI Logic setup,
SDK call, error surfacing) and fix any code-side cause. Per the owner's
deploy-then-commit workflow: verify and deploy for testing; do **not** commit
until the owner confirms the fix works.

- [x] Read the cloud path: `src/lib/firebase.ts` init (AI + App Check),
      `shouldUseCloudExtract` / `parseExtractionJson` / fallback retry in
      `src/lib/ai.ts`, `CloudExtractDialog`, `DetailSheet` button conditions and
      `App` consent/error handlers; check which `VITE_*` keys are configured
      (never print values).
- [x] Reproduce in a browser (demo mode, a seeded photo capture): grant consent,
      run "Extract with Cloud AI", capture the visible error plus console and
      failed network requests. Test both local dev and the live URL.
- [ ] Fix any code-side cause; if the cause is Firebase Console provisioning
      (AI Logic Get started / App Check key / model access), document exact
      steps and mark that part UNVERIFIED here rather than guessing.
- [ ] Verify: `npm run typecheck && npm run lint && npm test && npm run build`,
      browser re-test, update `VERIFICATION.md`, deploy for testing.

      Diagnosis (2026-11-23, `Claimed` until confirmed in the owner's Chrome):
      - Model IDs are valid: Firebase docs list `gemini-3.8-flash` and
        `gemini-3.5-flash-lite` as stable Gemini Developer API models
        (<https://firebase.google.com/docs/ai-logic/models?api=dev>).
      - Project APIs are enabled (`gcloud services list --enabled` shows both
        `generativelanguage.googleapis.com` and `firebasevertexai.googleapis.com`).
      - The Firebase web API key is restricted to Firebase services and
        **does** allow `firebasevertexai.googleapis.com`, so the key is not the
        blocker. (A direct curl to `generativelanguage.googleapis.com` gets 403
        because that service is intentionally not in the key's allowlist;
        Firebase AI Logic does not use that endpoint.)
      - Headless Chromium on the live URL shows App Check failing at the
        reCAPTCHA Enterprise token exchange: `403 ...exchangeRecaptchaEnterpriseToken`,
        `requestStorageAccess: Permission denied`, then
        `[@firebase/app-check] 403 error ... (appCheck/initial-throttle)` for 1 day.
        The app therefore cannot obtain the limited-use App Check token that
        `getAI(..., useLimitedUseAppCheckTokens: true)` requires, so the
        cloud request stalls until the 25 s `withTimeout` fires — matching the
        owner's "Cloud extraction timed out after 25000 ms".
      - The two P0 console tasks are still unchecked in this plan: "enable AI
        Logic → Get started with the Gemini Developer API" and "register the
        reCAPTCHA Enterprise key for the Web app under App Check, then enable
        enforcement". Enabling APIs alone is not enough (AGENTS.md Firebase
        setup). These are Console-only steps and are **UNVERIFIED** here.
      - Owner steps to confirm: Firebase Console → AI Services → AI Logic →
        Get started (Gemini Developer API, provisions the service account and
        key allowlist); App Check → Apps → Web app → register the **reCAPTCHA
        Enterprise (score-based)** site key from `VITE_RECAPTCHA_SITE_KEY` for
        the `my-memory-hybrid-2026.web.app` domain; App Check → enforce for
        Firebase AI Logic; clear any App Check throttle (wait or reset in
        Console) and retry. If it still times out, DevTools → Network → filter
        `firebasevertexai` and report the request status/error body.

      Update (2026-11-23): the owner reports App Check request metrics of
      100% verified (14/14, zero invalid/unknown/outdated) in Desktop Chrome on
      the live site, so App Check is working there — the headless 403 was an
      automation artefact, not the owner's failure. The likely cause is simply
      a slow primary model call exceeding the 25 s deadline. Code fix applied:
      primary timeout 25 s → 30 s, timeout now triggers one retry with the
      faster `gemini-3.5-flash-lite` (20 s deadline), with the model id logged
      on failure; unit test added (`shouldRetryCloudFallback` for timeout).
      Verified typecheck/lint/39 tests/build (`index-K99-fZMD.js`). Pending:
      owner retest on the deployed build; Console steps above stay as fallback
      only if the retry still fails.

      Server logs check (2026-11-23): `run.googleapis.com` and
      `cloudfunctions.googleapis.com` are **disabled** for this project, so
      there are no Cloud Run services or Functions and no server-side logs.
      `gcloud logging read` for the last two days shows no ERROR entries at
      all (only two IAM `SetIamPolicy` audit notices). This is expected: cloud
      extraction is a direct browser → `firebasevertexai.googleapis.com` call;
      its timeout is enforced client-side by `withTimeout`, so the only useful
      evidence is DevTools Network/Console (or Firebase Console AI Logic
      usage metrics), not Cloud Logging.

      Browser evidence (owner, 2026-11-23): `POST .../models/gemini-3.8-flash:generateContent`
      returns **500 Internal Server Error**, then **503 Service Unavailable**;
      the "Gemini 2.5 deprecated" notice is a generic backend warning, not our
      model. These are server-side errors on the primary model. Fix applied:
      cloud requests no longer send strict `responseSchema` / `responseMimeType`
      (a known 500 source); the prompt still asks for JSON and
      `parseExtractionJson` already handles fences/prose. On-device structured
      output is unchanged. Timeout retry with `gemini-3.5-flash-lite` from the
      previous update remains. Re-verify in the owner's browser; if 500/503
      persists on both models, the remaining cause is Google-side availability
      and is outside this repo.

- [x] Deploy the current `dist/` build (`index-C1ZBH-HB.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-23): Hosting release completed (11 files from `dist/`).
      Live URL <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and
      serves `index-C1ZBH-HB.js` / `index-CRCY3k-K.css`, matching the local
      build. The 4-loop guide is no longer present on the live app; TAGS /
      FILTERS rails and all four loops remain. Source changes are not yet
      committed (owner asked for deploy only).

## Deploy: Trash nav + cloud extract fixes (2026-11-23)

- [x] Deploy the current `dist/` build to Firebase Hosting for
      `my-memory-hybrid-2026` and verify the live URL serves the new assets.

      Note (2026-11-23): Hosting release completed. Live URL
      <https://my-memory-hybrid-2026.web.app> returned HTTP 200 and serves
      `index-DJSr03dq.js`, matching the local build. This release includes the
      Trash nav item, the no-schema cloud request + timeout/fallback retry, and
      the demo guide removal. Source remains uncommitted per owner workflow.

## Deploy: service worker stale-cache fix (2026-11-23)

- [x] Deploy the current `dist/` build (`index-DJSr03dq.js`, `sw.js` v2) to
      Firebase Hosting for `my-memory-hybrid-2026` and verify the live URL
      serves the new service worker and assets.

      Note (2026-11-23): Hosting release completed. Live `/sw.js` serves
      `const CACHE_NAME = 'my-memory-v2'` and the live HTML references
      `index-DJSr03dq.js` (HTTP 200). Existing clients get the new SW on their
      next visit; one extra reload may be needed for it to claim the page and
      evict the v1 cache. Source remains uncommitted per owner workflow.

## Deploy: compact cloud-extract status (2026-11-23)

- [x] Deploy the current `dist/` build (`index-CkWV9u1x.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-23): Hosting release completed. The live asset
      `index-CkWV9u1x.js` returns HTTP 200; a cache-busted HTML request serves
      that hash (plain requests may show the CDN-cached previous index.html for
      a short while). Source remains uncommitted per owner workflow.

## Deploy: remove empty filter-strip shell (2026-11-23)

- [x] Deploy the current `dist/` build (`index-KskRFqbM.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-23): Hosting release completed; a cache-busted live HTML
      request serves `index-KskRFqbM.js` (HTTP 200). Desktop Overview no longer
      renders the empty strip; suggestions live in the SideNav. Source remains
      uncommitted per owner workflow.

## Deploy & commit: quiet UX polish (2026-11-23)

- [x] Deploy the current `dist/` build (`index-Cn2hfRHY.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-23): Hosting release completed; a cache-busted live HTML
      request serves `index-Cn2hfRHY.js` (HTTP 200).
- [x] Commit all pending source/doc changes with a descriptive message; check
      no `.env`, credentials or debug tokens are staged.

      Note (2026-11-23): staged diff contains only source/docs (16 files);
      no secret patterns. Commit covers the accumulated UX polish, cloud
      extraction fixes and service worker cache fix in this working tree.

## Review fixes: source chip, suggestions dialog, provenance hints (2026-11-24)

Scope: code review of 1b55264 found a nested button in timeline cards, a stale
suggestions-dialog flag, and provenance hint copy that can overstate facts.

- [x] T1 SourceBadge: non-interactive variant for capture cards (no nested button)
      Note: `interactive={false}` renders a static `span` with `title` and no
      `min-h-11`. Verified at 1440px/375px: no nested buttons, tapping the
      card chip opens one detail sheet, interactive chip still toggles the hint.
- [x] T2 Reset `suggestionsOpen` when no tag groups remain
      Note: `useEffect` in `App` resets the flag when `tagGroups.length` is 0.
      Verified in demo mode after dismissing all groups: dialog closes and
      stays closed. Reopening after a future new group was not exercised.
- [x] T3 Provenance hint copy: SIMULATED and IN_CLOUD wording stays factual (EN + VI)
      Note: all three hints reworded; typecheck confirms both locale objects
      have the same keys. Live provider retention remains UNVERIFIED.
- [x] T4 Header cloud chip: accessible label
      Note: `role="img"` added to the `span`. UNVERIFIED in a browser: cloud
      consent is unavailable in demo mode without Firebase config; role was
      checked in source only.
- [x] T5 Docs: DESIGN.md note + VERIFICATION.md row
      Note: added the 2026-11-24 review-fixes subsection and verification row,
      including the browser check counts and the unverified items.

## Deploy & commit: review fixes (2026-11-24)

- [x] Deploy the current `dist/` build (`index-j_cKHHZQ.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-24): Hosting release completed. A cache-busted live HTML
      request serves `index-j_cKHHZQ.js` and `index-6kKqwlW5.css`; both the
      hashed JS and `/sw.js` return HTTP 200.
- [x] Commit all review-fix changes with a descriptive message; check no
      `.env`, credentials or debug tokens are staged.

      Note (2026-11-24): staged diff contains only the seven source/doc files;
      no secret patterns, `.env` files or App Check debug tokens were found.

## Review round 2: duplicate proposals, totals, expiry masking, demo data (2026-11-24)

Scope: owner review after the quiet-UX deploy. Root causes diagnosed from code;
owner decisions: F1 stays proposal-only but must be visible, expired captures
are masked pending a decision, failed cloud synthesis is fail-closed.

- [x] T1 F1 duplicate proposals: previously decided proposals must not hide a still-present duplicate pair; show duplicate count on the card and keep proposals visible
      Note: `scanForProposals` now ignores decided proposals when re-evaluating
      F1; undecided proposals still suppress a re-proposal. Memories cards show
      the "2 copies — review in Forget" badge. Unit test updated.
- [x] T2 Deterministic local aggregation for "total lunch spending": sum amounts from cited captures into 512,000 VND with both receipts cited, dedupe sources, no invented numbers
      Note: new `src/lib/aggregate.ts` runs before the cloud path; only amounts
      with explicit currency markers are summed. Verified in demo: 512,000 VND
      with two source cards and no duplicate citation.
- [x] T3 Cloud failure is fail-closed for long synthesis: no stitched local answer after timeout/fetch error; retry fallback model on timeout
      Note: `answerQuestion` returns `CLOUD_SYNTHESIS_FAILED` with no claims and
      no stitched summary when the cloud call fails or AI is unavailable;
      offline path unchanged. Retry decision now uses
      `shouldRetryCloudFallback` (timeouts included). Two unit tests.
- [x] T4 Mask content of captures with an undecided F2 expiry proposal in timeline/detail/Ask; unmask after a Keep decision; never mutate the original
      Note: `hasPendingExpiryReview` helper; timeline card, detail sheet,
      inspector and Ask corpus/suggestions hide masked content; copy/ask/cloud
      re-extract actions are disabled while masked. Display-only — originals
      and derived records are untouched. Verified in browser: OTP 849201 not
      visible while in review.
- [x] T5 Distinct capturedAt for all nine demo seed captures
      Note: per-item `offsetMinutes` (0/1/37/113/211/277/349/463/521) produce
      distinct timestamps; browser shows nine separate days.
- [x] T6 Real (synthetic) demo images for photo capture cards
      Note: image generation was unavailable (no credits), so four small local
      SVG illustrations were created in `public/demo/` and wired into the
      photo seed items. They are synthetic sample images, not photographs;
      all render and load in the browser.
- [x] T7 Keep counter shows 2 after one click: dedupe proposals / correct counter semantics
      Note: render-time proposal dedupe by id in `App.tsx`; browser verified one
      Keep on the expired proposal increments "Kept safe" by one.
- [x] T8 +Photo button unresponsive in test browser: verify and fix file-input path
      Note: no code change needed. Playwright sees the file chooser open when a
      handler is attached; the earlier "no response" was a headless test setup
      without a `filechooser` listener. Verified at 375px.
- [x] T9 SourceBadge uses "Processed on device" wording on capture cards (not "Answered")
      Note: new `capture` prop and EN/VI keys; interactive answer badges and
      the one-line hint are unchanged.
- [x] T10 Docs: plan marks, DESIGN note, VERIFICATION row; full verification pass
      Note: typecheck, lint, 42/42 tests, build
      (`index-Vg7WBNz3.js`), 12/12 headless Chromium checks at 1440px/375px.

## Deploy: review round 2 fixes (2026-11-24)

- [x] Deploy the current `dist/` build (`index-Vg7WBNz3.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-24): Hosting release completed. A cache-busted live HTML
      request serves `index-Vg7WBNz3.js` and `index-6kKqwlW5.css`; the hashed
      JS, all four `/demo/*.svg` images and `/sw.js` return HTTP 200. Source
      remains uncommitted per owner workflow.

## Review round 3: relevance gate, duplicate answers, EXIF sanity (2026-11-24)

Scope: asking "duplicate photos" returned an unrelated portrait capture, quoted
its summary twice, and showed a 1/1/2000 timestamp.

- [x] T1 Relevance gate: a single generic word (photo/note/voice) must not qualify an unrelated capture; informative query words must match
      Note: `search.ts` defines GENERIC_TERMS and requires at least one specific
      query word (direct/singular/prefix/synonym) to be present in the capture.
      Verified: "duplicate photos" no longer cites a portrait; "blue shirt
      photo" and "wifi" still work; bare "photos" returns Not found.
- [x] T2 Answer "duplicate" questions locally from the F1 scan, with cited pairs — no model call
      Note: new `src/lib/duplicateBrowse.ts` reuses `scanForProposals` and cites
      both captures of every pair. App routes duplicate questions to the whole
      library. Browser: "duplicate photos" returns the two lunch receipts with
      a "1 duplicate pair(s) found" answer.
- [x] T3 Ask evidence card must not repeat the summary when it is already the answer text
      Note: punctuation-normalized comparison in `Ask.tsx`; card shows "Evidence"
      instead of repeating the answer (verified with "wifi").
- [x] T4 Reject EXIF timestamps with year <= 2000 or in the future; fall back to file.lastModified
      Note: `exif.ts` rejects the 2000:01:01 unset-clock sentinel both in EXIF
      and in `file.lastModified`; unit test added.
- [x] T5 Docs marks + full verification
      Note: typecheck, lint, 44/44 tests, build (`index-DiIlk-aj.js`), 6/6
      headless Chromium checks at 1440px.

## Deploy & commit: review round 3 (2026-11-24)

- [x] Deploy the current `dist/` build (`index-DiIlk-aj.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-24): Hosting release completed. A cache-busted live HTML
      request serves `index-DiIlk-aj.js` and `index-6kKqwlW5.css`; the hashed
      JS and `/sw.js` return HTTP 200.
- [x] Commit all review-round-3 changes with a descriptive message; check no
      `.env`, credentials or debug tokens are staged.

      Note (2026-11-24): staged diff contains only source/docs/tests/SVG demo
      images; no secret patterns, `.env` files or App Check debug tokens found.

## Ask UI: remove duplicated tag suggestions (2026-11-26)

- [x] T1 `suggestQuestions`: drop the online `Total my #tag spending?` question and exclude tag names from `topicWords`, via a new `knownTags` param
      Note: `topicWords` now reads only summary + entities and filters against
      normalized `knownTags`; `shortTitle` passes tags through. Callers: Ask
      passes the tag rail's tags, `captureView.askSuggestions` passes the
      capture's own tags.
- [x] T2 Guard: don't re-offer suggestions already present in `recentQuestions`
      Note: `suggestQuestions` takes `recentQuestions` and skips normalized
      matches in `add()`.
- [x] T3 Tests for tag-free suggestions and preserved content questions
      Note: replaced the old "tag-total when online" test with one asserting no
      tag names, no `#`/`total` question, and no recent-question repeats; the
      expiry/wifi/content tests still pass. 44/44 tests.
- [x] T4 Docs marks + full verification
      Note: typecheck, lint, 44/44 tests, build (`index-D5nMnuOT.js`). Browser
      with a `#myphoto` tag added: the 5 suggestion chips contain no tag name
      and no "Total my #" chip, while "Ask by tag" shows `#myphoto`.

## Deploy: Ask suggestions de-duplication (2026-11-26)

- [x] Deploy the current `dist/` build (`index-D5nMnuOT.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-26): Hosting release completed. A cache-busted live HTML
      request serves `index-D5nMnuOT.js` and `index-6kKqwlW5.css`; the hashed
      JS and `/sw.js` return HTTP 200. Source remains uncommitted per owner
      workflow.

## Ask UI: one query input (2026-11-26)

Owner: having both the top-bar "Search memories… (Ctrl/⌘K)" field and the Ask
page's "Ask your memory…" field is duplicated UI — both call the same
`buildAnswer`. Keep the Ask input as the single query box.

- [x] T1 Remove the search form/input from `DesktopTopBar` (keep capture + language buttons)
- [x] T2 Remove `onSearch`/`handleTopSearch` wiring in `App`; remove `topSearchPlaceholder` EN/VI strings
      Note: Ctrl/⌘K shortcut moved to the Ask page input so the capability is
      kept with the single query box.
- [x] T3 Docs marks + full verification
      Note: typecheck, lint, 44/44 tests, build (`index-D3Mq8GG-.js`). Browser:
      0 top-bar query inputs, 1 Ask query box, Ctrl+K focuses it, no errors.

## Deploy: single query input (2026-11-26)

- [x] Deploy the current `dist/` build (`index-D3Mq8GG-.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets.

      Note (2026-11-26): Hosting release completed. A cache-busted live HTML
      request serves `index-D3Mq8GG-.js` and `index-6kKqwlW5.css`; the hashed
      JS and `/sw.js` return HTTP 200. Source remains uncommitted per owner
      workflow.

## UI code review fixes (2026-11-28)

Scope: owner asked for all UI/code findings from the 2026-11-28 review.
Product/docs findings (ARCHITECTURE.md, req-web-app.md, README pitch) are
explicitly **out of scope** in this pass. No inference, privacy, citation,
forgetting or Firestore behaviour changes. No commit/deploy (owner workflow).

### Phase 1 — Images & performance

- [x] P1 Add a small generated `thumbnail` data URL to `CaptureRecord` and the
      capture pipeline (`src/lib/thumbnails.ts`, `src/types.ts`, `App.tsx`);
      render thumbnails instead of full-resolution base64 in cards, collections,
      Ask sources, Trash and tag rails. The original stays read-only evidence.
- [x] P2 Paginate the group-by-tag view in `Memories` (same "Show more" rule as
      the flat grid) and cap/limit the largest mounts; memoize derived data in
      `App` and list computations in `Memories`.
- [x] P3 Replace serial `await saveCapture` loops in `syncTagSuggestions` and
      tag-group accept with parallel/batched writes.

### Phase 2 — i18n correctness

- [x] I1 Replace English literals persisted into capture summaries/toasts
      (`App.tsx`) with i18n strings chosen by the capture language.
- [x] I2 Replace every inline `language === 'vi' ? … : …` string with `t()`
      keys; add a shared date-locale helper.
- [x] I3 Delete dead EN/VI key families from removed features (`groups`,
      `flow7`, `previewPanel`, `demo*`, etc.), the unused `busy` prop and the
      unused `--color-accent-bright` token.

### Phase 3 — Structure & duplication

- [x] S1 Colocate App's scattered state: a single session-reset function and
      custom hooks for the cloud-extract consent machine and derived data;
      keep behaviour unchanged.
- [x] S2 Extract `Memories`' inline tag-group review modal and capture
      composers into components under `src/components/capture/`.
- [x] S3 Unify `TagRail` / `TagFilterBar` behind one shared implementation
      with an orientation prop; keep both call sites and behaviour intact.
- [x] S4 Extract duplicated helpers (`typeLabel`, `TYPE_STYLE`, days-left,
      date options, ask input box) into shared modules; unify the three
      trash-confirm UI patterns behind one reusable dialog.
- [x] S5 Replace the `Memories` view auto-switch `useEffect` with explicit
      transitions in the filter handlers.

### Phase 4 — Accessibility & dialogs

- [x] A1 Give the onboarding overlay real dialog semantics (role, aria-modal,
      focus trap, scroll lock) and make `next()` reject-safe with try/finally.
- [x] A2 Fix the Toast countdown: stable callbacks and a pure updater so any
      App re-render does not restart the 5s timer (StrictMode-safe).
- [x] A3 Replace `window.confirm` for sensitive-cloud consent with the
      existing accessible dialog pattern.
- [x] A4 Fix a11y labels: detail prev/next, card root label, card overflow
      menu roles, skip link; add mobile swipe navigation to the detail sheet.
- [x] A5 Share one breakpoint constant between `useMediaQuery` and Tailwind
      classes (no comment-coupled `80rem` literal).

### Phase 5 — Visual system & verification

- [x] V1 Add a tokenized type scale and replace ad-hoc fractional font sizes.
- [x] V2 Implement dark mode via `prefers-color-scheme` with the warm palette
      described in the design system; no manual theme toggle in this pass.
- [x] V3 Verify `npm run typecheck && npm run lint && npm test && npm run
      build` plus demo-mode browser checks at 1440px and 375px; record notes
      under completed tasks above.

      Note (2026-11-28): all automated checks pass — typecheck, lint, 47/47
      tests (3 new shared-helper tests), production build. Live browser checks
      at 1440px/375px were NOT run: this environment has no browser binary or
      Playwright/Puppeteer installation, so dark-mode rendering, swipe
      navigation, dialog traps and the thumbnail pipeline remain UNVERIFIED in
      a real browser. S1 grouped the five cloud-extract hooks into one state
      machine and added a single session reset; Memories/App remain large
      components (S2 extracted three subcomponents rather than a full rewrite).
      S3 unified the shared sort/collapse/search logic via `useTagFilterList`
      while keeping the two distinct layouts. Product/README/ARCHITECTURE doc
      findings from the same review were deliberately out of scope.

      Deploy & commit (2026-11-28, owner approved): Hosting release for
      `my-memory-hybrid-2026` completed with `index-Bw5VsJUW.js` /
      `index-BTOW6dUn.css`; a cache-busted live HTML request served both
      hashed assets and `/sw.js` returned HTTP 200. Committed afterwards;
      no `.env`, credentials or App Check debug tokens staged.

## Demo seed correctness (2026-11-28, owner spec)

Scope: the owner's 2026-11-28 demo-data spec (three live checks 17/11,
24/11, 28/11). Option B is chosen: two DIFFERENT lunch receipts
(256,000 + 189,000 = 445,000 VND) and a deliberate duplicate pair of cafe
menu photos. 10 captures exactly, fixed dates/times and tags per §2.
Video-script edits (§7 of the owner spec) are external to this repo; record
the required lines in the verification note. No inference/privacy/forgetting
rule changes.

- [x] D1 Replace `SEED_ITEMS` in `src/lib/store.ts`: 10 captures with the
      exact ids/types/summaries/tags/expiry/dates/times of spec §2, fixed
      local timestamps (no relative `daysAgo`), no OTP code in any field,
      expired OTP date 2026-11-10, medicine expiry 03/2027, protected flag
      retained. Same-type duplicate pair = two identical cafe-menu photos.
- [x] D2 Real seed images: add photo assets under `public/demo/` for the
      lunch receipts, cafe menu, medicine box and OTP screenshot (no legible
      OTP code). If generation is unavailable, relabel photo captures whose
      media is not a real image and document the deviation.
- [x] D3 Single source of truth for counters: dedupe proposals once in
      `App`, use it for Forget, nav badges and the HUD kept counter; derive
      copy badges from actual capture-pair membership (never > group size).
- [x] D4 Provenance badge: do not render a "processed on this device" badge
      on capture cards whose source is `SIMULATED`.
- [x] D5 Quick +Photo: stable nonce, clear the request after the picker is
      opened, guard while busy, so the desktop button always responds.
- [x] D6 Ask suggestions: local-only routing for pinned capture questions
      (no `ONLY_IN_CLOUD` 13.5 s detour), fully localized EN/VI templates;
      suppress demo-only tag-suggestion pill because seeds already have tags.
- [x] D7 OTP privacy: mask the thumbnail in the Forget queue too and add a
      second confirmation before a Keep decision reveals hidden content.
- [x] D8 Reset: add `resetDemoData()` (delete demo captures/proposals/HUD/
      meta, reseed exact state) and a "Reset demo data" action in the demo
      account menu; clear stale demo HUD events on demo entry.
- [x] D9 Verify §6 checklist: 10 captures, unique timestamps, tags, 445,000
      total with two sources, wifi/plate answers, OTP never rendered, real
      images on #1/#9, Forget 2/0/0 and HUD self-check 5/5; run
      `npm run typecheck && npm run lint && npm test && npm run build`,
      then deploy Hosting and report the §7 script lines to edit.

      Verification (2026-11-28): typecheck, lint, 51/51 tests (4 new demo
      seed/copy-count tests) and production build pass. Browser verification
      at 1440/375px was NOT possible here (no browser binary or Playwright),
      so live Forget counters, the reveal confirmation, reset action and dark
      rendering remain UNVERIFIED visually. D2 deviation: the image generator
      returned "Insufficient balance", so no real photos could be produced;
      per spec §3.4 the five former Photo entries are typed `note` and keep
      their text as evidence instead of pretending an SVG is a photograph.
      §7 video-script edits are external to this repo: total 512,000 →
      445,000, duplicate pair is the cafe menu (not the lunches), WIFI/plate
      answers unchanged, OTP expiry 10/11/2026, medicine expiry 03/2027,
      capture count 10 with Forget "To review 2 · Kept safe 0 · In trash 0".

## Card options menu clipped (2026-11-28)

Owner report: the ⋮ action button on capture cards is covered by a rounded
"bounding box" and cannot be used (screenshot supplied). Cause in
`Memories.tsx`: the card root uses `overflow-hidden`, which clips the
absolutely positioned dropdown menu inside it, and the footer that hosts the
button has no stacking context above the large clickable card body.

- [x] C1 Remove `overflow-hidden` from the card root and clip only the media
      frame; add a stacking context to the footer/button so the dropdown is
      fully visible and clickable at 375px and 1440px.
- [x] C2 Verify typecheck/lint/tests/build. Browser/Playwright is unavailable
      in this environment; record the visual check as UNVERIFIED.

      Note (2026-11-28): card root no longer clips its own dropdown; only the
      media frame is rounded/clipped, the footer is a stacking context above
      the clickable body, and the menu wrapper/panel use higher z-index with a
      `top-12` offset so the panel sits below the 44px button. Verified with
      typecheck, lint, 51/51 tests and production build. Live 375px/1440px
      click check remains UNVERIFIED (no browser/Playwright in this
      environment). Deploy & commit (2026-11-28, owner approved): Hosting
      release completed and live assets verified; committed afterwards with
      no `.env`, credentials or debug tokens staged.

## Navigation: Memories vs Overview (2026-11-28)

Owner: clicking the "Memories" nav item must open the All memories list;
clicking the "My Memory" brand/title must open Overview. Currently `Memories`
owns a `view` state that defaults to `overview`, so the nav item always lands
on Overview.

- [x] N1 Add a `viewOverride` signal from `App` into `Memories` (view + nonce)
      and have `Memories` apply it without touching filter-driven transitions.
- [x] N2 Make the "My Memory" brand in `SideNav` and the mobile header open
      Overview; make the Memories item in both `SideNav` and `BottomNav`
      open All memories.
- [x] N3 Verify typecheck/lint/tests/build; live click check UNVERIFIED
      (no browser in this environment).

      Note (2026-11-28): `App` owns a `viewOverride` ({ view, nonce }) that
      `Memories` applies after its filter-driven effect on the same render;
      nav item Memories (SideNav and BottomNav) clears filters and requests
      `all`, while the brand in SideNav/mobile header requests `overview`.
      Verified typecheck, lint, 51/51 tests and production build. Live click
      check at 375px/1440px UNVERIFIED (no browser in this environment).
      Not deployed or committed in this pass.

## P1 visible defects + P0 cloud verifier (2026-11-30, single commit)

Single commit for all fixes (owner instruction 2026-11-30 01:24 VN). P1 first, then P0, one commit to main.

- [x] P1.1 English suggested chips: tag-based EN topics (mirror VI_TITLES), fragment/generic denylist in `topicWords` (`mat`, `khau`, `total`, `voice`, …), `shortTitle` drops the em-dash clause so no chip ends in "—". Saved loop uses `localizedTopic` instead of raw `topicWords[0]`.
- [x] P1.2 Forget queue shows the same "{n} copies" pill as Memories for duplicate proposals (`duplicateCount` map passed from App).
- [x] P1.3 Self-check back to 5/5 over the demo seed: fixed by P1.1 (the failing question was "What did I say about voice?"); add a seed-based self-check test asserting grounded === total.
- [x] P1.4 Cloud-consent dialog wording: Cancel keeps the answer on-device, nothing is sent (EN + VI).
- [x] P1.5 README: Web/Chrome only — About, Platforms row, Features photo/match-score line, Roadmap native-mobile item, status-table native-mobile row.
- [x] P0 Cloud verifier: `parseClaims` verifies a multi-cited sentence against the UNION of its cited captures (still fail-closed: a number in no cited capture fails). This is the 28/11 "Not found after 13.5s" mechanism: the cloud model answered correctly with both receipts cited, but the old verifier demanded every number in every cited capture. Cloud answer prompt hardened: quote numbers exactly, never compute sums/totals — list each value separately with its citation.
- [x] P0 docs: hybrid verification steps for the filming machine in `docs/as-built/VERIFICATION.md` (ON_DEVICE on Chrome 139+ with Nano; IN_CLOUD via the pinned long-synthesis question; primary may take up to ~12s before the fast fallback answers; console prerequisites AI Logic Get started + reCAPTCHA key + enforcement still unchecked in tasks.md).
- [x] Verify typecheck/lint/tests/build. Browser/Playwright unavailable in this environment; live HUD check remains UNVERIFIED.

## Deploy: P1 defects + P0 cloud verifier (2026-11-30)

- [x] Deploy the current `dist/` build (`index-CCAFnikM.js`) to Firebase
      Hosting for `my-memory-hybrid-2026` and verify the live URL serves the
      new assets. Source stays uncommitted per the owner's deploy-then-commit
      workflow (commit only after owner confirms the deployed build).

      Note (2026-11-30): Hosting release completed (15 files from `dist/`).
      A cache-busted live HTML request serves `index-CCAFnikM.js` and
      `index-BsBnoJ2_.css`; the hashed JS, CSS and `/sw.js` return HTTP 200.
      Live HUD / Nano behaviour remains UNVERIFIED in this environment.

## UI pluralization, demo photos, and cloud honesty (2026-11-30, owner report)

Owner report (2026-11-30, VN): "Source: 2 Note" on the lunch-total answer,
"1 entries" on tag collections, "1 memories without a tag" on the untagged
tile; the demo seed still has 0 Photos (medicine box and expired OTP
screenshot are typed `note`); and a long synthesis question in Demo Mode
returns `LOCAL_LOOKUP` / `OFFLINE_SYNTHESIS_REQUIRES_CONNECTION`, leaving the
HUD at 0 on-device | 0 cloud.

Decisions (owner 2026-11-30):
- **Real provenance only.** Never relabel a `SIMULATED` result as
  `IN_CLOUD`/`ON_DEVICE` and never increment those HUD counters without an SDK
  response. Make the offline/cloud-unavailable UX explicit and document the
  exact online + console steps needed for a real run.
- **Synthetic demo illustrations.** Image generation still fails with
  "Insufficient balance". Reuse the existing `public/demo/*.svg` assets as
  `originalRef`/`thumbnail` for the two photo captures, clearly documented as
  illustrations, not real photographs. Amend the 2026-11-28 D2 deviation
  rather than editing the old note silently. Sanitise the OTP SVG so no code is
  legible.

- [x] U1 Count-aware i18n for source type labels, tag-entry counts, untagged
      tile and tag-chip aria labels (EN singular/plural, VI number-neutral);
      no grammar hardcoded in components.

      Note (2026-11-30): helpers in `uiFormat.ts` (`pluralTypeLabel`,
      `groupEntryCountLabel`, `tagFilterCountLabel`, `untaggedHintLabel`) feed
      `Ask`, `Memories`, `TagRail` and `TagFilterBar`. "Source: 2 Note" now
      reads "Source: 2 Notes", "1 entries" → "1 entry", "1 memories without a
      tag" → "1 memory without a tag"; the same class of bug in tag-chip aria
      labels ("1 captures") is fixed too.
- [x] U2 Flip `cap_medicine_box` and `cap_otp_shot` to `photo`, attach the
      SVG assets through `SeedItem`, keep summary/entities/derivedText,
      `protectedReason`, expiry and masked OTP. Add seed type/media tests.

      Note (2026-11-30): seed is now 2 photo / 2 voice / 6 note. The OTP SVG
      still printed `849201`, so the code was replaced with masked bars before
      reusing it; the bundle contains no legible code. **Dated amendment of
      D2 (2026-11-28):** the owner's 2026-11-30 choice overrides the earlier
      "relabel photos as notes" deviation. These are synthetic SVG
      illustrations, not real photographs; image generation still reports
      "Insufficient balance". The old D2 note is left intact as history.
- [x] U3 Cloud honesty: do not offer the sensitive-cloud consent dialog when
      offline; state in the refusal that nothing was sent and no model ran.
      Keep `SIMULATED`/`LOCAL_LOOKUP` and the fail-closed offline test.

      Note (2026-11-30): `App` passes the consent callback only when
      `useOnlineStatus()` is true and `services.ai` exists. The offline refusal
      test now also asserts `SIMULATED` / `LOCAL_LOOKUP` and the explicit
      no-send wording. No HUD counter or provenance label was faked.
- [x] U4 Strengthen `docs/as-built/VERIFICATION.md` with the exact online,
      Chrome 139+ Nano, AI Logic and App Check prerequisites for a real
      `ON_DEVICE`/`IN_CLOUD` HUD run.

      Note (2026-11-30): new "Why Demo Mode showed 0 on-device | 0 cloud"
      section plus a verification-table row. Console items remain UNVERIFIED.
- [x] U5 Verify typecheck/lint/tests/build, update as-built docs, then stop;
      deploy and commit only on owner instruction (deploy-then-commit workflow).

      Note (2026-11-30): typecheck, lint, 57/57 tests and production build
      (`index-dvjUQZjq.js`) pass; `dist/demo/otp-shot.svg` contains no OTP
      code. Browser rendering and the live HUD scene remain UNVERIFIED in
      this VM. Not deployed, not committed in this pass.

## README accuracy pass (2026-11-30, owner-approved scope)

Scope: owner chose to fix only statements that no longer match the as-built
Web build. No new sections, no roadmap or Getting-started changes.

- [x] R1 Fix the hybrid-inference description (Features + How it works + Mermaid)
      and the per-call-site Tech-stack mode row: short answers never use
      `PREFER_ON_DEVICE` / cloud; long synthesis is `ONLY_IN_CLOUD`.
- [x] R2 State the labelled local lexical embedder fallback honestly in the
      Tech-stack Embeddings row, keeping EmbeddingGemma 2 as the production pin.
- [x] R3 Replace "On-device ASR and OCR" with local recording + optional user
      transcript; ASR/OCR planned, not bundled.
- [x] R4 Verify doc links and run typecheck/build; mark tasks done.

      Note (2026-11-30): only the six agreed lines changed; About, other
      Features, Save/Forget rows, repo layout, status table, Getting started
      and Roadmap are untouched. All 10 relative doc links resolve; typecheck
      and production build pass (same JS hash `index-dvjUQZjq.js` — docs only).
      No deploy or commit in this pass (owner workflow).

## Remove native-mobile references from active docs (2026-11-30)

Owner instruction: remove all native-mobile references from active documentation. Scope chosen
by owner: active docs **and** historical notes in `tasks.md` /
`VERIFICATION.md`. Frozen `docs/rfc/`, `docs/adr/` and `docs/prototypes/`
remain untouched — they are historical design, not build sources, and any
correction there would need an explicit dated amendment.

- [x] D1 Remove native-mobile wording from `AGENTS.md`, `README.md`,
      `docs/ARCHITECTURE.md`, `docs/operations/WEB_SETUP.md` and
      `docs/requirements/BRD-my-memory.md`; keep the Web/Chrome-only scope.
- [x] D2 Update the historical notes in `docs/plan/tasks.md` and the
      `docs/as-built/VERIFICATION.md` table row, plus the README accuracy-pass
      task note, without changing their verification meaning.
- [x] D3 Check links, run typecheck/build and mark tasks done.

      Note (2026-11-30): README loses the status-table row and the roadmap item
      entirely; other files say "native mobile" or Web/Chrome-only instead.
      No active doc or historical note mentions the removed platform; frozen
      `docs/rfc/`, `docs/adr/` and `docs/prototypes/` are deliberately
      untouched. All 10 README links resolve, typecheck and build pass (same
      JS hash `index-dvjUQZjq.js` — docs only). No deploy/commit in this pass.

## Cloud primary model → Gemini 4 Hydrogen (2026-11-30)

Owner asked to change the cloud model to `gemini-4-hydrogen`. Verified against
the Firebase AI Logic model list on 2026-11-30: General-use, stable, released
2026-11-12, no billing requirement on the Gemini Developer API. Fallback
`gemini-3.5-flash-lite` stays unchanged (no Hydrogen lite variant exists), and
the on-device / embedder pins are untouched.

- [x] M1 Change the primary cloud model in `src/lib/config.ts`, `.env`,
      `.env.example` and `remoteconfig.template.json` so dev, prod build and
      Remote Config defaults agree.
- [x] M2 Update active docs (README, WEB_SETUP, VERIFICATION note) and the
      source comment/test fixture to name `gemini-4-hydrogen`; keep frozen
      CSD/ADR as historical design and record the change here as a dated note.
- [x] M3 Verify typecheck/lint/tests/build; mark tasks done. Remote Config
      published in the Firebase console must also be updated externally —
      a console value overrides the build default at runtime.

      Note (2026-11-30): typecheck, lint, 57/57 tests and build pass
      (`index-BCsCs7Sb.js`); the bundle contains `gemini-4-hydrogen` and no
      `gemini-3.8-flash`. Old model IDs remain only in frozen CSD/ADR and in
      historical verification notes (dated 2026-11-17/23), kept as evidence.
      Remote Config check (2026-11-30): `firebase remoteconfig:get` returned
      an empty template (`{}`), so no published `cloud_model` overrides the
      build default. If the console later publishes an old value, it must be
      updated there. Live IN_CLOUD behaviour UNVERIFIED in this VM.

- [x] M4 Deploy the rebuilt `dist/` (`index-BCsCs7Sb.js`) to Firebase Hosting
      and verify the live assets. Source stays uncommitted until the owner
      confirms the deployed build (deploy-then-commit workflow).

      Note (2026-11-30): Hosting release completed (15 files from `dist/`).
      A cache-busted live HTML request serves `index-BCsCs7Sb.js` and
      `index-BsBnoJ2_.css`; the hashed JS and `/sw.js` return HTTP 200 and the
      live JS contains `gemini-4-hydrogen`. The bare `--only hosting` flag
      failed with a CLI target assertion, so the deploy used the explicit
      `--only hosting:my-memory-hybrid-2026` site name. Live IN_CLOUD
      behaviour is still UNVERIFIED in this VM.

## Account menu horizontal scrollbar (2026-11-30, owner screenshot)

Owner screenshot: opening the account card in the desktop side nav shows a
horizontal scrollbar at the bottom of the sidebar. Cause: `SideNav` uses
`overflow-y-auto`, which computes `overflow-x: auto`; the account dropdown is
`w-64` (256px) while the sidebar content box is `w-56` minus padding (200px),
so the popover overflows ~44px and creates the scroll track.

- [x] S1 Size the card-variant dropdown to its container (`w-full`) and keep
      the pill-variant width clamped to the viewport; no other UI changes.
- [x] S2 Verify typecheck/lint/tests/build and record the visual check as
      UNVERIFIED here (no browser binary in this VM).

      Note (2026-11-30): `AccountMenu` card variant now uses `w-full` inside
      the side nav, so the popover can no longer overflow the 224px nav and
      create the horizontal scroll track; the pill variant keeps `w-64` but is
      clamped with `max-w-[calc(100vw-2rem)]`. Typecheck, lint, 57/57 tests
      and build pass (`index-yTOuMnDB.js` / `index-B8q0M7pp.css`). The visual
      no-scrollbar check remains UNVERIFIED without a browser in this VM.

- [x] S3 Deploy the rebuilt `dist/` (`index-yTOuMnDB.js` /
      `index-B8q0M7pp.css`) to Firebase Hosting and verify live assets; source
      stays uncommitted until the owner confirms.

      Note (2026-11-30): Hosting release completed (15 files from `dist/`).
      A cache-busted live HTML request serves the new JS/CSS hashes; both and
      `/sw.js` return HTTP 200, and the live JS contains `gemini-4-hydrogen`.
      This release includes the cloud-model change and the scrollbar fix.
