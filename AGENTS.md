# AGENTS.md — instructions for coding agents

## What this repository is

**My Memory** ("Pocket Knowledge") is a privacy-first personal knowledge app. Capture a photo,
voice memo, or note; ask for it later in plain words; get the answer back with the original capture
as evidence. The Web/Chrome build in `src/` is the only supported platform in this repository;
no native mobile app is part of this submission.

Before changing behaviour, read:

- `README.md` — user-facing overview and current status.
- `docs/ARCHITECTURE.md` — system index and hard boundaries.
- `docs/as-built/DATA.md` if touching storage; `docs/as-built/DESIGN.md` if touching UI.
- `docs/requirements/req-web-app.md` for acceptance criteria.
- `docs/plan/tasks.md` — single source of truth for tasks and documentation rules.

`docs/rfc/`, `docs/adr/` and `docs/prototypes/` are frozen design, not build sources.

## Non-negotiable invariants

These are product rules, not suggestions. Breaking them breaks the project's reason to exist.

1. **Privacy boundary.** Original blobs, transcripts, and embeddings never leave the device.
   Firestore receives **derived metadata only** (see `syncCaptureMetadata` in `src/lib/firebase.ts`).
   There is no cloud capture store.
2. **Citation or refusal.** No answer may contain a factual claim without a resolved source capture.
   `NOT_FOUND` / "Not found in memory" is the correct output when evidence is missing. Keep the
   fail-closed logic in `src/lib/answer.ts` intact.
3. **Human-in-the-loop forgetting.** The AI never deletes on its own: `src/lib/forget.ts` only
   proposes. Owners may manually trash or confirm permanent delete; trash purges past `purgeAt`
   on app open (explicit user-visible exception, recoverable for 30 days before then).
4. **Protected captures stay protected.** A unique health/safety/people/blurry capture (`protectedReason`)
   is auto-detected (`src/lib/protection.ts`) and excluded from proposals regardless of score. Remote Config may tune thresholds, never this rule.
5. **Provenance is explicit.** `InferenceSource` is `ON_DEVICE`, `IN_CLOUD`, or `SIMULATED`. Never
   present `SIMULATED` as a real model run. The UI label must come from the SDK response, not a guess.
6. **Model pins.** Gemini Nano 4 only for on-device inference (no Nano 3 / Nano 2 downgrade) and
   EmbeddingGemma 2 only as the production embedder. Do not silently substitute another model or a
   different embedder. `src/lib/embeddings.ts` deliberately uses a local lexical fallback — keep that
   boundary explicit rather than swapping in a neural provider unnoticed.
7. **Originals are immutable.** Derived text, structured JSON, and embeddings are indexes only. The
   original is read-only and the user may correct derived text without mutating it.
8. **English-first.** UI defaults to English; Vietnamese is an optional toggle. Documentation and
   demo copy stay in English.

## Repository layout

```
src/
  App.tsx                 screen/tab shell and top-level state
  main.tsx                entry point
  types.ts                all shared domain types (start here for data shapes)
  styles.css              Tailwind + custom styles
  components/
    Memories.tsx · Ask.tsx · Forget.tsx · Trash.tsx   capture timeline, QA, proposals, 30-day trash
    SignInGate.tsx · DetailSheet.tsx · Onboarding.tsx  Google/demo auth gate, detail sheet, onboarding
    BottomNav.tsx · Hud.tsx · Toast.tsx               tabs, 3-counter HUD, 5s undo toast
  lib/
    firebase.ts           Firebase init, Auth, App Check, Remote Config, /users/{uid}/captures sync
    config.ts             env-backed settings and defaults
    ai.ts                 ONLY_ON_DEVICE extraction, PREFER_ON_DEVICE / cloud QA, sensitive filter
    answer.ts             fail-closed claim verifier and answer assembly
    search.ts             local retrieval, tag boost + long-synthesis intent detection
    embeddings.ts         512-dim signed lexical embeddings, EN/VI synonyms, stopwords
    store.ts              UID-partitioned IndexedDB persistence and explicit Demo seeding
    forget.ts · protection.ts  F1/F2 proposals, auto F4 protection, manual trash & purgeAt
    exif.ts · tags.ts     JPEG EXIF capture timestamps, auto-tag grouping (threshold 0.85)
    i18n.ts               English/Vietnamese strings
docs/
  README.md · ARCHITECTURE.md   doc map + system index (moved from root)
  plan/tasks.md                 single source of truth — read before any work
  requirements/ · as-built/     BRD/REQ + current data/UI/verification truth
  rfc/ · adr/                   frozen design + decisions
  operations/ · prototypes/     runbooks + historical design artifacts
firebase.json             Hosting + Firestore rules config
firestore.rules           per-user /users/{uid}/captures/{captureId} metadata-only rules
```

## Development

```bash
npm install
npm run dev         # Vite dev server
npm run typecheck   # tsc -b --pretty false
npm run lint        # ESLint across src/ and tests/
npm test            # Node test suite (tests/core.test.ts)
npm run build       # tsc -b && vite build
npm run preview     # serve dist/ locally
```

Run `npm run typecheck && npm run lint && npm test && npm run build` before declaring a task
done; verify live Chrome Nano 4 / Console behaviour manually when changing device integrations.

### Environment

Copy `.env.example` to `.env` and fill in the Firebase web app config. `.env` and `.env.*` are
gitignored (`.env.example` is the tracked template). Never commit real credentials, API keys, or
App Check debug tokens. In dev the debug token is printed in the browser console and must be
allow-listed in the Firebase console.

Settings come from `VITE_*` vars with safe defaults in `src/lib/config.ts`; Remote Config can
override `cloud_model`, `duplicate_threshold`, `retrieval_threshold`, and `trash_retention_days`.
`VITE_SEED_DEMO` defaults to `false`; explicit **Demo mode** on `SignInGate` seeds `demo: true`
captures under `ownerUid: 'demo'`, isolated from Google accounts.

## Firebase setup

Firebase AI Logic requires two enabled APIs. With the **Gemini Developer API** provider:

- `generativelanguage.googleapis.com`
- `firebasevertexai.googleapis.com`

With the **Agent Platform Gemini API** (formerly Vertex AI; requires Blaze):

- `aiplatform.googleapis.com`
- `firebasevertexai.googleapis.com`

Enabling services alone is not enough — run through the Firebase console **AI Services → AI Logic →
Get started** flow (or `npx firebase-tools@latest init ailogic`) so the service account is provisioned
and the API key allowlist is set. App Check enforcement is required for AI Logic.

`firestore.rules` enforces per-user `request.auth.uid` ownership under `/users/{uid}/captures/{captureId}`
with schema allowlist validation; never widen rules to include blobs, transcripts, emails, or embeddings.

### Firebase skills

Firebase skills are installed on demand and are **not** committed to this repository. If they are
missing from `.agents/skills/`, pull them from the official source before proceeding:

```bash
npx skills add firebase/agent-skills
```

Source and skill list: <https://firebase.google.com/docs/ai-assistance/agent-skills>

Run this from the repository root so the skills install locally in this project, not globally —
do not pass `-g`. To refresh later: `npx skills update`. The installed files and `skills-lock.json`
are gitignored.

## Task planning (required)

`docs/plan/tasks.md` is the **single source of truth** for all work. Do not keep a
parallel checklist in chat, comments, or another file.

- **Plan before coding.** Before touching any file, read `docs/plan/tasks.md`,
  identify the task, and make a short implementation plan in the conversation:
  files to change, behaviour, and verification. Do not start from memory.
- If the requested work is not in the plan, add it as a new `- [ ]` task first;
  do not implement an untracked task.
- Keep tasks scoped. If a task is too large, split it into smaller `- [ ]`
  items in the plan before implementing.
- **Mark done in the plan.** After verification (`npm run typecheck && npm run
  build` plus the relevant manual check), change the task from `- [ ]` to
  `- [x]`. Add a short note under the task if the result differs from the plan,
  needs a follow-up, or cannot be verified here. Never mark a task done only
  because code was written.
- Do not mark parent/summary items done while child tasks remain unchecked.
  Do not edit or delete completed tasks unless correcting the record.
- If blockers or decisions are needed, write them in the plan (under Design
  decisions or as a note on the task) instead of leaving them only in chat.

## Working style

- Keep changes small and scoped; do not reformat untouched files.
- Match existing naming and module boundaries: pure logic goes in `src/lib/`, UI in `src/components/`.
- Preserve the `InferenceSource` and `Claim` data shapes; the HUD and evidence sheet depend on them.
- When adding an inference path, make the fallback explicit and label it; never degrade silently.
- When touching the forgetting flow, re-read REQ-004/REQ-005 and `docs/as-built/specs/forgetting.md` first.
- Avoid adding third-party dependencies unless there is no local solution — the app must work offline.
- Describe limitations honestly in docs; design targets (e.g. sub-second search) are not measured
  benchmarks.

## Documentation rules for agents

- Write facts once in `docs/plan/tasks.md`, `docs/requirements/`, `docs/as-built/`
  and `contracts/`; reference stable IDs (`REQ-`, `INV-`, `UI-`, `ADR-`), not
  section numbers.
- `docs/rfc/`, `docs/adr/` and `docs/prototypes/` are frozen once agreed; never
  edit them silently. Corrections are explicit dated amendments.
- Mark claims `Verified`, `Claimed` or `UNVERIFIED`. A doc without evidence is
  honest about that; it does not soften the claim.
- Keep repo docs in English. Vietnamese belongs in chat and review notes.
- No secrets in docs. Run `npm run typecheck && npm run build` and check doc
  links before declaring a docs task done.

## Quick checklist before committing

- [ ] Work was planned in `docs/plan/tasks.md` before coding.
- [ ] Completed tasks are marked `- [x]` in `docs/plan/tasks.md` after verification.
- [ ] `npm run typecheck && npm run build` pass.
- [ ] No secrets, `.env`, or debug tokens staged.
- [ ] No original/derived content added to Firestore writes.
- [ ] No uncited claims or silent model substitution introduced.
- [ ] Forgetting remains proposal-only; protected captures stay excluded.
- [ ] Demo data is still marked as demo.
