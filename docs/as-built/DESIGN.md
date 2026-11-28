# My Memory — UI/UX & Interaction Design (As-Built)

- Owner: Duy · Last verified: 2026-11-22 · Against HEAD: `757b795` plus the
  2026-11-21/2026-11-22 UI/UX improvement pass
- Copy / i18n single source: `src/lib/i18n.ts`
- Visual tokens: `docs/as-built/design-system.md`
- Historical interaction spec: `docs/rfc/002-ux-interaction-loops.md`

## 1. Surfaces & viewport modes

| ID | Name | Route / trigger | Target viewport | Input |
|---|---|---|---|---|
| UI-001 | Onboarding | first run | responsive: mobile first, centred card on desktop | touch |
| UI-002 | Memories | tab `memories` | mobile < 768; top bar + cards >= 768; inspector column >= 1280 | file input, mic, textarea, filter chips, card menus, inspector |
| UI-003 | Ask | tab `ask` | centred reading column; proof panel >= 1280 | text input, example chips, live tag chips, tag-scope control, recent questions |
| UI-004 | Forget | tab `forget` | two-column proposals >= 1024; rules rail >= 1280 | touch decisions, restore from rail |
| UI-005 | Memory detail sheet | tap a capture | bottom sheet < 768, right drawer 768–1023, centred window >= 1024 | touch, arrow keys >= 1024 |
| UI-006 | HUD | in every tab, collapsible | responsive, aligned with content width | read-only |
| UI-007 | Toast | after trashing/restoring | fixed bottom (above safe area) | undo / dismiss |
| UI-008 | Sidebar browse rails | `SideNav`, tabs `memories` / `ask`; FILTERS on `memories` | desktop >= 768 only (hidden with `SideNav` below `md`) | `#tag` rows with counts, type/date rows, Group-by-tag toggle |

### Responsive layout (2026-11-21)

Below 768px the layout is unchanged: bottom tabs, one column, bottom sheet and
toast above the safe-area inset. From `md` a sticky left side menu (`SideNav`)
replaces the bottom tabs, the container widens to `max-w-7xl`, and the detail
sheet becomes a full-height right panel with a slide-in animation. From `lg`
Memories uses a sticky control column plus a scrollable capture list; capture,
evidence, proposal and trash cards use a two-column grid. Ask centres at
`max-w-2xl` for comfortable reading. All motion honours
`prefers-reduced-motion`, and custom animations are Tailwind utilities so
responsive variants can override them.

### Desktop workspace v2 — full width, no date dividers (2026-11-21)

Following owner feedback that filters covered half the screen and date
dividers made a long-term memory scroll forever:
- The shell is full width (`md:max-w-none`); card grids use
  `repeat(auto-fill, minmax(17.5rem, 1fr))`, so columns are added as the window
  widens. Ask / Forget / Trash also drop their narrower caps.
- **No day dividers anywhere.** The Memories default view is a flat, newest-first
  grid loaded 60 at a time with "Show more". The date filter offers
  Any time / This week / This month / This year / Older.
- The compact sticky filter bar holds type, date, tag picker, Group-by-tag and
  a suggestions / trash badge; an active-filter summary row appears when a
  filter is on.
- The landing view is **Overview**, with **Collections first**: compact tiles
  (cover, `#tag`, count) plus an Untagged tile, capped at 8 with a
  "Show all" toggle. Recent sits below as a single row — a capped grid on
  desktop and a horizontal scroll strip on phones — with "See all" opening the
  All memories view. Clicking a tag opens a collection grid.
- Capture cards are Keep-style: image/illustration on top, title, two lines of
  text, tags and date; actions appear on hover/focus and stay visible on touch.
- The right-hand preview panel is now opt-in (off by default); clicking a card
  opens the centred detail window instead. Pinning and a month jump menu are
  out of scope.

### Desktop workspace (2026-11-21, superseded in part by v2 above)

The four prototypes in `docs/prototypes/` supply the visual direction: a sticky
top bar with Ctrl/⌘+K search and quick capture, type and date filters above the
timeline, day dividers, and a right-hand capture inspector at `xl`. Selecting a
card at `xl` updates the inspector; below `xl` it opens UI-005. The inspector's
"Expand space" action opens UI-005 as a centred window with previous/next over
the same ordered list. The Ask tab gains a proof panel built from the top cited
capture and a local, clearable recent-questions list. Forget gains a four-stat
row, side-by-side comparison when a proposal has a related capture, a truthful
rules rail, and restore shortcuts for recent trash items.

### Preview, tag approval and Ask suggestions (2026-11-21)

- The preview panel now falls back to the newest memory and works in Overview;
  the two-column layout is applied only when the panel actually has a capture,
  so there is no empty reserved column. The toggle is available at `xl` only.
- Tag approval locks only real-looking secrets (keyword-adjacent values,
  4–8 digit codes, letter+digit/symbol mixes). Category words such as `#wifi`,
  `#password` and `#mat khau` are addable; `#songhong2024` and `#849201` stay
  locked with a visible reason line. The answer check and cloud redaction are
  unchanged and remain strict.
- **Dated amendment (2026-11-21):** the earlier note that "example chips remain
  in Ask" is superseded. Ask suggestions come from `suggestQuestions`, which
  builds at most 5 deduped questions from the user's own captures (expiry,
  amount, password note, voice and recent items, plus tag totals only when
  online). Demo mode uses the same generator on its local sample data; no fixed
  question text remains. An empty library shows a "save something first" hint.
  The detail view and inspector use the same generator on a single capture.

### Plain-language copy & technical-details toggle (2026-11-21)

Following an owner report that the desktop UI read like a developer tool, all
user-facing copy is plain language in EN/VI. The greeting uses a person's first
name only for Google accounts (Demo mode has no name), and the big heading is
"Your memories" rather than repeating the filter chip. Captures are introduced
as "Saved photo" / "Saved voice" / "Saved note" rather than by an ID suffix.

A local `technicalDetails` user meta setting, off by default, is toggled in the
account menu. With it on: the telemetry HUD (with per-call mode labels
`ONLY_ON_DEVICE`/`ONLY_IN_CLOUD`/`LOCAL_LOOKUP`, EmbeddingGemma 2 fallback
provenance, persistent "0 deletions without approval" safety counter, and the
offline local self-check runner), match scores, response times, account uid,
storage estimate, raw source labels ("On device" / "In cloud" / "Local lookup")
and memory IDs appear. With it off, answers still state plainly whether they
were answered on this device or with cloud help, and "Not found" stays explicit.
The browser-wide storage figure is never shown as a memory count, since it
covers all site storage.

### UI/UX improvement pass (2026-11-22)

- **Memories:** selecting any filter (type, date, tag, or Group by tag) from
  Overview switches automatically to `All memories` so filters never appear
  inert; filter popovers dismiss on outside click and Escape; desktop hides the
  redundant body capture/status row already present in `DesktopTopBar` and
  `SideNav`; empty-library state exposes Photo / Record / Note CTAs; card footers
  avoid duplicate detail icons and widen mobile horizontal Recent cards.
- **Ask:** the search pill includes a clear (`✕`) reset button; a collapsible
  "More ideas" toggle keeps suggestions and tag filters accessible after an
  answer; Not-found panels offer 1-tap recovery (clear tag scope or try
  suggested questions); `Recent questions` displays on mobile as well as desktop;
  empty-library state links directly to Photo / Record / Note capture; Nano
  warnings tailor guidance to `downloading`, `after-download`, `unsupported`,
  and `no`.
- **Detail, Inspector, Onboarding & Forget:** `Onboarding` renders as a centred
  card on `md+` with caregiver/commuter/privacy persona framing, reason-specific
  Nano hints, and the verbatim privacy boundary line; `CaptureFacts` is shared
  with `CaptureInspector` so entity-to-tag approval works in the preview panel
  too; `DetailSheet` exposes `Copy details` on mobile/tablet and makes the
  `Always protected` badge toggle an inline explanation; `Forget` adds the
  cost-asymmetry note, curator kept-count readout, and click-to-inspect on
  proposals and protected items; Demo mode shows a dismissible 4-loop guided
  walkthrough (`DemoWalkthrough`).
- **Firestore metadata sync & per-device Cloud AI extraction (2026-11-22):**
  `fetchCaptureMetadata` / `mergeRemoteMetadata` hydrate remote 9-field
  metadata records onto a second device on Google sign-in without overwriting
  local originals (`CaptureMedia` displays a metadata-only notice when no local
  media exists). Separately, `CloudExtractDialog` lets the user grant or revoke
  a **device-local** agreement (`cloudExtractConsent` in IndexedDB meta, never
  synced) via `AccountMenu`, `Memories`, or `DetailSheet` (`Extract with Cloud AI`),
  using Firebase Cloud AI (`ONLY_IN_CLOUD` with `responseSchema`) for extraction
  instead of relying on the local Nano model while keeping originals strictly out
  of Firebase Storage and Firestore.
- **Multi-tag filtering & Clear-all reset (2026-11-22):**
  `activeTags: string[]` replaces single-tag state across `App`, `Memories`,
  `Ask`, and `TagFilterBar` (OR match across selected `#tags`; `Untagged`
  mutually exclusive). `collectionTag` was removed so `Clear all` and individual
  filter-pill removals exit `collection` view cleanly back to `All memories`,
  and the Tags popover stays open while toggling multiple tags.

### Desktop sidebar tag rail & demo walkthrough check (2026-11-23)

- **UI-008 tag rail:** on `md+` the `SideNav` gains a persistent **Tags**
  section (between the nav items and the status/account footer) listing accepted
  `#tag`s with live capture counts, an `Untagged` row, and an `All` row — all
  multi-select through the shared `activeTags` state, with a `Clear all`
  affordance while a scope is active. The rail reuses `sortTagOptions` /
  `toggleTagSelection` (`src/lib/tagOptions.ts`): count-descending order,
  selected tags pinned, `Untagged` mutually exclusive with named tags. Long
  lists collapse past 6 rows behind `+N more` with a search field from 12 tags.
  It renders only for the `memories` and `ask` tabs (where the scope means
  something) and only when tags or untagged captures exist; `Forget` / `Trash`
  never show it. Selecting a tag from the rail while Overview is showing
  switches `Memories` to `All memories` (the same rule as the mobile popover),
  and the scope carries into `Ask` unchanged. The tag popover in UI-002's
  filter strip is now mobile-only (`md:hidden`); desktop owns tag filtering in
  the rail. Tags stay local-only and suggested tags stay proposal-only — the
  rail never renders `suggestedTags`.
- **4-loop demo guide verified:** the `DemoWalkthrough` progress flags were
  exercised end to end in a headless Chromium run at 1440px (demo mode):
  Capture (Note save), Ask (local answer), Forget (Move to trash decision) and
  Check Trash (jump + Restore) each tick, ending in the "All 4 loops explored!"
  state. Decisions recorded: loop progress and guide dismissal are
  **session-only** state (no user-meta write), so the guide re-offers itself in
  every demo session; loop 4 ticks on jumping to Trash, matching its label
  "Check 30-day Trash", and Restore was confirmed working separately.

### Desktop sidebar browsing & demo checklist (2026-11-23)

Owner follow-up: with tags in the rail, the main column still showed the demo
guide card plus type/date/Group-by-tag chrome. On `md+` those controls have
moved left and main keeps only the greeting card, the small actions strip
(suggested-tags pill, trash count, refresh) and the content:

- **FILTERS (UI-008, `memories` only):** type rows (All memories / Photos /
  Voice / Notes with counts), date rows (Any time / This week / This month /
  This year / Older) and a Group-by-tag toggle. `typeFilter`, `dateFilter` and
  `groupByTag` moved from `Memories` local state to `App`, shared with the
  mobile strip (`FilterRail` and the old dropdowns are two renderings of one
  state). Tag → type → date filter order and paging resets are unchanged; like
  the mobile controls, a non-default filter selected in the sidebar switches
  Overview to All memories. The main strip keeps only actions, and shrinks to
  `w-fit` at `md+`.
- **Demo checklist (UI-008, demo mode, all tabs):** a compact vertical 4-step
  list in the sidebar reuses `DEMO_STEPS` from `DemoWalkthrough` and a single
  `handleDemoJump` in `App`, so ticks (including Trash tick-on-jump), Hide
  guide and session-only progress behave exactly as before. The original guide
  card renders below `md` only.

Below `md` nothing changed: the filter strip and guide card are still in the
main column, verified in a 375px browser pass.

### Quiet UX polish (2026-11-23)

Hybrid details stay out of the normal layout: the provenance badge is still a
small chip, but tapping it now reveals **one plain-language line** (where the
result came from and what that means); model IDs, call modes and latency remain
behind the existing Technical details toggle. The Nano availability notice and
the one-time Cloud AI enable prompt are now slim, inline, dismissible hints —
only shown while they can still help. No dashboards, tours or extra chrome were
added; onboarding's one-line privacy/hybrid copy and live Nano state are
unchanged.

### No filter-strip shell in desktop Overview (2026-11-23) — correction

The earlier note that main keeps a "slim actions strip" is superseded: once
all filters, Trash and cloud status had moved out, that strip rendered as an
**empty rounded pill** on desktop when no suggested tags existed. The whole
sticky strip is now `md:hidden`; the suggested-tags review pill and refresh
action were lifted to `App` state and live in the `SideNav` TAGS section on
desktop. Below `md` the original strip (filters + actions) is unchanged.

### Compact cloud-extract status (2026-11-23)

The "Cloud extract enabled (this device only)" banner was removed from the
main column. Desktop shows a compact **Cloud AI: On** line with a cloud icon in
the `SideNav` status card (next to the online pill); mobile shows a small
icon-only badge beside the online pill, with the full label as aria-label/title.
Consent, extraction and provenance behaviour are unchanged; the enable/disable
controls remain in the account menu and the first-time prompt.

### Service worker cache strategy (2026-11-23)

`public/sw.js` now uses **network-first with cache fallback** for same-origin
assets (navigation was already network-first) and cache name `my-memory-v2`.
Previously assets were cache-first with a fixed `my-memory-v1` name, so
installed clients kept serving the previous deploy's JS/CSS after Hosting
releases (the "Trash placeholder still in Overview" report). Offline reloads
still resolve from cache; an SW update deletes the older cache. Installed
clients may need one extra reload for the new SW to take control.

### Trash as a navigation item (2026-11-23)

The Trash count badge was removed from the Memories filter strip (it looked
wrong at the top of Overview). `Trash` is now the fourth item in both the
desktop `SideNav` and mobile `BottomNav`, sharing `NAV_ITEMS`, with the count
of trashed captures as a badge. `handleTabChange` records the originating tab
when entering Trash, so the Trash screen's Back button returns there; the old
"Forget is active while Trash is open" special case is gone. Forget keeps its
own "Open Trash (n)" shortcut. Verified at 1440px and 375px: no trash control
in the Overview strip, badge appears after a decision, Back returns to the
origin tab.

### Demo guide removed (2026-11-23) — correction

The "Try the 4 core loops" guide is **no longer shipped**, in either placement:
the mobile card (`DemoWalkthrough`) and the desktop sidebar checklist
(`DemoChecklist`) were deleted, along with `DEMO_STEPS`, the `demoProgress` /
`demoGuideHidden` state and progress writes in `App`, the guide props in
`SideNav`, and the `demoGuide*` / `demoStep*` EN/VI strings. The two earlier
subsections that describe building and verifying the guide are historical
(Verified at the time), not current as-built truth. Demo mode itself, the four
loops (capture, local Ask, Forget decision, Trash restore) and the TAGS /
FILTERS rails are unchanged. Verified in a fresh headless-Chromium pass at
1440px and 375px: no guide text or section exists, all four loops still work,
and the mobile filter strip remains intact.

### Review fixes (2026-11-24)

Code review of the quiet-UX commit changed four UI details:

- The provenance chip is interactive in the Ask answer header, the detail sheet
  and the inspector (tap to reveal one plain-language line). On timeline cards
  it is a static badge with a `title` tooltip: `SourceBadge` accepts
  `interactive={false}` there so a button is not nested inside the card's
  button, and cards keep their previous height.
- The tag-suggestions review dialog closes itself when the last group is
  accepted or dismissed (`suggestionsOpen` is reset when `tagGroups` becomes
  empty). It cannot reopen unprompted when a future group appears.
- The provenance hints avoid unverifiable claims: `SIMULATED` says no model run
  was *confirmed* (unknown SDK provenance maps to `SIMULATED`),
  `IN_CLOUD` says the step was sent to Cloud AI and not saved to the account,
  and the on-device hint says "processed" rather than "answered" because the
  chip also appears on capture cards. EN and VI changed together.
- The header cloud-extract chip in Memories is `role="img"` so its `aria-label`
  is exposed to assistive technology.

Possible follow-up (not implemented): `public/sw.js` now fetches every asset
with no timeout before falling back to the cache. A fetch timeout or
cache-first handling for hashed `/assets/*` would help slow connections.

### Review round 2: duplicate F1, local totals, expiry masking (2026-11-24)

Owner review after the quiet-UX deploy produced three behaviour changes:

- **F1 stays human-controlled.** A capture already decided "keep" is still
  re-evaluated when the duplicate pair remains in the library; only an
  undecided proposal suppresses a fresh scan. Timeline cards show a
  "2 copies — review in Forget" badge. Nothing is auto-deleted.
- **Spending totals are local arithmetic, not cloud synthesis.** Questions like
  "total my lunch spending" are answered by `src/lib/aggregate.ts` before any
  model call: only numbers explicitly marked with a currency in a cited capture
  are summed, and every contributing capture is listed as a source. The result
  is labelled `SIMULATED` / `LOCAL_LOOKUP`. If no amount is stated, the answer
  fails closed. This is distinct from cross-capture *synthesis*, which still
  uses `ONLY_IN_CLOUD`.
- **Expiry review masks content without mutating it.** A capture with an
  undecided F2 "expired" proposal hides its summary, derived text, original
  media preview and Ask citations in the UI; copy and cloud re-extract actions
  are disabled. Keeping it in Forget reveals everything again. The original
  blob and its derived record are never changed by this display rule.
- Long-synthesis failures (timeout, fetch error, no AI configured) now return a
  refusal with an error code and no claims; the earlier stitched local summary
  is gone. Timeout also retries the faster fallback model.

### Review round 3: question relevance & duplicate answers (2026-11-24)

Owner review found that asking "duplicate photos" cited an unrelated portrait
because the single word "photo" was enough to clear the retrieval threshold.

- Retrieval now requires at least one **specific** query word (not a generic
  media term such as photo/note/voice/capture) to be present in the capture.
  A capture that matches only a generic word is dropped; when no specific
  words exist at all the answer fails closed with "Not found".
- Questions about duplicates ("duplicate photos", "ảnh trùng") are a local
  lookup like tag browsing: the existing F1 scan supplies the pairs and both
  captures are cited. No model call, no cloud. The result is labelled
  `SIMULATED` / `LOCAL_LOOKUP` and points to the Forget review queue.
- The Ask evidence card no longer repeats a summary that is already the
  answer text (it shows the "Evidence" label instead).
- EXIF `DateTimeOriginal` with year ≤ 2000 (unset camera clock) or in the
  future is rejected; `file.lastModified` with the same sentinel is also
  rejected, falling back to the current time.

### Ask suggestions no longer duplicate tags (2026-11-26)

The Ask discovery area has one question-chips block ("From your memories") and
one tag-chips block ("Ask by tag"). Tag names used to appear in **both**: the
online `Total my #tag spending?` chip and `What did I say about <tag>?` were
generated from tags, then the same tag rendered again in the tag rail.

`suggestQuestions` now takes `knownTags` and `recentQuestions`: tag names are
excluded from `topicWords`, the tag-total question was removed, and recent
questions are not re-offered. Ask passes the tag rail's tags; the detail-sheet
suggestion helper passes the capture's own tags, so `#` chips stay in the tag
rail only.

### Single query input (2026-11-26)

The desktop top bar used to carry a "Search memories… (Ctrl/⌘K)" field that
only forwarded its query to the Ask tab and submitted it there — a second,
duplicate query box beside Ask's own input. The top bar now shows only the
quick-capture (+Photo/+Record/+Note) and language buttons; the Ask page input
is the single place to ask. Ctrl/⌘K now focuses that input. The unused
`topSearchPlaceholder` EN/VI strings were removed.

Prototype elements that are deliberately not implemented: GPS/camera EXIF
fields, an Ask microphone, invented confidence or neural-index badges,
encrypted-trash wording, bulk Empty Trash, invented structured fields,
detection boxes, sharpness labels, Settings/Restore History/Session ID,
sensitivity sliders, annotation/bookmark, invented card badges, the Archive
breadcrumb, remote fonts and the Material Symbols icon font. Each would either
invent data, add an unapproved feature, or break the offline/privacy rules.

## 2. Interaction state matrix

| Surface | Empty / seed | Loading | Live | Degraded | Error |
|---|---|---|---|---|---|
| UI-001 | three explanatory steps | model probe text | progress state | banner when Nano unavailable | plain-language model error |
| UI-002 | demo seed banner when enabled | `busy` disables capture controls | feed updates on save | SIMULATED badge | capture stays unextracted with HUD error |
| UI-003 | prompt + tag chips from real tags (demo chips only in Demo mode / no tags) | `busy` disables submit | answer + evidence cards with `#tags`; answer scrolls into view | cloud unavailable → local fallback labelled SIMULATED; active `#tag` scopes retrieval | neutral/gold "Not found in memory" panel with next steps (try `#tag`, check spelling) |
| UI-004 | "Nothing to forget right now" | n/a | proposal cards | protected badge | n/a |
| UI-005 | n/a | n/a | extracted facts + original; detected entities can be approved as tags | sensitive / unusable entities shown disabled | n/a |
| UI-006 | `—` | n/a | latency + source counters | SIMULATED counter shown separately | shows error detail |
| UI-007 | n/a | n/a | announced via `role="status"`; auto-dismisses after 5s with optional Undo | n/a | n/a |

UI-002 capture cards are scannable: the card body opens UI-005 and the only
action is a single `⋮` menu containing **Move to Trash**. Summaries wrap to two
lines. The header shows a time-aware greeting, "All memories", the capture
count, and one live `navigator.onLine` pill (*Online · local-first* /
*Offline · local mode active*); offline changes both the dot and the pill
surface. New accounts see a welcoming empty state; when a date/tag filter
matches nothing, a one-tap "Clear filters" button appears. Date chips
(`All dates / Today / Yesterday / Older`) use calendar days in local time, not
rolling 24-hour windows. In-flight work is visible: an extracting banner in
UI-002 and a shimmer "Searching your memory…" card in UI-003. UI-005 opens the
original photo in a full-screen lightbox for reading fine print.

The selected tag is shared state in `App.tsx`: choosing `#tag` in UI-002 filters
the memory list, and switching to UI-003 keeps that scope — Ask shows a
"Scoped to #tag" banner and grounds the answer only in captures carrying that
tag. Evidence cards in UI-003 render the cited capture's tags; tapping one
returns to UI-002 with that tag selected. On desktop the UI-008 tag rail
selects the same shared scope from either tab. Real tag chips come from
non-trashed captures; the demo example questions appear only in Demo mode or
when no tags
exist, and both chip rows collapse after a question so the answer stays above
the fold.

UI-002's primary axis is local-only **tags** (`#label`) plus a "Group by tag"
view: each capture appears once under its first tag, with an "Untagged" section
where needed. Date filters and tag filters now occupy **two separate rows** so
the rightmost tag can never be hidden in a single scrolling strip. The shared
`TagFilterBar` keeps All and Untagged visible, sorts tags by capture count
(alphabetical tie-break), pins the selected tag into the visible set, and
collapses long lists behind "+N more" with a wrapped, searchable expanded list.
It is also used in UI-003 so both tabs show the same tags and counts. Suggested
tag proposals collapse into a single pill (`{n} suggested tags · Review`) that
opens a review sheet with per-member checkboxes, Accept, Rename and Dismiss.
Accept writes the label as a real tag on the selected captures; rename overrides
and dismissals persist per user, so they survive recompute. Tag edits are scoped
to the capture being edited and never touch other captures (Verified: unit tests
in `tests/core.test.ts`).

UI-005 shows every auto-extracted entity as a chip. Tapping a chip promotes it
to a real `#tag` on that capture only (`prepareEntityTag`); already-approved
entities show a ✓, while sensitive entities (passwords, OTPs, codes) and labels
that cannot make useful tags are disabled with an explanatory title. The same
cleanup and duplicate checks are used by the manual add-tag box. This is an
approval path for existing index data — it introduces no new inference or cloud
call, and no new data in Firestore writes.

UI-002 and UI-005 expose a single safe delete action (**Move to Trash** —
30-day recovery + 5s undo toast); permanent deletion lives exclusively in the
dedicated `Trash` screen (`REQ-005`).

### Keyboard & accessibility (2026-11-20)

- All modal surfaces (suggestions review, trash confirm, UI-005 detail sheet
  and its photo lightbox) close on Escape and backdrop click, trap Tab focus,
  restore focus to the trigger, and lock page scrolling while open. Nested
  lightbox Escape is consumed by the lightbox first. The account menu is a
  non-modal popover with Escape / outside-click dismissal.
- The review sheet, delete confirms and UI-005 handle `aria-modal`, `aria-label`
  and `aria-expanded`; toasts use `role="status"` with `aria-live="polite"`.
- All reviewed controls have 44px minimum touch targets; text inputs use 16px
  to prevent iOS focus zoom; labels are at least 11px, and `ink3`/`gold` tokens
  meet 4.5:1 on their surfaces.

## 3. Human-in-the-loop gates & copy rules

- Forget decisions use two deliberate actions: `Keep` and `Move to trash`.
- Protected captures are shown with an explicit "Protected" badge and are never
  auto-proposed.
- Answer copy must not present `SIMULATED` as a real model run.
- UI labels and translations live only in `src/lib/i18n.ts`.
- Seeded captures carry a visible `Demo data` label.

## 4. Visual tokens & accessibility guardrails

Tokens are defined in `docs/as-built/design-system.md`: warm archival cream
canvas, terracotta primary, forest teal badges, charcoal ink, serif headlines
and geometric body text. Status is never encoded by color alone; badges include
text labels.

Known Limits (2026-11-20, owner Duy):

- Contrast ratios and touch targets were fixed and checked by calculation, but
  there has been no automated axe audit or screen-reader walkthrough on a real
  device — visual and AT behaviour remains a manual check.
- The detail sheet has audio playback but no keyboard-only walkthrough test.
- Physical Chrome 139+ Nano 4 / Console behaviour remains an external check (no
  device-integration code changed in this review).
