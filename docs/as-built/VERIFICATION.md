# Verification

- Owner: Duy · Last verified: 2026-11-23
- Check commands: `npm run typecheck`, `npm run lint`, `npm test` (`39` tests across `11` suites in `tests/core.test.ts`), `npm run build`
- Live device / Console caveats: Automated unit and corpus tests verify local search, fail-closed claim verification, offline synthesis refusal, sensitive-entity detection, F1/F2/F4 forgetting + trash purge, auto-tagging, JPEG EXIF parsing, and editable embedding groups (reconcile/split/rename/move/remove). Physical Chrome 139+ Nano 4 hardware behavior, mobile gallery import, and Firebase Console configuration remain manual external checks.

| Requirement | Component | Entity / Flow | Surface | Verified by |
|---|---|---|---|---|
| REQ-001 | CMP-001 | ENT-001 / FLOW-001 | UI-002 | Verified (unit/EXIF): `parseExifDateTimeOriginal` tested in `tests/core.test.ts`; camera/multi-select UI compiled cleanly (`npm run build`). Physical mobile Chrome gallery import needs manual device test. |
| REQ-001/003 | CMP-001, CMP-004 | ENT-005 / group flows | UI-002 | Verified (unit): `reconcileAutoGroups`, `splitGroup`, `renameGroup`, `moveCaptureToGroup`, and `removeGroup` pass in `tests/core.test.ts`; manual edits survive recompute, trashed captures stay ungrouped, and group deletion never removes captures. Physical UI check pending. |
| REQ-002 | CMP-003 | ENT-001 / FLOW-002 | UI-003 | Verified (unit/corpus): `search.ts` & `embeddings.ts` stopwords, EN/VI synonym retrieval, tag-only query retrieval, new-tag browse (local, cited), synonym-only hit, out-of-corpus refusal, AI error classification/timeouts, and a 50-capture local speed bound pass in `tests/core.test.ts`; shared tag scope + evidence tag chips compile (`npm run build`) but need a manual UI check. |
| REQ-003 | CMP-004 | ENT-001 / FLOW-002 | UI-002 | Verified (offline guard): `answer.ts` & `ai.ts` fail-closed `verifyClaim`, 5 in-corpus + 5 out-of-corpus Not-found checks, and offline long-synthesis connection guard pass in `tests/core.test.ts`. |
| REQ-004 | CMP-005 | ENT-002 / FLOW-003 | UI-004 | Verified (unit): F1 duplicate, F2 expired, F4 `protectedReason` exclusion (`scanForProposals`, `detectTextProtection`), and `applyDecision('keep')` pass in `tests/core.test.ts`. |
| REQ-005 | CMP-005 | ENT-001 / FLOW-003 | UI-004, UI-007 | Verified (unit): `moveToTrash` and `purgeExpiredTrash` (`purgeAt`) pass in `tests/core.test.ts`; Trash & DetailSheet delete/restore UI compiles (`npm run build`). |
| REQ-006 | CMP-007 | ownerUid partition | UI-001 | Verified (typecheck/lint/build): `SignInGate`, UID-partitioned IndexedDB (`store.ts`), and `/users/{uid}/captures/{captureId}` `firestore.rules` compile cleanly; Google provider Console sign-in & multi-user rule deployment need live Firebase project check. |
| REQ-007 | CMP-002, CMP-006 | FLOW-001, FLOW-002 | UI-006 | UNVERIFIED on live hardware — Nano 4 extraction/answer and App Check token exchange require Chrome 139+ with flags and provisioned Firebase Console project. |
| UI/UX review (2026-11-20) | CMP-001…007 | UI-002…007 | all screens | Verified (unit/build): 17 findings fixed; 2 new calendar-date-filter tests pass, typecheck/lint clean, production build succeeds. Contrast calculated and touch targets applied in code, but no automated axe or screen-reader run — see Process risks. |
| Entity approval & tag filters (2026-11-20) | CMP-001, CMP-004 | ENT-001 | UI-002, UI-003, UI-005 | Verified (unit): `prepareEntityTag` (add/tagged/sensitive/unusable) and `sortTagOptions` (count, tie-break, pinned selection) pass in `tests/core.test.ts`; UI compiles and builds. Manual device pass for wrapped/expanded tag chips and 375px layout still pending. |
| Responsive web layout (2026-11-21) | CMP-001…007 | UI-001…007 | all screens | Verified (build/static): typecheck, lint, tests and production build pass; generated CSS contains the `md:` drawer utility and safe-area rules. UNVERIFIED visually: no browser was available for the 375/768/1024/1280px pass, so no horizontal-scroll, focus-order or no-overlap claim is made. |
| Desktop workspace (2026-11-21) | CMP-001…007 | UI-001…007 | all screens | Verified (unit/build): `formatBytes`, `countByType`, `groupByDay`, `navTarget` and redacted `buildCopyText` pass in `tests/core.test.ts`; typecheck/lint/build pass. UNVERIFIED visually: no browser for the 375/768/1024/1280/1440px workspace, keyboard and focus pass. Recent questions stay in local user meta and are removed with account deletion. |
| Plain-language UI (2026-11-21) | CMP-001…007 | UI-001…007 | all screens | Verified (code/build): all technical labels moved behind the `technicalDetails` setting (off by default); provenance and Not-found stay explicit; demo greeting no longer uses "Demo" as a name. Typecheck/lint/29 tests/build pass. UNVERIFIED visually: no browser run for the toggle across 375–1440px. |
| Desktop workspace v2 (2026-11-21) | CMP-001…007 | UI-002…007 | desktop | Verified (unit/build): new date ranges, pagination and tag collections pass in `tests/core.test.ts`; typecheck/lint/build pass. UNVERIFIED visually: no browser for the full-width grid, Overview, compact filter bar or paging interaction. |
| Preview/tag-lock/Ask suggestions (2026-11-21) | CMP-001…007 | UI-002, UI-003, UI-005 | desktop + mobile | Verified (unit/build): `pickInspected`, narrow tag-secret detection and `suggestQuestions` (empty library, expiry, secrets excluded, online tag totals, VI, no fixed phrases) pass — 33/33 tests; answer check and cloud redaction unchanged. UNVERIFIED visually: no browser for the panel in Overview or the suggestion chips. |
| Expiry correctness (2026-11-21) | CMP-003 | ENT-001 | UI-003, UI-005 | Verified (unit): `validExpiry`/`captureExpiry` reject "null"/invalid dates; `verifyClaim` rejects "In null"; expiry question with no valid date returns Not found; valid dates answer with a numeric form that verifies. 34/34 tests pass. Storage repair of legacy `"null"` values runs on app open (code-verified, not device-verified). |
| UI/UX improvement pass & Stage Two UX (2026-11-22) | CMP-001…007 | UI-001…007 | all screens | Verified (unit/build): `runLocalSelfCheck` and `LOCAL_LOOKUP` call-mode propagation pass in `tests/core.test.ts`; `npm run typecheck`, `npm run lint` (0 errors), `npm test` (36/36 tests across 11 suites), and `npm run build` (`index-BZiPyeZ7.js`) pass. UNVERIFIED visually: no live browser available for the 375px–1440px visual, popover, and Demo walkthrough check. |
| Firestore metadata sync & per-device Cloud AI extraction consent (2026-11-22) | CMP-002, CMP-006 | ENT-001 / `cloudExtractConsent` | UI-002, UI-005, AccountMenu | Verified (unit/rules/build): `mergeRemoteMetadata` and `shouldUseCloudExtract` pass in `tests/core.test.ts`; `firestore.rules` compiled and released to Cloud Firestore; live Chrome Cloud AI extraction requires a manual browser run. |
| Multi-tag selection & Clear-all fix (2026-11-22) | CMP-001, CMP-003 | ENT-001 / `activeTags` | UI-002, UI-003 | Verified (unit/build): multi-tag `sortTagOptions` pinning, `toggleTagSelection`, and `filterByTags` (OR match + Untagged + Clear all) pass in `tests/core.test.ts` (`38/38` tests); live browser check of collection-view Clear-all transition remains a manual pass. |
| Cloud AI extraction fixes (2026-11-23) | CMP-002 | ENT-001 / FLOW-001 | UI-005, CloudExtractDialog | Verified (unit/build): `parseExtractionJson` (fenced JSON) and `shouldRetryCloudFallback` (404/model fallback without retrying 403/offline) pass (`39/39` tests); live Hosting test with real photo/note pending. |
| Desktop sidebar tag rail & demo walkthrough (2026-11-23) | CMP-001, CMP-003 | ENT-001 / `activeTags` | UI-002, UI-003, UI-008, DemoWalkthrough | Verified (headless browser + build): Playwright Chromium at 1440px ran demo mode end to end — the rail lists `#tag`/Untagged with live counts, selecting a tag filters Memories (view syncs out of Overview), the scope carries into Ask ("Scoped to" banner) and rail `Clear all` removes it, the mobile tag popover is hidden at `md+`, and all four demo-guide loops tick to "All 4 loops explored!" (Note capture, local Ask, Forget decision, jump + Restore in Trash) with no uncaught page errors. `npm run typecheck && npm run lint && npm test && npm run build` pass (`39/39` tests). Narrow viewports (375/768px) for the rail were not exercised. |
| Desktop sidebar browsing & demo checklist (2026-11-23) | CMP-001, CMP-003 | ENT-001 / `activeTags` | UI-002, UI-008, DemoChecklist | Verified (headless browser + build): Playwright Chromium at 1440px — `Filters` rows (type with counts, date, Group-by-tag) are visible in `SideNav` and absent from the main strip; selecting Photos, then This week, then Group-by-tag filters/counts update, the view switches to All memories and the Untagged group section renders; the sidebar 4-loop checklist ticks all steps to "All 4 loops explored!". At 375px the sidebar is hidden while the main filter strip and guide card are visible. 28/28 browser checks, no uncaught page errors; `npm run typecheck && npm run lint && npm test && npm run build` pass (`39/39` tests). |
| Demo guide removed (2026-11-23) | CMP-001…007 | guide UI removed | UI-002, UI-008, all viewports | Verified (headless browser + build): no guide text or section at 1440px or 375px; capture, local Ask, Forget decision and Trash restore still work; mobile filter strip intact. 18/18 browser checks, no uncaught page errors; typecheck, lint, 39/39 tests and build (`index-C1ZBH-HB.js`) pass. |
| Trash as a nav item (2026-11-23) | CMP-005 | ENT-001 / FLOW-003 | UI-002, UI-004, SideNav/BottomNav | Verified (headless browser + build): Trash is the fourth nav item at 1440px and 375px with the trashed-count badge; no trash button in the Overview filter strip; Back from Trash returns to the originating tab (Forget or Memories); 13/13 browser checks, no uncaught page errors. |
| Service worker stale-cache fix (2026-11-23) | CMP-001…007 | offline shell | all viewports | Verified (headless browser + build): with the SW installed and controlling the page, a stale cached asset is ignored while online (network-first), v2 cache is created, the new hashed JS is loaded, Overview has no trash control, and an offline reload still renders the shell; 8/8 browser checks, no uncaught page errors. |
| Compact cloud-extract status (2026-11-23) | CMP-006 | `cloudExtractConsent` | UI-002, SideNav, BottomNav area | Verified (headless browser + build): after granting consent, the long status banner is absent from main at 1440px and 375px; desktop shows "Cloud AI: On" in the SideNav status card, mobile shows a small cloud badge with the full label as aria-label; 8/8 browser checks, no uncaught page errors. |
| No empty filter-strip shell (2026-11-23) | CMP-001 | UI-002 / UI-008 | desktop | Verified (headless browser + build): the sticky strip is hidden at `md+` (no empty pill under the Overview greeting), suggested-tags review pill + refresh are in the SideNav TAGS section and open the review sheet; the mobile strip still works; 8/8 browser checks, no uncaught page errors. |
| Quiet UX polish (2026-11-23) | CMP-001…007 | provenance / Nano hint | UI-002, UI-003, UI-005 | Verified (headless browser + build): provenance chip tap reveals one plain-language line and closes again; Nano notice and Cloud AI prompt are compact and dismissible, shown only before they are acted on; no extra chrome at 1440px/375px; 9/9 browser checks, no uncaught page errors. |
| Review round 2: totals, masks & demo data (2026-11-24) | CMP-001…007 | ENT-001 / ENT-002 / FLOW-004 / FLOW-005 | UI-002, UI-003, UI-004, UI-005 | Verified (unit + headless browser + build): 42/42 tests cover local 512,000 VND aggregation with two citations, F1 re-proposal after Keep, pending-expiry masking helper, and fail-closed long synthesis (offline + no AI). Playwright Chromium 1440px/375px: demo SVG images load, duplicate badge appears, expired OTP hidden in timeline/detail with copy/ask disabled, one Keep increments "Kept safe" to 1, "total my lunch spending" returns 512,000 VND with both receipts, +Photo opens a file chooser, 12/12 checks, no uncaught errors. `npm run typecheck && npm run lint && npm test && npm run build` pass (`index-Vg7WBNz3.js`). UNVERIFIED: live Vertex AI timeout/fetch error path (no Firebase config in test environment); demo images are synthetic SVG illustrations, not photographs; mic recording still needs a real device. |
| Review round 3: relevance & duplicates (2026-11-24) | CMP-003, CMP-004 | ENT-001 / FLOW-003 | UI-003, Ask evidence | Verified (unit + headless browser + build): 44/44 tests cover the informative-word relevance gate, local duplicate answer with both pair captures cited, and rejection of the 2000 EXIF sentinel. Playwright Chromium 1440px: asking "duplicate photos" returns "1 duplicate pair found" with the two lunch receipts and no unrelated portrait; "wifi" still answers, bare "photos" returns Not found; evidence card shows "Evidence" instead of repeating an identical answer; 6/6 checks, no uncaught errors. `npm run typecheck && npm run lint && npm test && npm run build` pass (`index-DiIlk-aj.js`). UNVERIFIED: real photo with an unset camera clock (covered by unit test, not a physical device). |
| Ask suggestions de-duplicated from tags (2026-11-26) | CMP-003 | ENT-001 / tag rail | UI-003, Ask discovery | Verified (unit + headless browser + build): 44/44 tests; `suggestQuestions` with `knownTags` returns no tag-name or tag-total question and skips recent questions. Playwright Chromium 1440px with a `#myphoto` tag added via the detail sheet: the five "From your memories" chips contain no tag name and no "Total my #" chip, while "Ask by tag" lists `#myphoto`; no uncaught errors. `npm run typecheck && npm run lint && npm test && npm run build` pass (`index-D5nMnuOT.js`). |
| Single query input (2026-11-26) | CMP-001, CMP-003 | Ask query | UI-002, UI-003, DesktopTopBar | Verified (headless browser + unit/build): the desktop top bar has 0 query inputs (capture + language buttons only); the Ask page has exactly 1 query box and Ctrl/⌘K focuses it; no uncaught errors. `npm run typecheck && npm run lint && npm test && npm run build` pass (`index-D3Mq8GG-.js`). |
| Review fixes: chips & hints (2026-11-24) | CMP-001, CMP-006 | provenance / tag groups / Cloud AI consent | UI-002, UI-003, UI-005 | Verified (headless browser + unit/build): Playwright Chromium in fresh demo sessions at 1440px and 375px — no nested `button button`, static chip on each card, tapping it opens one detail sheet, the chip in the sheet expands and collapses its plain-language hint, the suggestions dialog closes after the last group is dismissed and stays closed, no console warnings or uncaught errors (14/14 checks). `npm run typecheck && npm run lint && npm test && npm run build` pass (39/39 tests; `index-j_cKHHZQ.js`). UNVERIFIED: the `role="img"` cloud chip needs Cloud AI consent, unavailable in demo mode without Firebase config; live provider retention behaviour for the new hint wording was not checked. |
| Plural labels, demo photos, cloud honesty (2026-11-30) | CMP-001, CMP-003, CMP-006 | ENT-001 / FLOW-003 / FLOW-005 | UI-002, UI-003, UI-005 | Verified (unit/build): 57/57 tests cover EN singular/plural labels, cited-source type counts, the 2-photo seed with text evidence and a sanitised OTP illustration, and the offline refusal keeping `SIMULATED`/`LOCAL_LOOKUP` with explicit "nothing was sent" wording. `npm run typecheck && npm run lint && npm test && npm run build` pass (`index-dvjUQZjq.js`). UNVERIFIED: live browser rendering of the new labels/illustrations and a real `ON_DEVICE`/`IN_CLOUD` HUD run (no Nano / live AI Logic in this VM); see the filming checklist below. |

**2026-11-23 correction:** the "Try the 4 core loops" guide was removed the
same day it moved to the sidebar. The two rows mentioning `DemoWalkthrough` /
`DemoChecklist` are historical verification records (Verified when the guide
shipped); the removal row above is the current as-built state. The four loops
themselves remain part of the app, just no longer guided.

## Input coverage

Automated corpus tests in `tests/core.test.ts` cover 5 EN/VI in-corpus questions, 5 out-of-corpus/trashed questions (`notFound: true`), whole-number and alphanumeric token verification, offline synthesis refusal, and sensitive-entity detection. The full 20-item manual field dataset in `docs/rfc/001-my-memory-csd.md` remains an external manual device evaluation.

## Process risks

- Human approval of forget decisions cannot be fully machine-verified; owner Duy
  reviews the Forget UI manually.
- The 2026-11-20 accessibility work (44px targets, 16px inputs, ≥11px labels,
  WCAG AA colour tokens, dialog focus handling) is verified by tests and code
  inspection only. An on-device visual pass at 375px, axe audit, and
  screen-reader walkthrough remain manual external checks.
- Live Firebase AI Logic behaviour depends on console provisioning outside the
  repo; no evidence of that state is committed here.

## Crystallization parity

`docs/rfc/001-my-memory-csd.md` was frozen with an extraction map at the top of
the file. Parity result: partial — requirements, topology and decisions were
extracted; the 20-item test set in the CSD remains in the historical RFC and has
not been converted into executable tests. This is recorded as UNVERIFIED, not
as a pass.

## Hybrid verification on the filming machine (2026-11-30)

Status: UNVERIFIED — no Gemini Nano and no live Firebase AI Logic in the
cloud VM, so the live run must happen on the filming machine. The code fix
below is covered by unit tests in `tests/core.test.ts`; the live behaviour is
not.

### Why this section exists

The 2026-11-28 live check showed a long cloud synthesis question returning
"Not found" after ~13.5 s with callMode `ONLY_IN_CLOUD`. The model had
answered, but the answer was discarded. Root cause, found 2026-11-30: the
claim verifier in `src/lib/answer.ts` (`parseClaims`) demanded that every
number appear in **every** cited capture. A correct synthesis listing two
receipts, each with its own amount, could never verify by construction.
Fixed 2026-11-30: a multi-cited sentence is now verified against the **union**
of its cited captures (still fail-closed — a computed total present in no
cited capture still fails). The cloud answer prompt was hardened at the same
time: quote numbers exactly, never compute sums/totals, list each value
separately with its own citation. Totals are answered locally by the
deterministic aggregate, not by the model.

### Console prerequisites (UNVERIFIED, outside this repo)

Live cloud behaviour depends on console provisioning that no commit can
prove. Before filming, confirm in the Firebase console:

1. AI Logic **Get started** flow has been run (provisions the service
   account and the API key allowlist). See `docs/plan/tasks.md` — still an
   unchecked item.
2. A reCAPTCHA Enterprise key is registered for the Web app under App Check,
   with enforcement on. Also still unchecked in `docs/plan/tasks.md`.

If either is missing, cloud calls fail and long synthesis degrades to the
labelled local fallback; that is expected behaviour, not a code bug.

### ON_DEVICE check

1. Filming machine: Chrome desktop 139+ with Gemini Nano 4 downloaded
   (`chrome://components` → Optimization Guide On Device Model).
2. Sign in to Demo mode, press **Reset demo data**.
3. Ask a short question, e.g. "wifi password".
4. Open the HUD: expect `inferenceSource` **ON_DEVICE** and callMode
   `ONLY_ON_DEVICE`.
5. If the HUD shows `SIMULATED` / `LOCAL_LOOKUP`, Nano is not ready on that
   profile — check the model download and do not present the local fallback
   as a model run.

### IN_CLOUD check

Ask the pinned long-synthesis question: **"Summarize what I captured about
medicine"**. It contains "summarize", so it routes `ONLY_IN_CLOUD` with
summaries only (never tags, originals, or embeddings). Expect a grounded
answer citing both medicine captures (the box and the voice memo) and the HUD
to log **IN_CLOUD**.

Notes for filming:

- The primary model (`gemini-4-hydrogen`, changed 2026-11-30) may take up to
  ~12 s before the fast fallback (`gemini-3.5-flash-lite`) answers, so a total
  of ~13 s is expected
  behaviour, not a failure. Allow a jump cut when filming.
- The cloud answer lists each value separately with its citation; it never
  states a computed total. For the total, ask "total my lunch spending" —
  expect **445,000 VND**, `LOCAL_LOOKUP`, ~1 ms, from the deterministic
  aggregate.
- Never hardcode HUD values. A `SIMULATED` label is an honest local fallback,
  not a model run.

### Why Demo Mode showed 0 on-device | 0 cloud (2026-11-30)

Owner report: "Summarize my lunch receipts and cafe menu" + **Send to cloud**
returned `LOCAL_LOOKUP` / `OFFLINE_SYNTHESIS_REQUIRES_CONNECTION`, with the HUD
still at 0 | 0. Diagnosis: `navigator.onLine` was false, so
`answerQuestion()` in `src/lib/ai.ts` refused before loading the SDK. No data
was sent and no model ran; `SIMULATED` / `LOCAL_LOOKUP` is the correct
provenance and the two real counters must stay at zero. The consent dialog is
now suppressed while offline, and the refusal text states explicitly that
nothing was sent and no model ran. Do not relabel this path as `IN_CLOUD` or
`ON_DEVICE` for the video.

Checklist for a genuine HUD scene (all items are external to this repo and
remain UNVERIFIED here):

1. Browser must be online: `navigator.onLine === true` (a wired connection,
   not Chrome's offline mode). If it is false, the offline refusal is expected.
2. `.env` must carry the Firebase Web config (`VITE_FIREBASE_API_KEY`,
   `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`) and
   `VITE_RECAPTCHA_SITE_KEY`; rebuild and redeploy after any change.
3. Firebase console: run **AI Services → AI Logic → Get started** so the
   service account and API key allowlist exist (still unchecked in
   `docs/plan/tasks.md`).
4. Firebase console: register the reCAPTCHA Enterprise key under App Check and
   keep enforcement on. In local Chrome dev, copy the debug token printed in
   the browser console and allow-list it under
   **App Check → Apps → Manage debug tokens** (also still unchecked).
5. **ON_DEVICE:** Chrome desktop 139+, Prompt API flag enabled, Gemini Nano 4
   downloaded. Short questions should then log `ON_DEVICE` /
   `ONLY_ON_DEVICE`; otherwise the local lookup is the honest result.
6. **IN_CLOUD:** ask a long synthesis question online, confirm the sensitive
   dialog only if you want derived summaries sent, and expect HUD `IN_CLOUD` /
   `ONLY_IN_CLOUD` from the SDK response. If console provisioning is missing,
   `CLOUD_SYNTHESIS_FAILED` is the honest failure, not a code bug.

Metadata-only privacy still applies: originals, transcripts, tags and
embeddings never leave the device; only derived summaries go to the cloud.
