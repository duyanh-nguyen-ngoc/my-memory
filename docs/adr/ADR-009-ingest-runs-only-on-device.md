# ADR-009: Ingest runs ONLY_ON_DEVICE

- Status: Accepted · Date: 2026-11-17 · Related: RFC-001 §15, REQ-007
- Supersedes: none

## Context

`PREFER_ON_DEVICE` falls back to cloud automatically and would forward an
original image or transcript off the device.

## Decision

Extraction uses `ONLY_ON_DEVICE`. On failure the capture is kept with a minimal
local derivation and an error; no model substitution or cloud fallback for the
original. The Web build's lexical embedder is an explicit, labelled deviation
from the design's EmbeddingGemma 2 pin, not a silent replacement.

## Rejected alternatives

- `PREFER_ON_DEVICE` for image extraction.
- Retrying extraction in cloud when Nano is unavailable.

## Consequences

A device without Nano cannot extract fields at capture time; the original and
local search remain available.

## Verification

`UNVERIFIED — no live smoke-test log`; enforcement point is `extractCapture` in
`src/lib/ai.ts`.

## Amendment (2026-11-22)

By owner decision, `extractCapture` keeps `ONLY_ON_DEVICE` as the default, and
adds an **explicit per-device user agreement** (`cloudExtractConsent`, stored
locally in IndexedDB user meta and never synced across devices). When the user
explicitly accepts that agreement on the current device and is online,
`extractCapture` runs `ONLY_IN_CLOUD` (`gemini-3.8-flash` / fallback
`gemini-3.5-flash-lite`) via Firebase AI Logic with JSON schema output instead of
relying on the local Nano model (which is unavailable on mobile/Android or may
be lower quality). Originals still stay strictly on-device in IndexedDB and are
never stored in Firebase Storage or Firestore.
