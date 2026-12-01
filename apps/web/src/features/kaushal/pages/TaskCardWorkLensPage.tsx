import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Cpu,
  FileVideo,
  KeyRound,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  askWorkLens,
  createEvidenceUploadUrl,
  flushKaushalSyncQueue,
  getKaushalTaskById,
  queueOfflineEvidenceUpload,
  queueOfflineReconcileAttempt,
  queueOfflineSubmitAttempt,
  reconcileAttempt,
  submitAttemptForReview,
  subscribeKaushalSyncState,
  uploadMediaToSignedUrl,
} from '../services/kaushalApi';
import {
  computeBlobSha256Hex,
  generateClientUuid,
  generateLocalChallengeCode,
  getLatestLocalAttemptForTask,
  getSyncQueueSummary,
  saveEvidenceBlob,
  saveLocalAttemptState,
} from '../services/kaushalOfflineStorage';
import {
  AIObservationDTO,
  KaushalSyncStatus,
  KaushalTaskManifest,
  LocalAttemptRecord,
  LocalEvidenceCapture,
  SupportedLanguage,
  TaskStepDefinition,
  WorkLensGuideResult,
} from '../types';
import { KaushalSyncBadge, resolveKaushalIdentity } from '../components/kaushalUi';

function readBlobAsDataUrl(blob: Blob): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(blob);
  });
}

export const TaskCardWorkLensPage: React.FC = () => {
  const { taskId = 'kaushal-elec-two-way-switch' } = useParams<{ taskId: string }>();
  const identity = useMemo(() => resolveKaushalIdentity('ADULT_WORKER'), []);

  const [manifest, setManifest] = useState<KaushalTaskManifest | null>(null);
  const [attempt, setAttempt] = useState<LocalAttemptRecord | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>(identity.preferredLanguage);
  const [activeStepId, setActiveStepId] = useState<string>('');

  const [syncStatus, setSyncStatus] = useState<KaushalSyncStatus>('SAVED_LOCALLY');
  const [queuedCount, setQueuedCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isCapturingStepId, setIsCapturingStepId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedObservation, setSubmittedObservation] = useState<AIObservationDTO | null>(null);

  // Work Lens assistant state
  const [lensQuestion, setLensQuestion] = useState<string>(
    'How do I verify the board is 0 V de-energised and where should the challenge code card be placed?'
  );
  const [lensImageBase64, setLensImageBase64] = useState<string | undefined>(undefined);
  const [lensImageMimeType, setLensImageMimeType] = useState<string | undefined>(undefined);
  const [lensResult, setLensResult] = useState<WorkLensGuideResult | null>(null);
  const [isAskingLens, setIsAskingLens] = useState<boolean>(false);

  const refreshSyncState = async () => {
    const summary = await getSyncQueueSummary();
    setSyncStatus(summary.status);
    setQueuedCount(summary.queuedCount);
  };

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const loadedManifest = await getKaushalTaskById(taskId);
        if (!active) return;
        setManifest(loadedManifest);
        if (loadedManifest.steps[0]) {
          setActiveStepId(loadedManifest.steps[0].stepId);
        }

        let local = await getLatestLocalAttemptForTask(loadedManifest.id, identity.accountId);
        if (!local) {
          const clientAttemptId = generateClientUuid();
          const localCode = generateLocalChallengeCode();
          const now = new Date().toISOString();
          local = {
            clientAttemptId,
            taskId: loadedManifest.id,
            taskCode: loadedManifest.taskCode,
            accountId: identity.accountId,
            challengeCode: localCode,
            checkedSafetyItems: [],
            workerNotes: '',
            captures: [],
            status: 'IN_PROGRESS',
            syncStatus: 'SAVED_LOCALLY',
            offlineCreatedAt: now,
            updatedAt: now,
          };
          await saveLocalAttemptState(local);
        }

        // Reconcile with backend if online and not yet reconciled
        if (!local.serverAttemptId) {
          try {
            const remote = await reconcileAttempt({
              clientAttemptId: local.clientAttemptId,
              taskId: loadedManifest.id,
              accountId: identity.accountId,
              challengeCode: local.challengeCode,
              deviceId: 'kaushal-web-pwa',
              offlineCreatedAt: local.offlineCreatedAt,
            });
            local = {
              ...local,
              serverAttemptId: remote.id,
              workerProfileId: remote.workerProfileId,
              challengeCode: remote.challengeCode,
              status: remote.status,
              syncStatus: 'SYNCED',
              updatedAt: new Date().toISOString(),
            };
            await saveLocalAttemptState(local);
          } catch {
            await queueOfflineReconcileAttempt({
              clientAttemptId: local.clientAttemptId,
              taskId: loadedManifest.id,
              accountId: identity.accountId,
              challengeCode: local.challengeCode,
              deviceId: 'kaushal-web-pwa',
              offlineCreatedAt: local.offlineCreatedAt,
            });
          }
        }

        if (!active) return;
        setAttempt(local);
        await refreshSyncState();
      } catch (err) {
        if (!active) return;
        setErrorMessage(err instanceof Error ? err.message : 'Unable to load Task Card manifest');
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void bootstrap();

    const unsubscribe = subscribeKaushalSyncState((detail) => {
      setSyncStatus(detail.status);
      setQueuedCount(detail.queuedCount);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [taskId, identity.accountId]);

  const allSafetyChecked = useMemo(() => {
    if (!manifest || !attempt) return false;
    return manifest.safetyRequirements.every((req) => attempt.checkedSafetyItems.includes(req));
  }, [manifest, attempt]);

  const toggleSafetyItem = async (requirement: string) => {
    if (!attempt) return;
    const exists = attempt.checkedSafetyItems.includes(requirement);
    const nextChecked = exists
      ? attempt.checkedSafetyItems.filter((item) => item !== requirement)
      : [...attempt.checkedSafetyItems, requirement];

    const updated: LocalAttemptRecord = {
      ...attempt,
      checkedSafetyItems: nextChecked,
      updatedAt: new Date().toISOString(),
    };
    setAttempt(updated);
    await saveLocalAttemptState(updated);
  };

  const handleCaptureEvidence = async (step: TaskStepDefinition, file: File) => {
    if (!attempt || !manifest) return;
    setIsCapturingStepId(step.stepId);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const clientAssetId = generateClientUuid();
      const sha256Hash = await computeBlobSha256Hex(file);
      const capturedAt = new Date().toISOString();
      const previewDataUrl =
        file.size <= 2_500_000 && step.requiredEvidenceType === 'PHOTO'
          ? await readBlobAsDataUrl(file)
          : undefined;

      await saveEvidenceBlob(clientAssetId, file);

      let capture: LocalEvidenceCapture = {
        clientAssetId,
        stepId: step.stepId,
        mediaType: step.requiredEvidenceType,
        mimeType: file.type || (step.requiredEvidenceType === 'VIDEO' ? 'video/mp4' : 'image/jpeg'),
        fileName: file.name,
        sizeBytes: file.size || 1024,
        durationSec: step.requiredEvidenceType === 'VIDEO' ? step.maxDurationSec ?? 30 : undefined,
        sha256Hash,
        challengeCode: attempt.challengeCode,
        capturedAt,
        syncStatus: 'SAVED_LOCALLY',
        previewDataUrl,
      };

      const nextAttempt: LocalAttemptRecord = {
        ...attempt,
        captures: [...attempt.captures, capture],
        syncStatus: 'SAVED_LOCALLY',
        updatedAt: capturedAt,
      };
      setAttempt(nextAttempt);
      await saveLocalAttemptState(nextAttempt);

      // Try immediate upload if online & serverAttemptId exists, else queue offline
      let serverAttemptId = nextAttempt.serverAttemptId;
      try {
        if (!serverAttemptId) {
          const remote = await reconcileAttempt({
            clientAttemptId: nextAttempt.clientAttemptId,
            taskId: manifest.id,
            accountId: identity.accountId,
            challengeCode: nextAttempt.challengeCode,
            deviceId: 'kaushal-web-pwa',
            offlineCreatedAt: nextAttempt.offlineCreatedAt,
          });
          serverAttemptId = remote.id;
        }

        const uploadInfo = await createEvidenceUploadUrl(serverAttemptId, {
          clientAssetId,
          stepId: step.stepId,
          mediaType: capture.mediaType,
          mimeType: capture.mimeType,
          sha256Hash: capture.sha256Hash,
          sizeBytes: capture.sizeBytes,
          durationSec: capture.durationSec,
          challengeCode: attempt.challengeCode,
          capturedAt,
        });
        await uploadMediaToSignedUrl(uploadInfo, file);

        capture = {
          ...capture,
          serverAssetId: uploadInfo.asset.id,
          storageKey: uploadInfo.storageKey,
          syncStatus: 'SYNCED',
        };

        const syncedAttempt: LocalAttemptRecord = {
          ...nextAttempt,
          serverAttemptId,
          captures: nextAttempt.captures.map((c) => (c.clientAssetId === clientAssetId ? capture : c)),
          syncStatus: 'SYNCED',
          updatedAt: new Date().toISOString(),
        };
        setAttempt(syncedAttempt);
        await saveLocalAttemptState(syncedAttempt);
        setStatusMessage(`Evidence saved & synced for "${step.title}".`);
      } catch {
        capture = { ...capture, syncStatus: 'QUEUED' };
        const queuedAttempt: LocalAttemptRecord = {
          ...nextAttempt,
          captures: nextAttempt.captures.map((c) => (c.clientAssetId === clientAssetId ? capture : c)),
          syncStatus: 'QUEUED',
          updatedAt: new Date().toISOString(),
        };
        setAttempt(queuedAttempt);
        await saveLocalAttemptState(queuedAttempt);
        await queueOfflineEvidenceUpload({
          clientAttemptId: nextAttempt.clientAttemptId,
          clientAssetId,
          stepId: step.stepId,
          mediaType: capture.mediaType,
          mimeType: capture.mimeType,
          sha256Hash: capture.sha256Hash,
          sizeBytes: capture.sizeBytes,
          durationSec: capture.durationSec,
          challengeCode: attempt.challengeCode,
          capturedAt,
        });
        setStatusMessage(`Saved locally & queued offline for "${step.title}".`);
      }

      await refreshSyncState();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to process captured evidence');
    } finally {
      setIsCapturingStepId(null);
    }
  };

  const handleSimulatedSampleCapture = async (step: TaskStepDefinition) => {
    const isVideo = step.requiredEvidenceType === 'VIDEO';
    const mimeType = isVideo ? 'video/mp4' : 'image/jpeg';
    const content = `GaonLab Kaushal Demo Proof | step=${step.stepId} | code=${attempt?.challengeCode ?? 'DEMO'} | ts=${new Date().toISOString()}`;
    const sampleFile = new File([content], `${step.stepId}.${isVideo ? 'mp4' : 'jpg'}`, {
      type: mimeType,
    });
    await handleCaptureEvidence(step, sampleFile);
  };

  const handleAskWorkLens = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manifest || !lensQuestion.trim()) return;
    setIsAskingLens(true);
    setErrorMessage(null);
    try {
      const response = await askWorkLens({
        taskId: manifest.id,
        stepId: activeStepId || manifest.steps[0]?.stepId,
        question: lensQuestion.trim(),
        language,
        imageBase64: lensImageBase64,
        imageMimeType: lensImageMimeType,
      });
      setLensResult(response);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Work Lens requires an active connection; review step safety notes offline.'
      );
    } finally {
      setIsAskingLens(false);
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const summary = await flushKaushalSyncQueue();
      setSyncStatus(summary.status);
      setQueuedCount(summary.queuedCount);
      if (attempt) {
        const refreshed = await getLatestLocalAttemptForTask(attempt.taskId, identity.accountId);
        if (refreshed) setAttempt(refreshed);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSubmitAttempt = async () => {
    if (!attempt || !manifest) return;
    if (!allSafetyChecked) {
      setErrorMessage('Please confirm all de-energised safety checklist items before submitting.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      let serverAttemptId = attempt.serverAttemptId;
      if (!serverAttemptId) {
        const remote = await reconcileAttempt({
          clientAttemptId: attempt.clientAttemptId,
          taskId: manifest.id,
          accountId: identity.accountId,
          challengeCode: attempt.challengeCode,
          deviceId: 'kaushal-web-pwa',
          offlineCreatedAt: attempt.offlineCreatedAt,
        });
        serverAttemptId = remote.id;
      }

      const uploadedAssetIds = attempt.captures
        .map((c) => c.serverAssetId)
        .filter((id): id is string => Boolean(id));

      const submitRes = await submitAttemptForReview(serverAttemptId, {
        uploadedAssetIds: uploadedAssetIds.length > 0 ? uploadedAssetIds : undefined,
        workerNotes: attempt.workerNotes.trim() || undefined,
      });

      const synced: LocalAttemptRecord = {
        ...attempt,
        serverAttemptId,
        status: submitRes.attempt.status,
        syncStatus: 'SYNCED',
        updatedAt: new Date().toISOString(),
      };
      setAttempt(synced);
      await saveLocalAttemptState(synced);
      setSubmittedObservation(submitRes.aiObservation);
      setStatusMessage('Attempt submitted for human Trade Assessor review!');
    } catch {
      const queued: LocalAttemptRecord = {
        ...attempt,
        status: 'SUBMITTED_OFFLINE',
        syncStatus: 'QUEUED',
        updatedAt: new Date().toISOString(),
      };
      setAttempt(queued);
      await saveLocalAttemptState(queued);
      await queueOfflineSubmitAttempt({
        clientAttemptId: attempt.clientAttemptId,
        workerNotes: attempt.workerNotes.trim() || undefined,
      });
      setStatusMessage(
        'Offline right now: your submission is saved locally and queued to sync automatically when online.'
      );
    } finally {
      setIsSubmitting(false);
      await refreshSyncState();
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 bg-[#FBFAF9] p-8 text-center text-sm font-semibold text-[#636160]">
        Loading Task Card &amp; Work Lens...
      </div>
    );
  }

  if (!manifest || !attempt) {
    return (
      <div className="flex-1 bg-[#FBFAF9] p-8 max-w-xl mx-auto space-y-4">
        <div className="skillup-card p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-[#E5484D] mx-auto" />
          <div className="text-sm font-bold text-[#352F2A]">{errorMessage || 'Task Card not found'}</div>
          <Link to="/kaushal/passport" className="inline-block text-xs font-bold text-[#FA9C4D] hover:underline">
            ← Back to Skill Passport
          </Link>
        </div>
      </div>
    );
  }

  const localizedTitle = manifest.titleInLanguage?.[language] || manifest.title;
  const activeStep = manifest.steps.find((s) => s.stepId === activeStepId) ?? manifest.steps[0];

  return (
    <div className="flex-1 bg-[#FBFAF9] py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/kaushal/passport"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#636160] hover:text-[#352F2A]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Skill Passport</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <KaushalSyncBadge
              status={syncStatus}
              queuedCount={queuedCount}
              isSyncing={isSyncing}
              onSyncNow={handleManualSync}
            />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              aria-label="Task language"
              className="px-3 py-1.5 text-xs font-bold bg-white border border-[#EFECE6] rounded-full text-[#352F2A]"
            >
              {manifest.supportedLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang === 'kn' ? 'ಕನ್ನಡ (kn)' : lang === 'hi' ? 'हिन्दी (hi)' : 'English (en)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Task Header & Challenge Code Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 skillup-card p-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] border border-[#FFD9B8]">
                {manifest.tradeName || manifest.trade} • {manifest.assessmentMode}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF5EF] text-[#636160] border border-[#EFECE6] font-mono">
                {manifest.taskCode} v{manifest.version}
              </span>
              <span className="text-[#636160]">~{manifest.estimatedDurationMin} min</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-[#352F2A]">{localizedTitle}</h1>
            <p className="text-xs text-[#636160] leading-relaxed">{manifest.summary}</p>
          </div>

          {/* One-Time Challenge Code Card */}
          <div className="skillup-card p-6 bg-[#FFF9F4] border-[#FFD9B8] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#D47220]">
                <KeyRound className="w-4 h-4" />
                One-Time Challenge Code
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#FFD9B8] text-[#D47220]">
                Anti-Proxy
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-white border-2 border-dashed border-[#FA9C4D] text-center">
              <div className="text-3xl font-black font-mono tracking-[0.25em] text-[#352F2A]">
                {attempt.challengeCode}
              </div>
            </div>
            <p className="text-[11px] text-[#636160] leading-snug">{manifest.requiredChallengePrompt}</p>
          </div>
        </div>

        {/* Alerts */}
        {statusMessage && (
          <div className="p-3.5 rounded-2xl bg-[#CEECDA] border border-[#A1DCB9] text-xs font-bold text-[#389461] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-[#FFE2E2] border border-[#FFD0D0] text-xs font-bold text-[#E5484D] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* DE-ENERGISED SAFETY CHECKLIST */}
        <section className="skillup-card p-6 border-amber-200 bg-amber-50/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#D47220]" />
              <h2 className="text-base font-extrabold text-[#352F2A]">
                De-Energised Safety Checklist (Required)
              </h2>
            </div>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                allSafetyChecked
                  ? 'bg-[#CEECDA] text-[#389461]'
                  : 'bg-[#FFEEDD] text-[#D47220]'
              }`}
            >
              {attempt.checkedSafetyItems.length}/{manifest.safetyRequirements.length} Confirmed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {manifest.safetyRequirements.map((req) => {
              const checked = attempt.checkedSafetyItems.includes(req);
              return (
                <label
                  key={req}
                  className={`flex items-start gap-2.5 p-3 rounded-2xl border text-xs cursor-pointer transition ${
                    checked
                      ? 'bg-[#F2FAF5] border-[#CEECDA] text-[#352F2A]'
                      : 'bg-white border-[#EFECE6] text-[#352F2A]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => void toggleSafetyItem(req)}
                    className="mt-0.5 rounded border-[#D9D6D0] text-[#48AF76] focus:ring-[#48AF76]"
                  />
                  <span className="leading-snug">{req}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* MAIN SPLIT: STEPS & EVIDENCE CAPTURE (LEFT) + WORK LENS ASSISTANT (RIGHT) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Steps & Evidence Capture */}
          <div className="lg:col-span-2 space-y-4">
            {manifest.steps.map((step) => {
              const stepTitle = step.titleInLanguage?.[language] || step.title;
              const stepInstruction = step.instructionInLanguage?.[language] || step.instruction;
              const stepCaptures = attempt.captures.filter((c) => c.stepId === step.stepId);
              const isSelected = activeStep?.stepId === step.stepId;

              return (
                <div
                  key={step.stepId}
                  onClick={() => setActiveStepId(step.stepId)}
                  className={`skillup-card p-5 space-y-3 transition-all cursor-pointer ${
                    isSelected ? 'border-[#FA9C4D] ring-2 ring-[#FFEEDD]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-[#FFEEDD] text-[#D47220] text-xs font-extrabold flex items-center justify-center">
                        {step.stepOrder}
                      </span>
                      <h3 className="text-sm font-extrabold text-[#352F2A]">{stepTitle}</h3>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF5EF] border border-[#EFECE6] text-[#352F2A]">
                        {step.requiredEvidenceType}
                      </span>
                      {step.requiresChallengeCode && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                          Challenge Card Required
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[#636160] leading-relaxed">{stepInstruction}</p>

                  {step.safetyNotes && step.safetyNotes.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
                      {step.safetyNotes.map((note, idx) => (
                        <div key={idx}>• {note}</div>
                      ))}
                    </div>
                  )}

                  {/* Capture Controls */}
                  <div
                    className="flex flex-wrap items-center gap-2.5 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white text-xs font-bold cursor-pointer transition">
                      {step.requiredEvidenceType === 'VIDEO' ? (
                        <FileVideo className="w-3.5 h-3.5" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isCapturingStepId === step.stepId
                          ? 'Saving...'
                          : `Capture / Upload ${step.requiredEvidenceType === 'VIDEO' ? 'Video' : 'Photo'}`}
                      </span>
                      <input
                        type="file"
                        accept={step.requiredEvidenceType === 'VIDEO' ? 'video/*' : 'image/*'}
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleCaptureEvidence(step, file);
                          e.target.value = '';
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      disabled={isCapturingStepId === step.stepId}
                      onClick={() => void handleSimulatedSampleCapture(step)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF5EF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-[#352F2A] text-xs font-bold transition"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#FA9C4D]" />
                      <span>Attach Sample Proof (Demo)</span>
                    </button>
                  </div>

                  {/* Captured Evidence List */}
                  {stepCaptures.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#EFECE6]">
                      {stepCaptures.map((cap) => (
                        <div
                          key={cap.clientAssetId}
                          className="p-2.5 rounded-xl bg-[#FBFAF9] border border-[#EFECE6] flex items-center justify-between gap-3 text-[11px]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {cap.previewDataUrl && (
                              <img
                                src={cap.previewDataUrl}
                                alt={cap.fileName}
                                className="w-10 h-10 rounded-lg object-cover border border-[#EFECE6]"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[#352F2A] truncate">{cap.fileName}</div>
                              <div className="text-[10px] font-mono text-[#636160] truncate">
                                SHA-256: {cap.sha256Hash.slice(0, 16)}... • Code: {cap.challengeCode}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              cap.syncStatus === 'SYNCED'
                                ? 'bg-[#CEECDA] text-[#389461]'
                                : cap.syncStatus === 'QUEUED'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-[#FAF5EF] text-[#352F2A]'
                            }`}
                          >
                            {cap.syncStatus === 'SYNCED'
                              ? 'Synced'
                              : cap.syncStatus === 'QUEUED'
                                ? 'Queued'
                                : 'Saved locally'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Final Submission Panel */}
            <div className="skillup-card p-6 space-y-4">
              <h2 className="text-base font-extrabold text-[#352F2A]">
                Worker Notes &amp; Submit for Assessor Review
              </h2>
              <textarea
                rows={3}
                value={attempt.workerNotes}
                onChange={(e) => {
                  const updated = { ...attempt, workerNotes: e.target.value };
                  setAttempt(updated);
                  void saveLocalAttemptState(updated);
                }}
                placeholder="Note your zero-volt test reading, conductor colors, or bench observations..."
                className="w-full px-3.5 py-2.5 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#636160]">
                  Captured files: <strong>{attempt.captures.length}</strong> • Safety checklist:{' '}
                  <strong>{allSafetyChecked ? 'Complete' : 'Incomplete'}</strong>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting || !allSafetyChecked}
                  onClick={() => void handleSubmitAttempt()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] disabled:opacity-50 text-white text-xs font-extrabold shadow-orange-glow transition"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Attempt for Review'}</span>
                </button>
              </div>

              {submittedObservation && (
                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sky-900 flex items-center gap-1.5">
                      <Cpu className="w-4 h-4" /> AI Pre-Screen Completed (Not a Pass/Fail Decision)
                    </span>
                    <Link
                      to="/kaushal/assessor"
                      className="font-bold text-[#FA9C4D] hover:underline"
                    >
                      View in Assessor Queue →
                    </Link>
                  </div>
                  <p className="text-[#352F2A]">{submittedObservation.summary}</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: WORK LENS STEP GUIDE */}
          <aside className="space-y-4">
            <div className="skillup-card p-6 space-y-4 sticky top-20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#FA9C4D]" />
                  <h2 className="text-base font-extrabold text-[#352F2A]">Work Lens Guide</h2>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                  Step {activeStep?.stepOrder ?? 1}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] text-[11px] text-[#352F2A]">
                <div className="font-bold mb-1">Focused Step:</div>
                <div className="text-[#636160]">{activeStep?.title}</div>
              </div>

              <form onSubmit={handleAskWorkLens} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#352F2A] mb-1">
                    Ask Work Lens for Guidance
                  </label>
                  <textarea
                    rows={3}
                    value={lensQuestion}
                    onChange={(e) => setLensQuestion(e.target.value)}
                    placeholder="Ask about terminal connections, wire strip length, or 0 V checks..."
                    className="w-full px-3 py-2 text-xs bg-[#FBFAF9] border border-[#EFECE6] rounded-2xl text-[#352F2A] focus:outline-none focus:border-[#FA9C4D]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#636160] mb-1">
                    Optional Board Photo for Guidance
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await readBlobAsDataUrl(file);
                      setLensImageBase64(dataUrl);
                      setLensImageMimeType(file.type || 'image/jpeg');
                    }}
                    className="w-full text-[11px] text-[#636160]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isAskingLens}
                  className="w-full py-2.5 px-4 rounded-2xl bg-[#352F2A] hover:bg-[#231F1C] disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  {isAskingLens ? 'Checking Work Lens...' : 'Get Step Safety & Wiring Guidance'}
                </button>
              </form>

              {lensResult && (
                <div className="p-4 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] space-y-3 text-xs">
                  <div className="font-extrabold text-[#352F2A]">Work Lens Guidance</div>
                  <p className="text-[#352F2A] leading-relaxed">{lensResult.guidance}</p>

                  {lensResult.safetyReminders.length > 0 && (
                    <div className="space-y-1 pt-2 border-t border-[#FFD9B8]">
                      <div className="text-[11px] font-bold text-[#D47220]">Safety Reminders:</div>
                      <ul className="list-disc pl-4 text-[11px] text-[#636160] space-y-0.5">
                        {lensResult.safetyReminders.map((rem, idx) => (
                          <li key={idx}>{rem}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="p-2.5 rounded-xl bg-white border border-[#EFECE6] text-[10px] font-semibold text-[#636160] flex items-start gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#48AF76] shrink-0 mt-0.5" />
                    <span>{lensResult.assessmentDisclaimer}</span>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
