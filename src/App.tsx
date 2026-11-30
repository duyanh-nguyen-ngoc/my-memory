import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Fingerprint, Languages, X } from 'lucide-react';
import type {
  AuthSession,
  CallMode,
  CaptureRecord,
  Decision,
  ExtractionRequest,
  ForgetProposal,
  HudEvent,
  Language,
  Tab,
  TagGroupProposal,
} from './types';
import { isFirebaseConfigured, settings } from './lib/config';
import { useStorageEstimate } from './lib/storage';
import { useOnlineStatus } from './lib/useOnlineStatus';
import { countByType, type DateFilter, type TypeFilter } from './lib/dateFilter';
import { validExpiry } from './lib/expiry';
import {
  initFirebase,
  getServices,
  fetchCaptureMetadata,
  syncCaptureMetadata,
  deleteCaptureMetadata,
  deleteAllUserMetadata,
  signOutFirebase,
} from './lib/firebase';
import { mergeRemoteMetadata } from './lib/metadataSync';
import { initializeDeviceModel, extractCapture, probeNanoAvailability, type NanoAvailability } from './lib/ai';
import { EMBEDDING_DIM, embed, normalize } from './lib/embeddings';
import { detectProtection } from './lib/protection';
import {
  addHudEvent,
  cleanupDemoRecordsForUser,
  deleteCapture,
  deleteProposal,
  deleteUserAccountData,
  getCaptures,
  getHudEvents,
  clearHudEvents,
  resetDemoData,
  getMeta,
  getProposals,
  getUserMeta,
  saveCapture,
  saveProposal,
  seedDemoCaptures,
  setMeta,
  setUserMeta,
} from './lib/store';
import { buildAnswer } from './lib/answer';
import { isDuplicateQuestion } from './lib/duplicateBrowse';
import { tagBrowseTarget } from './lib/search';
import { applyDecision, hasPendingExpiryReview, moveToTrash, purgeExpiredTrash, scanForProposals } from './lib/forget';
import { computeTagGroups, rebuildSearchText } from './lib/tags';
import { filterByTags, toggleTagSelection } from './lib/tagOptions';
import { t } from './lib/i18n';
import { makeThumbnail } from './lib/thumbnails';
import { copyCounts } from './lib/duplicateCount';
import Onboarding from './components/Onboarding';
import SignInGate from './components/SignInGate';
import BottomNav from './components/BottomNav';
import SideNav from './components/SideNav';
import AccountMenu from './components/AccountMenu';
import DesktopTopBar, { type QuickCapture } from './components/DesktopTopBar';
import Memories from './components/Memories';
import Ask from './components/Ask';
import Forget from './components/Forget';
import Trash from './components/Trash';
import DetailSheet from './components/DetailSheet';
import Hud from './components/Hud';
import Toast from './components/Toast';
import CloudExtractDialog from './components/CloudExtractDialog';
import SensitiveCloudDialog from './components/SensitiveCloudDialog';

interface ToastState {
  message: string;
  undo?: () => void;
}

interface CloudExtractState {
  consent: boolean;
  dialogOpen: boolean;
  pendingCapture: CaptureRecord | null;
  reExtracting: boolean;
  error: string | null;
}

const CLOUD_EXTRACT_INITIAL: CloudExtractState = {
  consent: false,
  dialogOpen: false,
  pendingCapture: null,
  reExtracting: false,
  error: null,
};

export default function App() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [tab, setTab] = useState<Tab>('memories');
  const [captures, setCaptures] = useState<CaptureRecord[]>([]);
  const [proposals, setProposals] = useState<ForgetProposal[]>([]);
  const [hudEvents, setHudEvents] = useState<HudEvent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<string[]>([]);
  const [recentQuestions, setRecentQuestions] = useState<string[]>([]);
  const [technicalDetails, setTechnicalDetails] = useState(false);
  const [previewEnabled, setPreviewEnabled] = useState(false);
  // One machine instead of five independent hooks: every transition below is a
  // single patch, so the consent dialog, pending target and error stay in sync.
  const [cloud, setCloud] = useState<CloudExtractState>(CLOUD_EXTRACT_INITIAL);
  const patchCloud = (patch: Partial<CloudExtractState>) =>
    setCloud((prev) => ({ ...prev, ...patch }));
  const [toast, setToast] = useState<ToastState | null>(null);
  const [sensitiveConfirm, setSensitiveConfirm] = useState<{
    captures: CaptureRecord[];
    resolve: (allowed: boolean) => void;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [askSeed, setAskSeed] = useState<string | undefined>(undefined);
  const [askCaptureId, setAskCaptureId] = useState<string | undefined>(undefined);
  const [askNonce, setAskNonce] = useState(0);
  const [captureRequest, setCaptureRequest] = useState<{ kind: QuickCapture; nonce: number } | undefined>();
  const [nanoStatus, setNanoStatus] = useState<NanoAvailability>('unsupported');
  const [dismissedTagGroups, setDismissedTagGroups] = useState<string[]>([]);
  const [renamedTagGroups, setRenamedTagGroups] = useState<Record<string, string>>({});
  const [tagGroups, setTagGroups] = useState<TagGroupProposal[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [groupByTag, setGroupByTag] = useState(false);
  const [memoriesViewOverride, setMemoriesViewOverride] = useState<
    { view: 'overview' | 'all'; nonce: number } | undefined
  >();
  const viewNonceRef = useRef(0);
  const activeUidRef = useRef<string | undefined>(undefined);
  const [trashReturnTab, setTrashReturnTab] = useState<Tab>('forget');
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const booted = useRef(false);
  const storageUsage = useStorageEstimate();
  const online = useOnlineStatus();

  useEffect(() => {
    if (!tagGroups.length) setSuggestionsOpen(false);
  }, [tagGroups.length]);

  const syncTagSuggestions = async (
    currentCaptures: CaptureRecord[],
    dismissed: string[],
    renamed: Record<string, string> = renamedTagGroups,
  ) => {
    // Demo captures already carry their tags from the seed. Suppress the
    // suggestion pill in a pure-demo library instead of offering a second,
    // redundant tagging step during a recording.
    const eligible = currentCaptures.filter((capture) => !capture.demo);
    if (!eligible.length) {
      setTagGroups([]);
      return;
    }
    const { groups, suggestedByCapture } = computeTagGroups(eligible, settings, dismissed);
    const overridesByOriginal = new Map<string, string>();
    const overridden = groups.map((group) => {
      const label = renamed[group.fingerprint]?.trim() || group.label;
      if (label !== group.label) overridesByOriginal.set(group.label, label);
      return label === group.label ? group : { ...group, label };
    });
    if (overridesByOriginal.size) {
      for (const [captureId, labels] of suggestedByCapture) {
        suggestedByCapture.set(
          captureId,
          labels.map((label) => overridesByOriginal.get(label) || label),
        );
      }
    }
    setTagGroups(overridden);
    const updatedCaptures: CaptureRecord[] = [];
    for (const capture of eligible) {
      const nextSuggested = suggestedByCapture.get(capture.id) || [];
      const prevSuggested = capture.suggestedTags || [];
      const changed =
        nextSuggested.length !== prevSuggested.length ||
        nextSuggested.some((item, idx) => item !== prevSuggested[idx]);
      if (changed) {
        updatedCaptures.push({
          ...capture,
          suggestedTags: nextSuggested.length ? nextSuggested : undefined,
        });
      }
    }
    if (updatedCaptures.length) {
      // One await for the whole batch: interactions should not get slower as the
      // library grows (IndexedDB writes are independent, so run them together).
      await Promise.all(
        updatedCaptures.map((record) =>
          saveCapture(record).catch((err) => console.warn('[store] save suggestedTags failed', err)),
        ),
      );
      const byId = new Map(updatedCaptures.map((u) => [u.id, u]));
      setCaptures((prev) => prev.map((c) => byId.get(c.id) || c));
    }
  };

  const log = (
    label: string,
    source: HudEvent['source'],
    latencyMs: number,
    detail?: string,
    callMode?: CallMode,
  ) => {
    const ownerUid = session?.uid;
    const event: HudEvent = {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      label,
      source,
      ...(callMode ? { callMode } : {}),
      latencyMs,
      detail,
      ...(ownerUid ? { ownerUid } : {}),
    };
    setHudEvents((prev) => [event, ...prev].slice(0, 30));
    void addHudEvent(event).catch((err) => console.warn('[store] addHudEvent failed', err));
  };

  const loadWorkspaceForSession = async (activeSession: AuthSession) => {
    const uid = activeSession.uid;
    activeUidRef.current = uid;
    if (activeSession.mode === 'google') {
      await cleanupDemoRecordsForUser(uid);
    } else {
      await seedDemoCaptures(true);
      // A recording must start with a clean HUD log (no stale 24/11 errors).
      await clearHudEvents(uid);
    }
    const [
      loadedCaptures,
      loadedProposals,
      loadedHud,
      savedLang,
      savedOnboarding,
      probedNano,
      savedDismissed,
      savedRenamed,
      savedRecentQuestions,
      savedTechnical,
      savedPreview,
      savedCloudExtract,
    ] = await Promise.all([
      getCaptures(uid),
      getProposals(uid),
      getHudEvents(uid),
      getUserMeta<Language>(uid, 'language', language),
      getUserMeta<boolean>(uid, 'onboardingDone', false),
      probeNanoAvailability(),
      getUserMeta<string[]>(uid, 'dismissedTagGroups', []),
      getUserMeta<Record<string, string>>(uid, 'renamedTagGroups', {}),
      getUserMeta<string[]>(uid, 'recentQuestions', []),
      getUserMeta<boolean>(uid, 'technicalDetails', false),
      getUserMeta<boolean>(uid, 'previewEnabled', false),
      getUserMeta<boolean>(uid, 'cloudExtractConsent', false),
    ]);

    const syncUid = activeSession.mode === 'google' ? uid : undefined;
    const { active: activeCaptures, purged } = purgeExpiredTrash(loadedCaptures);
    // One-time data repair: invalid expiry values (e.g. the text "null") must
    // never be treated as a real date. Correct only this derived field.
    const repairedCaptures = await Promise.all(
      activeCaptures.map(async (capture) => {
        if (capture.expiryDate === null || validExpiry(capture.expiryDate)) return capture;
        const fixed: CaptureRecord = { ...capture, expiryDate: null };
        await saveCapture(fixed).catch((err) => console.warn('[store] expiry repair failed', err));
        return fixed;
      }),
    );
    let currentProposals = loadedProposals;
    if (purged.length) {
      const purgedIds = new Set(purged.map((c) => c.id));
      const staleProposals = loadedProposals.filter((p) => purgedIds.has(p.captureId));
      await Promise.all([
        ...purged.map((c) => deleteCapture(c.id).catch((err) => console.warn('[store] purge deleteCapture failed', err))),
        ...staleProposals.map((p) => deleteProposal(p.id).catch((err) => console.warn('[store] purge deleteProposal failed', err))),
        ...purged.map((c) => deleteCaptureMetadata(c.id, syncUid)),
      ]);
      currentProposals = loadedProposals.filter((p) => !purgedIds.has(p.captureId));
    }

    const migratedCaptures = await Promise.all(
      repairedCaptures.map(async (c) => {
        if (c.embedding.length === EMBEDDING_DIM) return c;
        const next = { ...c, embedding: await embed(rebuildSearchText(c) || c.summary || 'capture') };
        await saveCapture(next).catch((err) => console.warn('[store] re-embed migration failed', err));
        return next;
      }),
    );

    let workspaceCaptures = migratedCaptures;
    if (activeSession.mode === 'google') {
      const remoteDocs = await fetchCaptureMetadata(uid);
      const { merged, added } = await mergeRemoteMetadata(migratedCaptures, remoteDocs, uid);
      if (added.length) {
        await Promise.all(
          added.map((record) => saveCapture(record).catch((err) => console.warn('[store] save remote metadata failed', err))),
        );
        workspaceCaptures = merged;
      }
    }

    setSession(activeSession);
    setCaptures(workspaceCaptures);
    setProposals(currentProposals);
    setHudEvents(loadedHud);
    setLanguage(savedLang);
    setOnboardingDone(savedOnboarding);
    setNanoStatus(probedNano);
    setDismissedTagGroups(savedDismissed);
    setRenamedTagGroups(savedRenamed);
    setRecentQuestions(savedRecentQuestions);
    setTechnicalDetails(savedTechnical);
    setPreviewEnabled(savedPreview);
    patchCloud({ consent: savedCloudExtract });

    const fresh = scanForProposals(workspaceCaptures, settings.duplicateThreshold, currentProposals).map((p) => ({
      ...p,
      ownerUid: uid,
    }));
    for (const proposal of fresh) await saveProposal(proposal);
    if (fresh.length) setProposals([...currentProposals, ...fresh]);

    await syncTagSuggestions(workspaceCaptures, savedDismissed, savedRenamed);
    if (purged.length) {
      setToast({ message: t(savedLang, 'purgedExpiredCount', { n: purged.length }) });
    }
  };

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    (async () => {
      try {
        const services = await initFirebase();
        if (isFirebaseConfigured && services.error) {
          setFirebaseError(services.error);
        }
        const [savedGlobalLang, cachedSession] = await Promise.all([
          getMeta<Language>('language', 'en'),
          getMeta<AuthSession | null>('activeAuthSession', null),
        ]);
        setLanguage(savedGlobalLang);
        if (cachedSession?.uid) {
          await loadWorkspaceForSession(cachedSession);
        } else {
          setNanoStatus(await probeNanoAvailability());
        }
      } catch (error) {
        console.error('[app] boot initialization failed', error);
        if (isFirebaseConfigured) {
          setFirebaseError(error instanceof Error ? error.message : String(error));
        }
      } finally {
        setReady(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeLanguage = (next: Language) => {
    setLanguage(next);
    void setMeta('language', next).catch((err) => console.warn('[store] setMeta(language) failed', err));
    if (session?.uid) {
      void setUserMeta(session.uid, 'language', next).catch((err) =>
        console.warn('[store] setUserMeta(language) failed', err),
      );
    }
  };

  const completeOnboarding = () => {
    setOnboardingDone(true);
    if (session?.uid) {
      void setUserMeta(session.uid, 'onboardingDone', true).catch((err) =>
        console.warn('[store] setUserMeta(onboardingDone) failed', err),
      );
    }
  };

  /** All per-session view state is reset in one place (sign-in and sign-out). */
  const resetSessionState = () => {
    setTab('memories');
    setSelectedId(null);
    setInspectedId(null);
    setDetailOrder([]);
    setToast(null);
    setSensitiveConfirm(null);
    setSuggestionsOpen(false);
    setTypeFilter('all');
    setDateFilter('all');
    setGroupByTag(false);
    setActiveTags([]);
    setCaptures([]);
    setProposals([]);
    setHudEvents([]);
    setTagGroups([]);
    setDismissedTagGroups([]);
    setRenamedTagGroups({});
    setRecentQuestions([]);
    setTechnicalDetails(false);
    setCloud(CLOUD_EXTRACT_INITIAL);
    setCaptureRequest(undefined);
    setMemoriesViewOverride(undefined);
    activeUidRef.current = undefined;
  };

  const handleAuthenticated = async (nextSession: AuthSession) => {
    await setMeta('activeAuthSession', nextSession).catch((err) =>
      console.warn('[store] save activeAuthSession failed', err),
    );
    resetSessionState();
    await loadWorkspaceForSession(nextSession);
  };

  const handleSignOut = async () => {
    await setMeta('activeAuthSession', null).catch(() => undefined);
    await signOutFirebase();
    setSession(null);
    resetSessionState();
  };

  const handleDeleteAccount = async () => {
    if (!session) return;
    const uid = session.uid;
    const isGoogle = session.mode === 'google';
    const deletedIds = await deleteUserAccountData(uid);
    if (isGoogle) {
      await deleteAllUserMetadata(uid, deletedIds);
    }
    await handleSignOut();
  };

  /** One action restores the exact 10-capture demo seed for a fresh recording. */
  const handleResetDemo = async () => {
    if (session?.mode !== 'demo') return;
    const keepLanguage = language;
    await resetDemoData();
    await loadWorkspaceForSession(session);
    // Keep the current UI language and skip onboarding so recording can start.
    setLanguage(keepLanguage);
    setOnboardingDone(true);
    void setMeta('language', keepLanguage);
    void setUserMeta(session.uid, 'language', keepLanguage);
    void setUserMeta(session.uid, 'onboardingDone', true);
    setToast({ message: t(language, 'resetDemoDone') });
  };

  const handleCapture = async (request: ExtractionRequest) => {
    setBusy(true);
    try {
      const result = await extractCapture(request, { allowCloudExtract: cloud.consent });
      const extraction = result.extraction;
      const unextracted = Boolean(result.error);
      const trimmedText = request.text?.trim() || '';
      const fallbackNoteSummary =
        request.type === 'note' && trimmedText
          ? extraction?.summary ||
            trimmedText.replace(/^[.!?\s]+/, '').split(/[.!?]/)[0]?.trim().slice(0, 80) ||
            trimmedText.slice(0, 80)
          : t(language, 'unextractedCapture');
      const searchable = [
        extraction?.summary || '',
        ...(extraction?.entities || []),
        request.text || '',
      ].join(' ');
      const uid = session?.uid;
      const syncUid = session?.mode === 'google' ? uid : undefined;
      const resolvedSummary = unextracted
        ? fallbackNoteSummary
        : extraction?.summary || t(language, 'captureFallbackTitle');
      const resolvedEntities = extraction?.entities || [];
      const protectedReason = await detectProtection(
        {
          type: request.type,
          summary: resolvedSummary,
          entities: resolvedEntities,
          derivedText: trimmedText || undefined,
        },
        request.imageDataUrl,
      );
      // Generated once from the original; the full-resolution blob is untouched.
      const thumbnail = request.imageDataUrl ? await makeThumbnail(request.imageDataUrl) : undefined;
      const capture: CaptureRecord = {
        id: `cap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: request.type,
        capturedAt: request.capturedAt || new Date().toISOString(),
        summary: resolvedSummary,
        entities: resolvedEntities,
        expiryDate: validExpiry(extraction?.expiryDate),
        language,
        inferenceSource: result.source,
        retentionState: protectedReason ? 'protected' : 'active',
        ...(protectedReason ? { protectedReason } : {}),
        originalRef: request.imageDataUrl,
        ...(thumbnail ? { thumbnail } : {}),
        audioBlob: request.audioBlob,
        audioMimeType: request.audioMimeType,
        derivedText: trimmedText || undefined,
        embedding: await embed(searchable || 'capture'),
        ...(session?.mode === 'demo' ? { demo: true } : {}),
        ...(uid ? { ownerUid: uid } : {}),
      };
      await saveCapture(capture);
      const [allCaptures, allProposals] = await Promise.all([getCaptures(uid), getProposals(uid)]);
      setCaptures(allCaptures);
      const fresh = scanForProposals(allCaptures, settings.duplicateThreshold, allProposals).map((p) => ({
        ...p,
        ...(uid ? { ownerUid: uid } : {}),
      }));
      if (fresh.length) {
        for (const proposal of fresh) await saveProposal(proposal);
        setProposals([...allProposals, ...fresh]);
      }
      await syncTagSuggestions(allCaptures, dismissedTagGroups);
      void syncCaptureMetadata([capture], syncUid);
      log(
        t(language, 'capturedOnDevice'),
        result.source,
        result.latencyMs,
        extractErrorText(result.error),
        result.callMode,
      );
      if (cloud.consent && result.error) {
        setToast({
          message: t(language, 'cloudExtractFailed', {
            msg: extractErrorText(result.error) || 'Unknown error',
          }),
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAsk = async (question: string, captureId?: string, tagsOverride?: string[]) => {
    // Captures waiting on an expiry decision are not quotable until reviewed.
    const quotableCaptures = captures.filter(
      (c) => !hasPendingExpiryReview(c.id, proposals),
    );
    const scopeTags = tagsOverride !== undefined ? tagsOverride : activeTags;
    const scopedCaptures = filterByTags(quotableCaptures, scopeTags);
    const inScopeIds = new Set(scopedCaptures.map((c) => c.id));
    const targetCapture = captureId
      ? quotableCaptures.find((c) => c.id === captureId && c.retentionState !== 'trashed' && inScopeIds.has(c.id))
      : undefined;
    const answerOptions = {
      language,
      // Offline consent is meaningless: ai.ts refuses long synthesis before
      // any SDK call. Don't ask the user to "send" data that cannot be sent.
      onSensitiveCloudConfirm: online && getServices().ai
        ? (sources: CaptureRecord[]) =>
            new Promise<boolean>((resolve) => setSensitiveConfirm({ captures: sources, resolve }))
        : undefined,
      // Questions generated from a capture are pinned to it; they must never
      // escalate to the 12 s cloud synthesis path (the old 13.5 s "Not found").
      forceShort: Boolean(captureId),
    };
    // A question that only names a tag ("What do I have about Casanos?") is a
    // local lookup of that tag: no retrieval threshold, no model call.
    const knownTags = Array.from(
      new Set(quotableCaptures.filter((c) => c.retentionState !== 'trashed').flatMap((c) => c.tags || [])),
    );
    const browseTag = captureId ? null : tagBrowseTarget(question, knownTags);
    const result = isDuplicateQuestion(question)
      ? await buildAnswer(question, quotableCaptures, 0, answerOptions)
      : captureId
        ? await buildAnswer(question, targetCapture ? [targetCapture] : [], 0, answerOptions)
        : browseTag
          ? await buildAnswer(question, quotableCaptures, 0, { ...answerOptions, browseTag })
          : await buildAnswer(question, scopedCaptures, settings.retrievalThreshold, answerOptions);
    if (result.sources.length) {
      // Persist match provenance in the background; the answer must not wait on IndexedDB.
      void Promise.all(
        result.sources.map((source) =>
          saveCapture(source).catch((err) => console.warn('[store] save sourceMatch failed', err)),
        ),
      );
      setCaptures((prev) => prev.map((c) => result.sources.find((s) => s.id === c.id) || c));
    }
    log(
      t(language, 'answered'),
      result.inferenceSource,
      result.latencyMs,
      result.error ? `${question.slice(0, 40)} — ${result.error}` : question.slice(0, 60),
      result.callMode,
    );
    const clean = question.trim();
    const nextRecent = [clean, ...recentQuestions.filter((item) => item !== clean)].slice(0, 5);
    setRecentQuestions(nextRecent);
    if (session?.uid) {
      void setUserMeta(session.uid, 'recentQuestions', nextRecent).catch((err) =>
        console.warn('[store] setUserMeta(recentQuestions) failed', err),
      );
    }
    return result;
  };

  const syncUid = session?.mode === 'google' ? session.uid : undefined;

  const handleDecide = async (proposal: ForgetProposal, decision: Decision) => {
    const previousCapture = captures.find((c) => c.id === proposal.captureId);
    if (!previousCapture) return;
    const updatedCapture = applyDecision(previousCapture, decision, settings.trashRetentionDays);
    const updatedProposal: ForgetProposal = { ...proposal, decided: decision };
    await Promise.all([
      saveCapture(updatedCapture).catch((err) => console.warn('[store] saveCapture failed', err)),
      saveProposal(updatedProposal).catch((err) => console.warn('[store] saveProposal failed', err)),
    ]);
    const nextCaptures = captures.map((c) => (c.id === updatedCapture.id ? updatedCapture : c));
    setCaptures(nextCaptures);
    setProposals((prev) => prev.map((p) => (p.id === updatedProposal.id ? updatedProposal : p)));
    if (decision === 'approve') {
      void syncCaptureMetadata([updatedCapture], syncUid);
      await syncTagSuggestions(nextCaptures, dismissedTagGroups);
    }
    setToast({
      message:
        decision === 'approve'
          ? t(language, 'movedToTrash', { n: settings.trashRetentionDays })
          : t(language, 'keptPreference'),
      undo: async () => {
        await Promise.all([
          saveCapture(previousCapture).catch((err) => console.warn('[store] saveCapture undo failed', err)),
          saveProposal(proposal).catch((err) => console.warn('[store] saveProposal undo failed', err)),
        ]);
        const restoredCaptures = nextCaptures.map((c) => (c.id === previousCapture.id ? previousCapture : c));
        setCaptures(restoredCaptures);
        setProposals((prev) => prev.map((p) => (p.id === proposal.id ? proposal : p)));
        if (decision === 'approve') {
          void syncCaptureMetadata([previousCapture], syncUid);
          await syncTagSuggestions(restoredCaptures, dismissedTagGroups);
        }
        setToast(null);
      },
    });
  };

  const handleManualTrash = async (capture: CaptureRecord) => {
    const trashedCapture = moveToTrash(capture, settings.trashRetentionDays, 'manual');
    const pendingForCapture = proposals.filter((p) => p.captureId === capture.id && !p.decided);
    const closedProposals = pendingForCapture.map((p) => ({ ...p, decided: 'manual' as const }));

    await Promise.all([
      saveCapture(trashedCapture).catch((err) => console.warn('[store] manual trash saveCapture failed', err)),
      ...closedProposals.map((p) =>
        saveProposal(p).catch((err) => console.warn('[store] manual trash closeProposal failed', err)),
      ),
    ]);

    const nextCaptures = captures.map((c) => (c.id === trashedCapture.id ? trashedCapture : c));
    const nextProposals = proposals.map((p) => closedProposals.find((u) => u.id === p.id) || p);
    setCaptures(nextCaptures);
    setProposals(nextProposals);
    void syncCaptureMetadata([trashedCapture], syncUid);
    await syncTagSuggestions(nextCaptures, dismissedTagGroups);
    log(t(language, 'sourceManual'), capture.inferenceSource, 0, capture.summary.slice(0, 60));

    setToast({
      message: t(language, 'movedToTrash', { n: settings.trashRetentionDays }),
      undo: async () => {
        await Promise.all([
          saveCapture(capture).catch((err) => console.warn('[store] manual trash undo failed', err)),
          ...pendingForCapture.map((p) =>
            saveProposal(p).catch((err) => console.warn('[store] manual trash undo proposal failed', err)),
          ),
        ]);
        const restoredCaptures = nextCaptures.map((c) => (c.id === capture.id ? capture : c));
        setCaptures(restoredCaptures);
        setProposals((prev) => prev.map((p) => pendingForCapture.find((u) => u.id === p.id) || p));
        void syncCaptureMetadata([capture], syncUid);
        await syncTagSuggestions(restoredCaptures, dismissedTagGroups);
        setToast(null);
      },
    });
  };

  const handlePermanentDelete = async (capture: CaptureRecord) => {
    const relatedProposals = proposals.filter((p) => p.captureId === capture.id);
    await Promise.all([
      deleteCapture(capture.id).catch((err) => console.warn('[store] deleteCapture failed', err)),
      ...relatedProposals.map((p) =>
        deleteProposal(p.id).catch((err) => console.warn('[store] deleteProposal failed', err)),
      ),
      deleteCaptureMetadata(capture.id, syncUid),
    ]);
    const nextCaptures = captures.filter((c) => c.id !== capture.id);
    setCaptures(nextCaptures);
    setProposals((prev) => prev.filter((p) => p.captureId !== capture.id));
    await syncTagSuggestions(nextCaptures, dismissedTagGroups);
    log(t(language, 'deletePerm'), capture.inferenceSource, 0, capture.summary.slice(0, 60));
  };

  const handleRestore = async (capture: CaptureRecord) => {
    const restored: CaptureRecord = {
      ...capture,
      retentionState: capture.protectedReason ? 'protected' : 'active',
      trashedAt: undefined,
      purgeAt: undefined,
      trashSource: undefined,
    };
    const affected = proposals.filter(
      (p) => p.captureId === capture.id && (p.decided === 'approve' || p.decided === 'manual'),
    );
    const updatedProposals = affected.map((p) => ({ ...p, decided: 'keep' as const }));
    await Promise.all([
      saveCapture(restored).catch((err) => console.warn('[store] saveCapture restore failed', err)),
      ...updatedProposals.map((proposal) =>
        saveProposal(proposal).catch((err) => console.warn('[store] saveProposal restore failed', err)),
      ),
    ]);
    const nextCaptures = captures.map((c) => (c.id === restored.id ? restored : c));
    setCaptures(nextCaptures);
    if (updatedProposals.length) {
      setProposals((prev) => prev.map((p) => updatedProposals.find((u) => u.id === p.id) || p));
    }
    void syncCaptureMetadata([restored], syncUid);
    await syncTagSuggestions(nextCaptures, dismissedTagGroups);
    setToast({ message: t(language, 'restored') });
  };

  const handleUpdateTags = async (capture: CaptureRecord, nextTags: string[]) => {
    const updated: CaptureRecord = {
      ...capture,
      tags: nextTags.length ? nextTags : undefined,
      embedding: await embed(rebuildSearchText({ ...capture, tags: nextTags }) || 'capture'),
    };
    await saveCapture(updated).catch((err) => console.warn('[store] saveCapture tags failed', err));
    const nextCaptures = captures.map((c) => (c.id === updated.id ? updated : c));
    setCaptures(nextCaptures);
    await syncTagSuggestions(nextCaptures, dismissedTagGroups);
  };

  const handleAcceptTagGroup = async (
    group: TagGroupProposal,
    selectedIds: string[],
    labelOverride?: string,
  ) => {
    const label = (labelOverride || group.label).trim().replace(/^#+/, '');
    if (!label || !selectedIds.length) return;
    const normLabel = normalize(label);
    const selectedSet = new Set(selectedIds);
    const updatedMap = new Map<string, CaptureRecord>();

    const accepted = captures.filter((capture) => selectedSet.has(capture.id));
    const updatedRecords = await Promise.all(
      accepted.map(async (capture) => {
        const existing = capture.tags || [];
        const nextTags = existing.some((tag) => normalize(tag) === normLabel)
          ? existing
          : [...existing, label];
        const nextSuggested = (capture.suggestedTags || []).filter(
          (s) => normalize(s) !== normalize(group.label),
        );
        const updated: CaptureRecord = {
          ...capture,
          tags: nextTags,
          suggestedTags: nextSuggested.length ? nextSuggested : undefined,
          embedding: await embed(rebuildSearchText({ ...capture, tags: nextTags }) || 'capture'),
        };
        await saveCapture(updated).catch((err) => console.warn('[store] accept tag group failed', err));
        return updated;
      }),
    );
    for (const updated of updatedRecords) updatedMap.set(updated.id, updated);

    const nextCaptures = captures.map((c) => updatedMap.get(c.id) || c);
    setCaptures(nextCaptures);
    await syncTagSuggestions(nextCaptures, dismissedTagGroups);
  };

  const handleDismissTagGroup = async (group: TagGroupProposal) => {
    const nextDismissed = Array.from(new Set([...dismissedTagGroups, group.fingerprint]));
    setDismissedTagGroups(nextDismissed);
    if (session?.uid) {
      await setUserMeta(session.uid, 'dismissedTagGroups', nextDismissed).catch((err) =>
        console.warn('[store] save dismissedTagGroups failed', err),
      );
    }
    await syncTagSuggestions(captures, nextDismissed);
  };

  const handleRenameTagGroup = async (group: TagGroupProposal, label: string) => {
    const clean = label.trim().replace(/^#+/, '');
    if (!clean || clean === group.label) return;
    const nextRenamed = { ...renamedTagGroups, [group.fingerprint]: clean };
    setRenamedTagGroups(nextRenamed);
    setTagGroups((prev) => prev.map((g) => (g.id === group.id ? { ...g, label: clean } : g)));
    if (session?.uid) {
      await setUserMeta(session.uid, 'renamedTagGroups', nextRenamed).catch((err) =>
        console.warn('[store] save renamedTagGroups failed', err),
      );
    }
    await syncTagSuggestions(captures, dismissedTagGroups, nextRenamed);
  };

  const handleTagNavigate = (tag: string) => {
    setActiveTags([tag]);
    setTab('memories');
  };

  const refreshTagGroups = () => {
    void syncTagSuggestions(captures, dismissedTagGroups);
  };
  const reviewTagGroups = () => {
    setTab('memories');
    setSuggestionsOpen(true);
  };

  const openDetail = (capture: CaptureRecord, order?: string[]) => {
    patchCloud({ error: null });
    setSelectedId(capture.id);
    setDetailOrder(order && order.length ? order : [capture.id]);
  };

  const askAbout = (capture: CaptureRecord, question?: string) => {
    setSelectedId(null);
    const resolved = question?.trim() || t(language, 'askAboutCaptureWithSummary', { summary: capture.summary });
    setAskSeed(resolved);
    setAskCaptureId(capture.id);
    setAskNonce((n) => n + 1);
    setTab('ask');
  };

  /** Nav item "Memories" always lands on the full list, not the overview. */
  const openMemoriesList = () => {
    setActiveTags([]);
    setTypeFilter('all');
    setDateFilter('all');
    setGroupByTag(false);
    viewNonceRef.current += 1;
    setMemoriesViewOverride({ view: 'all', nonce: viewNonceRef.current });
    setTab('memories');
  };

  /** Brand/title always lands on Overview with the filters reset. */
  const openOverview = () => {
    setActiveTags([]);
    setTypeFilter('all');
    setDateFilter('all');
    setGroupByTag(false);
    viewNonceRef.current += 1;
    setMemoriesViewOverride({ view: 'overview', nonce: viewNonceRef.current });
    setTab('memories');
  };

  const handleTabChange = (nextTab: Tab) => {
    if (nextTab === 'memories') {
      openMemoriesList();
      return;
    }
    if (nextTab !== 'ask') {
      setAskSeed(undefined);
      setAskCaptureId(undefined);
    }
    if (nextTab === 'trash' && tab !== 'trash') setTrashReturnTab(tab);
    setTab(nextTab);
  };

  const captureNonceRef = useRef(0);
  const handleQuickCapture = (kind: QuickCapture) => {
    setTab('memories');
    captureNonceRef.current += 1;
    setCaptureRequest({ kind, nonce: captureNonceRef.current });
  };

  const openInTimeline = (captureId: string) => {
    setInspectedId(captureId);
    setTab('memories');
  };

  const togglePreview = () => {
    const next = !previewEnabled;
    setPreviewEnabled(next);
    if (session?.uid) {
      void setUserMeta(session.uid, 'previewEnabled', next).catch((err) =>
        console.warn('[store] setUserMeta(previewEnabled) failed', err),
      );
    }
  };

  const toggleTechnical = () => {
    const next = !technicalDetails;
    setTechnicalDetails(next);
    if (session?.uid) {
      void setUserMeta(session.uid, 'technicalDetails', next).catch((err) =>
        console.warn('[store] setUserMeta(technicalDetails) failed', err),
      );
    }
  };

  const clearRecentQuestions = () => {
    setRecentQuestions([]);
    if (session?.uid) {
      void setUserMeta(session.uid, 'recentQuestions', []).catch((err) =>
        console.warn('[store] clear recentQuestions failed', err),
      );
    }
  };

  const runReExtractCloud = async (capture: CaptureRecord) => {
    patchCloud({ reExtracting: true, error: null });
    try {
      const result = await extractCapture(
        {
          type: capture.type,
          imageDataUrl: capture.originalRef,
          text: capture.derivedText || capture.summary,
        },
        { allowCloudExtract: true },
      );
      log(
        t(language, 'capturedOnDevice'),
        result.source,
        result.latencyMs,
        extractErrorText(result.error),
        result.callMode,
      );
      if (result.error || !result.extraction) {
        const msg = extractErrorText(result.error) || t(language, 'cloudExtractNoData');
        setToast({ message: t(language, 'cloudExtractFailed', { msg }) });
        return;
      }

      const resolvedSummary = result.extraction.summary || capture.summary;
      const resolvedEntities = result.extraction.entities;
      const protectedReason =
        capture.protectedReason ||
        (await detectProtection(
          {
            type: capture.type,
            summary: resolvedSummary,
            entities: resolvedEntities,
            derivedText: capture.derivedText,
          },
          capture.originalRef,
        ));
      const updated: CaptureRecord = {
        ...capture,
        summary: resolvedSummary,
        entities: resolvedEntities,
        expiryDate: validExpiry(result.extraction.expiryDate),
        inferenceSource: result.source,
        retentionState:
          capture.retentionState === 'trashed'
            ? 'trashed'
            : protectedReason
              ? 'protected'
              : capture.retentionState,
        ...(protectedReason ? { protectedReason } : {}),
        embedding: await embed(
          rebuildSearchText({
            summary: resolvedSummary,
            entities: resolvedEntities,
            tags: capture.tags,
            derivedText: capture.derivedText,
          }) || 'capture',
        ),
      };
      await saveCapture(updated);
      const nextCaptures = captures.map((c) => (c.id === updated.id ? updated : c));
      setCaptures(nextCaptures);
      await syncTagSuggestions(nextCaptures, dismissedTagGroups);
      void syncCaptureMetadata([updated], syncUid);
    } finally {
      patchCloud({ reExtracting: false });
    }
  };

  const handleToggleCloudExtract = () => {
    if (cloud.consent) {
      patchCloud({ consent: false });
      if (session?.uid) {
        void setUserMeta(session.uid, 'cloudExtractConsent', false).catch((err) =>
          console.warn('[store] setUserMeta(cloudExtractConsent) failed', err),
        );
      }
      return;
    }
    patchCloud({ pendingCapture: null, dialogOpen: true });
  };

  const handleRequestReExtractCloud = (capture: CaptureRecord) => {
    if (!cloud.consent) {
      patchCloud({ pendingCapture: capture, dialogOpen: true });
      return;
    }
    return runReExtractCloud(capture);
  };

  const handleAcceptCloudExtract = () => {
    patchCloud({ consent: true, dialogOpen: false });
    if (session?.uid) {
      void setUserMeta(session.uid, 'cloudExtractConsent', true).catch((err) =>
        console.warn('[store] setUserMeta(cloudExtractConsent) failed', err),
      );
    }
    const target = cloud.pendingCapture;
    patchCloud({ pendingCapture: null });
    if (target) void runReExtractCloud(target);
  };

  // IndexedDB is keyed by id, but a scan can briefly be appended twice across
  // concurrent loads/captures. Count decisions by id so one Keep is one Keep.
  // These derivations are stable between data changes; HUD/toast ticks must not
  // rebuild maps and hand fresh array identities to every child.
  const uniqueProposals = useMemo(
    () => Array.from(new Map(proposals.map((p) => [p.id, p])).values()),
    [proposals],
  );
  const pendingCount = uniqueProposals.filter((p) => !p.decided).length;
  const activeCaptures = useMemo(
    () => captures.filter((capture) => capture.retentionState !== 'trashed'),
    [captures],
  );
  const trashCount = captures.length - activeCaptures.length;
  const expiryReviewIds = useMemo(
    () =>
      new Set(
        uniqueProposals.filter((p) => p.reason === 'expired' && !p.decided).map((p) => p.captureId),
      ),
    [uniqueProposals],
  );
  const duplicateCount = useMemo(() => copyCounts(uniqueProposals), [uniqueProposals]);
  const selected = activeCaptures.find((capture) => capture.id === selectedId) || null;
  const inspected = activeCaptures.find((capture) => capture.id === inspectedId) || null;
  const askTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const capture of activeCaptures) {
      for (const tag of capture.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    return Array.from(counts, ([tag, count]) => ({ tag, count }));
  }, [activeCaptures]);
  const untaggedCount = activeCaptures.filter((capture) => !(capture.tags || []).length).length;
  const quotableCaptures = useMemo(
    () => captures.filter((c) => !expiryReviewIds.has(c.id)),
    [captures, expiryReviewIds],
  );

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg">
        <div className="flex flex-col items-center gap-3 text-ink2">
          <Fingerprint size={34} className="text-accent" />
          <span className="text-md font-semibold">{t(language, 'appName')}</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <SignInGate
        language={language}
        onLanguageChange={changeLanguage}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-bg md:max-w-none md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        {t(language, 'skipToContent')}
      </a>
      <SideNav
        active={tab}
        onChange={handleTabChange}
        onBrandClick={openOverview}
        language={language}
        reviewCount={pendingCount}
        memoriesCount={activeCaptures.length}
        trashCount={trashCount}
        session={session}
        onSignOut={handleSignOut}
        onDeleteAccount={handleDeleteAccount}
        onResetDemo={handleResetDemo}
        technical={technicalDetails}
        onToggleTechnical={toggleTechnical}
        cloudExtract={cloud.consent}
        onToggleCloudExtract={getServices().ai ? handleToggleCloudExtract : undefined}
        tags={askTags}
        activeTags={activeTags}
        onToggleTag={(tag) => setActiveTags(toggleTagSelection(activeTags, tag))}
        untaggedCount={untaggedCount}
        showUntagged={untaggedCount > 0}
        suggestionCount={tagGroups.length}
        onReviewSuggestions={reviewTagGroups}
        onRefreshSuggestions={refreshTagGroups}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        groupByTag={groupByTag}
        onGroupByTagChange={setGroupByTag}
        typeCounts={countByType(activeCaptures)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
      <DesktopTopBar
        language={language}
        onLanguageChange={changeLanguage}
        onQuickCapture={handleQuickCapture}
      />
      <header className="relative flex items-center justify-between px-5 pt-4 md:hidden">
        <button
          type="button"
          onClick={openOverview}
          aria-label={t(language, 'appName')}
          className="flex min-h-11 items-center gap-2 rounded-xl md:hidden"
        >
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-white">
            <Fingerprint size={18} />
          </span>
          <span className="text-md font-black tracking-tight">{t(language, 'appName')}</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => changeLanguage(language === 'en' ? 'vi' : 'en')}
            aria-label={t(language, 'ariaToggleLanguage')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line2 bg-canvas px-3 py-1.5 text-xs font-bold uppercase text-ink2"
          >
            <Languages size={14} /> {language}
          </button>
          <AccountMenu
            session={session}
            language={language}
            onSignOut={handleSignOut}
            onDeleteAccount={handleDeleteAccount}
            onResetDemo={handleResetDemo}
            technical={technicalDetails}
            onToggleTechnical={toggleTechnical}
            cloudExtract={cloud.consent}
            onToggleCloudExtract={getServices().ai ? handleToggleCloudExtract : undefined}
          />
        </div>
      </header>

      <main id="main-content" className="flex-1 px-5 pb-6 pt-5 md:px-8 lg:px-10">
        {firebaseError && (
          <div
            role="alert"
            className="mb-4 flex items-start justify-between gap-2 rounded-2xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">{t(language, 'firebaseErrorTitle')}</p>
                <p className="mt-0.5 text-xs">{firebaseError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFirebaseError(null)}
              aria-label={t(language, 'dismiss')}
              className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-danger hover:bg-danger/10"
            >
              <X size={15} />
            </button>
          </div>
        )}
        {tab === 'memories' && (
          <Memories
            captures={captures}
            language={language}
            expiryReviewIds={expiryReviewIds}
            duplicateCount={duplicateCount}
            onCapture={handleCapture}
            onOpenDetail={openDetail}
            onAskAbout={askAbout}
            onUpdateTags={handleUpdateTags}
            inspectedId={inspected?.id ?? null}
            onInspect={setInspectedId}
            previewEnabled={previewEnabled}
            onTogglePreview={togglePreview}
            busy={busy}
            tagGroups={tagGroups}
            onAcceptTagGroup={handleAcceptTagGroup}
            onDismissTagGroup={handleDismissTagGroup}
            onRenameTagGroup={handleRenameTagGroup}
            onRefreshTagGroups={refreshTagGroups}
            suggestionsOpen={suggestionsOpen}
            onSuggestionsOpenChange={setSuggestionsOpen}
            onManualTrash={handleManualTrash}
            trashDays={settings.trashRetentionDays}
            activeTags={activeTags}
            onActiveTagsChange={setActiveTags}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            dateFilter={dateFilter}
            onDateFilterChange={setDateFilter}
            groupByTag={groupByTag}
            onGroupByTagChange={setGroupByTag}
            captureRequest={captureRequest}
            onCaptureRequestConsumed={() => setCaptureRequest(undefined)}
            viewOverride={memoriesViewOverride}
            displayName={session.mode === 'google' ? session.displayName || session.email?.split('@')[0] : null}
            storageUsage={storageUsage}
            technical={technicalDetails}
            aiAvailable={Boolean(getServices().ai)}
            cloudExtractConsent={cloud.consent}
            onRequestCloudExtract={handleToggleCloudExtract}
          />
        )}
        {tab === 'ask' && (
          <Ask
            key={askNonce}
            language={language}
            nanoStatus={nanoStatus}
            onAsk={handleAsk}
            onOpenDetail={(capture) => openDetail(capture)}
            onQuickCapture={handleQuickCapture}
            captures={quotableCaptures}
            tags={askTags}
            activeTags={activeTags}
            onActiveTagsChange={setActiveTags}
            onTagNavigate={handleTagNavigate}
            onOpenInTimeline={openInTimeline}
            recentQuestions={recentQuestions}
            onClearRecent={clearRecentQuestions}
            technical={technicalDetails}
            seedQuestion={askSeed}
            seedCaptureId={askCaptureId}
            onSeedConsumed={() => {
              setAskSeed(undefined);
              setAskCaptureId(undefined);
            }}
          />
        )}
        {tab === 'forget' && (
          <Forget
            proposals={uniqueProposals}
            captures={captures}
            language={language}
            onDecide={handleDecide}
            onOpenDetail={(capture) => openDetail(capture)}
            onOpenTrash={() => {
              setTrashReturnTab('forget');
              setTab('trash');
            }}
            onRestore={handleRestore}
            trashDays={settings.trashRetentionDays}
            maskedCaptureIds={expiryReviewIds}
            duplicateCount={duplicateCount}
          />
        )}
        {tab === 'trash' && (
          <Trash
            captures={captures}
            language={language}
            trashDays={settings.trashRetentionDays}
            onBack={() => setTab(trashReturnTab)}
            onRestore={handleRestore}
            onPermanentDelete={handlePermanentDelete}
          />
        )}
        {technicalDetails && (
          <div className="mt-6">
            <Hud
              events={hudEvents}
              language={language}
              demoMode={!getServices().ai}
              captures={captures}
              keptCount={uniqueProposals.filter((p) => p.decided === 'keep').length}
              threshold={settings.retrievalThreshold}
            />
          </div>
        )}
      </main>

      <BottomNav active={tab} onChange={handleTabChange} language={language} reviewCount={pendingCount} trashCount={trashCount} />
      </div>

      {selected && (
        <DetailSheet
          capture={selected}
          expiryReview={expiryReviewIds.has(selected.id)}
          order={detailOrder}
          onNavigate={(id) => {
            patchCloud({ error: null });
            setSelectedId(id);
          }}
          language={language}
          onClose={() => {
            patchCloud({ error: null });
            setSelectedId(null);
          }}
          onAskAbout={askAbout}
          onToast={(message) => setToast({ message })}
          technical={technicalDetails}
          onUpdateTags={handleUpdateTags}
          onManualTrash={handleManualTrash}
          onReExtractCloud={handleRequestReExtractCloud}
          canCloudExtract={Boolean(getServices().ai)}
          reExtracting={cloud.reExtracting}
          extractError={cloud.error}
          modalPaused={cloud.dialogOpen}
          trashDays={settings.trashRetentionDays}
        />
      )}
      <CloudExtractDialog
        open={cloud.dialogOpen}
        language={language}
        onAccept={handleAcceptCloudExtract}
        onDecline={() => patchCloud({ dialogOpen: false, pendingCapture: null })}
      />
      <SensitiveCloudDialog
        open={Boolean(sensitiveConfirm)}
        language={language}
        onConfirm={() => {
          sensitiveConfirm?.resolve(true);
          setSensitiveConfirm(null);
        }}
        onCancel={() => {
          sensitiveConfirm?.resolve(false);
          setSensitiveConfirm(null);
        }}
      />
      {toast && (
        <Toast message={toast.message} language={language} onUndo={toast.undo} onDismiss={() => setToast(null)} />
      )}
      {!onboardingDone && (
        <Onboarding
          language={language}
          nanoStatus={nanoStatus}
          onLanguageChange={changeLanguage}
          onComplete={completeOnboarding}
          onPrepareDevice={async () => {
            await initializeDeviceModel();
            setNanoStatus(await probeNanoAvailability());
          }}
        />
      )}
    </div>
  );
}

function extractErrorText(error?: string): string | undefined {
  if (!error) return undefined;
  return error.length > 80 ? `${error.slice(0, 77)}…` : error;
}
