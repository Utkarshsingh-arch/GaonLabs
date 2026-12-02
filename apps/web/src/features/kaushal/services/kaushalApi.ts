import { getApiBaseUrl } from '../../../services/api';
import {
  cacheTaskManifest,
  enqueueSyncItem,
  generateClientUuid,
  getAllCachedTaskManifests,
  getCachedTaskManifest,
  getEvidenceBlob,
  getLocalAttemptState,
  getQueuedSyncItems,
  getSyncQueueSummary,
  markSyncItemStatus,
  saveLocalAttemptState,
} from './kaushalOfflineStorage';
import {
  AdultWorkerProfileDTO,
  ApplicationStatusUpdateResponse,
  AssessmentAttemptDTO,
  AssessmentAttemptStatus,
  AssessorAttemptReviewDTO,
  AssessorCriterionEvaluation,
  AssessorDecisionResponse,
  AssessorOutcome,
  AssessorQueueItemDTO,
  AttemptSubmitResponse,
  CaptureChallengeDTO,
  ClaimVideoProofSubmitResponse,
  ClaimVideoUploadUrlResponse,
  CompensationUnit,
  EmployerAccountDTO,
  EvidenceMediaType,
  EvidenceUploadUrlResponse,
  JobApplyResponse,
  JobPostingDTO,
  JobPostingStatus,
  KaushalApplicantPacketDTO,
  KaushalCredentialVerificationResult,
  KaushalShareGrantDTO,
  KaushalSkillPassportDTO,
  KaushalSyncStatus,
  KaushalTaskManifest,
  LearningRecordDTO,
  LearningRecordStatus,
  ParsedJobDraftDTO,
  ProvenanceState,
  ShareGrantScope,
  SkillClaimDTO,
  SkillClaimType,
  SupportedLanguage,
  VideoCaptureSource,
  WorkEngagementRecordDTO,
  WorkerAvailabilityStatus,
  WorkLensGuideInput,
  WorkLensGuideResult,
  WorkerJobMatchDTO,
} from '../types';

export class KaushalApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'KaushalApiError';
    this.status = status;
    this.code = code;
  }
}

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { code?: string; message?: string };
}

function getKaushalBase(): string {
  return `${getApiBaseUrl()}/api/v1/kaushal`;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getKaushalBase()}${path}`, init);
  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    body = null;
  }

  if (!response.ok || !body?.success || body.data === undefined) {
    const message =
      body?.error?.message || `Kaushal API request failed with status ${response.status}`;
    throw new KaushalApiError(message, response.status, body?.error?.code);
  }

  return body.data;
}

function accountHeaders(accountId?: string): Record<string, string> {
  return accountId ? { 'x-account-id': accountId } : {};
}

// -----------------------------------------------------------------------------
// Task Cards
// -----------------------------------------------------------------------------

export async function listKaushalTasks(filters?: {
  tradeCode?: string;
  skillCode?: string;
  language?: string;
}): Promise<KaushalTaskManifest[]> {
  const query = new URLSearchParams();
  if (filters?.tradeCode) query.set('tradeCode', filters.tradeCode);
  if (filters?.skillCode) query.set('skillCode', filters.skillCode);
  if (filters?.language) query.set('language', filters.language);
  const qs = query.toString();

  try {
    const tasks = await requestJson<KaushalTaskManifest[]>(`/tasks${qs ? `?${qs}` : ''}`);
    await Promise.all(tasks.map((t) => cacheTaskManifest(t)));
    return tasks;
  } catch (err) {
    const cached = await getAllCachedTaskManifests();
    if (cached.length > 0) return cached;
    throw err;
  }
}

export async function getKaushalTaskById(taskId: string): Promise<KaushalTaskManifest> {
  try {
    const task = await requestJson<KaushalTaskManifest>(`/tasks/${encodeURIComponent(taskId)}`);
    await cacheTaskManifest(task);
    return task;
  } catch (err) {
    const cached = await getCachedTaskManifest(taskId);
    if (cached) return cached;
    throw err;
  }
}

// -----------------------------------------------------------------------------
// Worker Profile, Claims, Learning & Skill Passport
// -----------------------------------------------------------------------------

export async function upsertWorkerProfile(input: {
  accountId?: string;
  workerProfileId?: string;
  displayName?: string;
  preferredLanguage?: SupportedLanguage;
  district?: string;
  town?: string;
  availabilityStatus?: WorkerAvailabilityStatus;
  isAdultConfirmed?: boolean;
}): Promise<AdultWorkerProfileDTO> {
  return requestJson<AdultWorkerProfileDTO>('/workers/me', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

export async function getSkillPassport(params: {
  accountId?: string;
  workerProfileId?: string;
}): Promise<KaushalSkillPassportDTO> {
  const query = new URLSearchParams();
  if (params.workerProfileId) query.set('workerProfileId', params.workerProfileId);
  if (params.accountId) query.set('accountId', params.accountId);
  const qs = query.toString();
  return requestJson<KaushalSkillPassportDTO>(`/workers/me/passport${qs ? `?${qs}` : ''}`, {
    headers: accountHeaders(params.accountId),
  });
}

export async function addSkillClaim(input: {
  accountId?: string;
  workerProfileId?: string;
  tradeCode?: string;
  tradeName?: string;
  skillCode?: string;
  skillTitle: string;
  claimType?: SkillClaimType;
  selfDeclaredYears?: number;
  selfDescription?: string;
}): Promise<SkillClaimDTO> {
  return requestJson<SkillClaimDTO>('/workers/me/claims', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

export async function requestVideoChallenge(params: {
  accountId?: string;
  workerProfileId?: string;
}): Promise<CaptureChallengeDTO> {
  return requestJson<CaptureChallengeDTO>('/workers/me/video-challenge', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(params.accountId),
    },
    body: JSON.stringify(params),
  });
}

export async function createClaimVideoUploadUrl(
  claimId: string,
  body: {
    accountId?: string;
    workerProfileId?: string;
    mimeType: string;
    fileSizeBytes: number;
    sha256Hash: string;
    durationSec?: number;
    captureSource?: VideoCaptureSource;
    challengeCode?: string;
  }
): Promise<ClaimVideoUploadUrlResponse> {
  const payload = {
    accountId: body.accountId,
    workerProfileId: body.workerProfileId,
    mediaType: 'VIDEO' as const,
    mimeType: body.mimeType || 'video/webm',
    sha256Hash: body.sha256Hash,
    sizeBytes: body.fileSizeBytes > 0 ? Math.round(body.fileSizeBytes) : undefined,
    durationSec:
      body.durationSec !== undefined && Number.isFinite(body.durationSec) && body.durationSec > 0
        ? body.durationSec
        : undefined,
    captureSource: body.captureSource,
    challengeCode: body.challengeCode?.trim() || undefined,
  };
  return requestJson<ClaimVideoUploadUrlResponse>(
    `/workers/me/claims/${encodeURIComponent(claimId)}/upload-url`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...accountHeaders(body.accountId),
      },
      body: JSON.stringify(payload),
    }
  );
}

export async function submitClaimVideoProof(
  claimId: string,
  body: {
    accountId?: string;
    workerProfileId?: string;
    storageKey: string;
    mimeType: string;
    fileSizeBytes: number;
    sha256Hash: string;
    perceptualHashes: string[];
    durationSec?: number;
    captureSource: VideoCaptureSource;
    challengeCode: string;
    challengeToken: string;
    capturedAt?: string;
  }
): Promise<ClaimVideoProofSubmitResponse> {
  const cleanHashes = body.perceptualHashes
    .filter((h) => /^[0-9a-fA-F]{16}$/.test(h))
    .slice(0, 12);

  const payload = {
    accountId: body.accountId,
    workerProfileId: body.workerProfileId,
    storageKey: body.storageKey,
    mimeType: body.mimeType || 'video/webm',
    sizeBytes: body.fileSizeBytes > 0 ? Math.round(body.fileSizeBytes) : undefined,
    sha256Hash: body.sha256Hash,
    perceptualHashes: cleanHashes.length > 0 ? cleanHashes : undefined,
    durationSec:
      body.durationSec !== undefined && Number.isFinite(body.durationSec) && body.durationSec > 0
        ? body.durationSec
        : undefined,
    captureSource: body.captureSource,
    challengeCode: body.challengeCode.trim() || undefined,
    challengeToken: body.challengeToken.trim() || undefined,
    capturedAt: body.capturedAt,
  };

  return requestJson<ClaimVideoProofSubmitResponse>(
    `/workers/me/claims/${encodeURIComponent(claimId)}/video-proof`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...accountHeaders(body.accountId),
      },
      body: JSON.stringify(payload),
    }
  );
}

export async function uploadBinaryToSignedUrl(
  uploadUrl: string,
  file: Blob,
  mimeType: string
): Promise<void> {
  if (!uploadUrl.startsWith('http://') && !uploadUrl.startsWith('https://')) {
    return;
  }
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': mimeType || file.type || 'application/octet-stream' },
    body: file,
  });
  if (!res.ok) {
    throw new KaushalApiError(`Media upload failed with HTTP ${res.status}`, res.status);
  }
}

export async function addLearningRecord(input: {
  accountId?: string;
  workerProfileId?: string;
  moduleCode: string;
  tradeCode: string;
  title: string;
  language?: SupportedLanguage;
  status?: LearningRecordStatus;
  completionPercent?: number;
  offlineCompleted?: boolean;
  clientRecordId?: string;
}): Promise<LearningRecordDTO> {
  return requestJson<LearningRecordDTO>('/workers/me/learning', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

export async function createShareGrant(input: {
  accountId?: string;
  workerProfileId?: string;
  employerAccountId: string;
  jobPostingId?: string;
  grantedScopes?: ShareGrantScope[];
  credentialIds?: string[];
  shareAcademicPerformance?: boolean;
}): Promise<KaushalShareGrantDTO> {
  return requestJson<KaushalShareGrantDTO>('/workers/me/shares', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

// -----------------------------------------------------------------------------
// Attempts, Evidence Upload & Work Lens
// -----------------------------------------------------------------------------

export async function reconcileAttempt(input: {
  clientAttemptId: string;
  taskId: string;
  workerProfileId?: string;
  accountId?: string;
  skillClaimId?: string;
  challengeCode?: string;
  deviceId?: string;
  offlineCreatedAt?: string;
}): Promise<AssessmentAttemptDTO & { deduplicated: boolean }> {
  return requestJson<AssessmentAttemptDTO & { deduplicated: boolean }>('/attempts/reconcile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

export async function createEvidenceUploadUrl(
  attemptId: string,
  input: {
    clientAssetId?: string;
    stepId?: string;
    mediaType: EvidenceMediaType;
    mimeType: string;
    sha256Hash: string;
    sizeBytes?: number;
    durationSec?: number;
    challengeCode?: string;
    capturedAt?: string;
  }
): Promise<EvidenceUploadUrlResponse> {
  return requestJson<EvidenceUploadUrlResponse>(`/attempts/${encodeURIComponent(attemptId)}/evidence/upload-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export async function uploadMediaToSignedUrl(
  uploadInfo: EvidenceUploadUrlResponse,
  blob: Blob
): Promise<void> {
  if (uploadInfo.provider !== 'SUPABASE_STORAGE') {
    return;
  }
  await uploadBinaryToSignedUrl(
    uploadInfo.uploadUrl,
    blob,
    blob.type || 'application/octet-stream'
  );
}

export async function submitAttemptForReview(
  attemptId: string,
  input?: { uploadedAssetIds?: string[]; workerNotes?: string }
): Promise<AttemptSubmitResponse> {
  return requestJson<AttemptSubmitResponse>(`/attempts/${encodeURIComponent(attemptId)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input ?? {}),
  });
}

export async function askWorkLens(input: WorkLensGuideInput): Promise<WorkLensGuideResult> {
  return requestJson<WorkLensGuideResult>('/work-lens/guide', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

// -----------------------------------------------------------------------------
// Assessor Workspace & Public Credential Verification
// -----------------------------------------------------------------------------

export async function getAssessorQueue(filters?: {
  tradeCode?: string;
  status?: AssessmentAttemptStatus;
}): Promise<AssessorQueueItemDTO[]> {
  const query = new URLSearchParams();
  if (filters?.tradeCode) query.set('tradeCode', filters.tradeCode);
  if (filters?.status) query.set('status', filters.status);
  const qs = query.toString();
  return requestJson<AssessorQueueItemDTO[]>(`/assessor/queue${qs ? `?${qs}` : ''}`);
}

export async function getAssessorAttemptReview(attemptId: string): Promise<AssessorAttemptReviewDTO> {
  return requestJson<AssessorAttemptReviewDTO>(`/assessor/attempts/${encodeURIComponent(attemptId)}`);
}

export async function submitAssessorDecision(
  attemptId: string,
  input: {
    assessorAccountId?: string;
    outcome: AssessorOutcome;
    rubricEvaluations: AssessorCriterionEvaluation[];
    rationale: string;
    improvementGuidance?: string;
    challengeVerified: boolean;
  }
): Promise<AssessorDecisionResponse> {
  return requestJson<AssessorDecisionResponse>(`/assessor/attempts/${encodeURIComponent(attemptId)}/decide`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.assessorAccountId),
    },
    body: JSON.stringify(input),
  });
}

export async function verifyCredentialById(
  credentialIdOrCode: string
): Promise<KaushalCredentialVerificationResult> {
  return requestJson<KaushalCredentialVerificationResult>(
    `/credentials/${encodeURIComponent(credentialIdOrCode)}/verify`
  );
}

// -----------------------------------------------------------------------------
// Employer, Jobs, Matching & Engagements
// -----------------------------------------------------------------------------

export async function createOrGetEmployer(input: {
  accountId?: string;
  organizationName?: string;
  contactName?: string;
  businessType?: string;
  district?: string;
  town?: string;
}): Promise<EmployerAccountDTO> {
  return requestJson<EmployerAccountDTO>('/employer/profile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

export async function parseJobFromText(input: {
  text: string;
  district?: string;
  town?: string;
  preferredLanguage?: SupportedLanguage;
}): Promise<ParsedJobDraftDTO> {
  return requestJson<ParsedJobDraftDTO>('/jobs/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export async function createJobPosting(input: {
  employerAccountId?: string;
  accountId?: string;
  title: string;
  description: string;
  tradeCode: string;
  requiredSkillCodes: string[];
  minimumProvenance?: ProvenanceState;
  district: string;
  town: string;
  compensationMinInr?: number;
  compensationMaxInr?: number;
  compensationUnit?: CompensationUnit;
  openingsCount?: number;
  preferredLanguage?: SupportedLanguage;
  status?: JobPostingStatus;
}): Promise<JobPostingDTO> {
  return requestJson<JobPostingDTO>('/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

export async function confirmJobPosting(
  jobId: string,
  overrides?: {
    title?: string;
    description?: string;
    requiredSkillCodes?: string[];
    minimumProvenance?: ProvenanceState;
    district?: string;
    town?: string;
    openingsCount?: number;
  }
): Promise<JobPostingDTO> {
  return requestJson<JobPostingDTO>(`/jobs/${encodeURIComponent(jobId)}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(overrides ?? {}),
  });
}

export async function listJobs(filters?: {
  tradeCode?: string;
  district?: string;
  status?: JobPostingStatus;
}): Promise<JobPostingDTO[]> {
  const query = new URLSearchParams();
  if (filters?.tradeCode) query.set('tradeCode', filters.tradeCode);
  if (filters?.district) query.set('district', filters.district);
  if (filters?.status) query.set('status', filters.status);
  const qs = query.toString();
  return requestJson<JobPostingDTO[]>(`/jobs${qs ? `?${qs}` : ''}`);
}

export async function getJobMatches(
  jobId: string,
  options?: { preferredSkillCodes?: string[]; workerProfileId?: string }
): Promise<WorkerJobMatchDTO[]> {
  const query = new URLSearchParams();
  if (options?.preferredSkillCodes?.length) {
    query.set('preferredSkillCodes', options.preferredSkillCodes.join(','));
  }
  if (options?.workerProfileId) {
    query.set('workerProfileId', options.workerProfileId);
  }
  const qs = query.toString();
  return requestJson<WorkerJobMatchDTO[]>(
    `/jobs/${encodeURIComponent(jobId)}/matches${qs ? `?${qs}` : ''}`
  );
}

export async function applyToJob(
  jobId: string,
  input: {
    accountId?: string;
    workerProfileId?: string;
    coverNote?: string;
    grantedScopes?: ShareGrantScope[];
    credentialIds?: string[];
    shareAcademicPerformance?: boolean;
  }
): Promise<JobApplyResponse> {
  return requestJson<JobApplyResponse>(`/jobs/${encodeURIComponent(jobId)}/apply`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...accountHeaders(input.accountId),
    },
    body: JSON.stringify(input),
  });
}

export async function getEmployerJobApplicants(
  jobId: string,
  employerId?: string
): Promise<KaushalApplicantPacketDTO[]> {
  const headers: Record<string, string> = employerId ? { 'x-employer-id': employerId } : {};
  return requestJson<KaushalApplicantPacketDTO[]>(
    `/employer/jobs/${encodeURIComponent(jobId)}/applicants`,
    { headers }
  );
}

export async function updateApplicationStatus(
  applicationId: string,
  input: { status: ApplicationStatusUpdateResponse['application']['status']; employerAccountId?: string }
): Promise<ApplicationStatusUpdateResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(input.employerAccountId ? { 'x-employer-id': input.employerAccountId } : {}),
  };
  return requestJson<ApplicationStatusUpdateResponse>(
    `/employer/applications/${encodeURIComponent(applicationId)}/status`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify(input),
    }
  );
}

export async function confirmWorkEngagement(
  engagementId: string,
  input: {
    actorType: 'EMPLOYER' | 'WORKER';
    actorAccountId?: string;
    skillCodesConfirmed?: string[];
    feedback?: string;
    rating?: number;
  }
): Promise<WorkEngagementRecordDTO> {
  return requestJson<WorkEngagementRecordDTO>(
    `/engagements/${encodeURIComponent(engagementId)}/confirm`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...accountHeaders(input.actorAccountId),
      },
      body: JSON.stringify(input),
    }
  );
}

// -----------------------------------------------------------------------------
// Offline Queue Synchronization Engine
// -----------------------------------------------------------------------------

const KAUSHAL_SYNC_EVENT = 'gaonlab_kaushal_sync_event';
let isFlushingQueue = false;

export function notifyKaushalSyncListeners(status: KaushalSyncStatus, queuedCount: number): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(KAUSHAL_SYNC_EVENT, {
      detail: { status, queuedCount },
    })
  );
}

export function subscribeKaushalSyncState(
  callback: (detail: { status: KaushalSyncStatus; queuedCount: number }) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<{ status: KaushalSyncStatus; queuedCount: number }>;
    callback(customEvent.detail);
  };
  window.addEventListener(KAUSHAL_SYNC_EVENT, handler);
  return () => window.removeEventListener(KAUSHAL_SYNC_EVENT, handler);
}

export async function queueOfflineReconcileAttempt(payload: {
  clientAttemptId: string;
  taskId: string;
  workerProfileId?: string;
  accountId?: string;
  challengeCode: string;
  deviceId: string;
  offlineCreatedAt: string;
}): Promise<void> {
  const now = new Date().toISOString();
  await enqueueSyncItem({
    queueId: `reconcile:${payload.clientAttemptId}`,
    kind: 'RECONCILE_ATTEMPT',
    clientAttemptId: payload.clientAttemptId,
    syncStatus: 'QUEUED',
    createdAt: now,
    updatedAt: now,
    payload,
  });
  const summary = await getSyncQueueSummary();
  notifyKaushalSyncListeners(summary.status, summary.queuedCount);
}

export async function queueOfflineEvidenceUpload(payload: {
  clientAttemptId: string;
  clientAssetId: string;
  stepId: string;
  mediaType: EvidenceMediaType;
  mimeType: string;
  sha256Hash: string;
  sizeBytes?: number;
  durationSec?: number;
  challengeCode: string;
  capturedAt: string;
}): Promise<void> {
  const now = new Date().toISOString();
  await enqueueSyncItem({
    queueId: `evidence:${payload.clientAssetId}`,
    kind: 'UPLOAD_EVIDENCE',
    clientAttemptId: payload.clientAttemptId,
    syncStatus: 'QUEUED',
    createdAt: now,
    updatedAt: now,
    payload,
  });
  const summary = await getSyncQueueSummary();
  notifyKaushalSyncListeners(summary.status, summary.queuedCount);
}

export async function queueOfflineSubmitAttempt(payload: {
  clientAttemptId: string;
  workerNotes?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  await enqueueSyncItem({
    queueId: `submit:${payload.clientAttemptId}:${generateClientUuid()}`,
    kind: 'SUBMIT_ATTEMPT',
    clientAttemptId: payload.clientAttemptId,
    syncStatus: 'QUEUED',
    createdAt: now,
    updatedAt: now,
    payload,
  });
  const summary = await getSyncQueueSummary();
  notifyKaushalSyncListeners(summary.status, summary.queuedCount);
}

export async function flushKaushalSyncQueue(): Promise<{
  status: KaushalSyncStatus;
  queuedCount: number;
}> {
  if (isFlushingQueue) {
    return getSyncQueueSummary();
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const summary = await getSyncQueueSummary();
    notifyKaushalSyncListeners(summary.status, summary.queuedCount);
    return summary;
  }

  isFlushingQueue = true;
  try {
    const items = await getQueuedSyncItems();

    for (const item of items) {
      const localAttempt = await getLocalAttemptState(item.clientAttemptId);

      try {
        if (item.kind === 'RECONCILE_ATTEMPT') {
          const syncedAttempt = await reconcileAttempt(item.payload);
          if (localAttempt) {
            await saveLocalAttemptState({
              ...localAttempt,
              serverAttemptId: syncedAttempt.id,
              challengeCode: syncedAttempt.challengeCode,
              syncStatus: 'SYNCED',
              updatedAt: new Date().toISOString(),
            });
          }
          await markSyncItemStatus(item.queueId, 'SYNCED');
        } else if (item.kind === 'UPLOAD_EVIDENCE') {
          let serverAttemptId = localAttempt?.serverAttemptId;
          if (!serverAttemptId && localAttempt) {
            const syncedAttempt = await reconcileAttempt({
              clientAttemptId: localAttempt.clientAttemptId,
              taskId: localAttempt.taskId,
              workerProfileId: localAttempt.workerProfileId,
              accountId: localAttempt.accountId,
              challengeCode: localAttempt.challengeCode,
              deviceId: 'kaushal-web-pwa',
              offlineCreatedAt: localAttempt.offlineCreatedAt,
            });
            serverAttemptId = syncedAttempt.id;
            localAttempt.serverAttemptId = serverAttemptId;
          }
          if (!serverAttemptId) {
            break;
          }

          const uploadInfo = await createEvidenceUploadUrl(serverAttemptId, item.payload);
          const blob = await getEvidenceBlob(item.payload.clientAssetId);
          if (blob) {
            await uploadMediaToSignedUrl(uploadInfo, blob);
          }

          if (localAttempt) {
            const nextCaptures = localAttempt.captures.map((cap) =>
              cap.clientAssetId === item.payload.clientAssetId
                ? {
                    ...cap,
                    serverAssetId: uploadInfo.asset.id,
                    storageKey: uploadInfo.storageKey,
                    syncStatus: 'SYNCED' as KaushalSyncStatus,
                  }
                : cap
            );
            await saveLocalAttemptState({
              ...localAttempt,
              serverAttemptId,
              captures: nextCaptures,
              updatedAt: new Date().toISOString(),
            });
          }
          await markSyncItemStatus(item.queueId, 'SYNCED');
        } else if (item.kind === 'SUBMIT_ATTEMPT') {
          let serverAttemptId = localAttempt?.serverAttemptId;
          if (!serverAttemptId && localAttempt) {
            const syncedAttempt = await reconcileAttempt({
              clientAttemptId: localAttempt.clientAttemptId,
              taskId: localAttempt.taskId,
              workerProfileId: localAttempt.workerProfileId,
              accountId: localAttempt.accountId,
              challengeCode: localAttempt.challengeCode,
              deviceId: 'kaushal-web-pwa',
              offlineCreatedAt: localAttempt.offlineCreatedAt,
            });
            serverAttemptId = syncedAttempt.id;
          }
          if (!serverAttemptId) {
            break;
          }

          const uploadedAssetIds = localAttempt?.captures
            .map((c) => c.serverAssetId)
            .filter((id): id is string => Boolean(id));

          await submitAttemptForReview(serverAttemptId, {
            uploadedAssetIds: uploadedAssetIds?.length ? uploadedAssetIds : undefined,
            workerNotes: item.payload.workerNotes,
          });

          if (localAttempt) {
            await saveLocalAttemptState({
              ...localAttempt,
              serverAttemptId,
              status: 'PENDING_ASSESSOR',
              syncStatus: 'SYNCED',
              updatedAt: new Date().toISOString(),
            });
          }
          await markSyncItemStatus(item.queueId, 'SYNCED');
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await markSyncItemStatus(item.queueId, 'QUEUED', message);
        break;
      }
    }

    const summary = await getSyncQueueSummary();
    notifyKaushalSyncListeners(summary.status, summary.queuedCount);
    return summary;
  } finally {
    isFlushingQueue = false;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void flushKaushalSyncQueue();
  });
}
