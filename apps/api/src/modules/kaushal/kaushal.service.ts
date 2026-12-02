import crypto from 'node:crypto';
import { FeatureModuleManifest } from '@gaonlab/shared-types';
import { prisma } from '../../shared/database/prisma';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors';
import { logger } from '../../shared/utils/logger';
import { featureFlagsService } from '../feature-flags';
import { stemLensService } from '../stem-lens';
import {
  KAUSHAL_ACCREDITATION_STATUS,
  KAUSHAL_PILOT_ISSUER,
  kaushalCredentialsService,
} from './kaushal-credentials.service';
import { kaushalManifestLoader } from './kaushal-manifest.loader';
import {
  computeJobMatch,
  hasAcademicPerformanceShare,
  parseJobDescriptionText,
  PROVENANCE_RANK,
  sanitizeWorkLensGuidance,
} from './kaushal-matching';
import { kaushalStorageService } from './kaushal-storage.service';
import { kaushalVideoVerificationService } from './kaushal-video-verification.service';
import {
  AIObservationDTO,
  AcademicPerformanceSummaryDTO,
  AdultWorkerProfileDTO,
  AssessmentAttemptDTO,
  AssessmentAttemptStatus,
  AssessorCriterionEvaluation,
  AssessorDecisionDTO,
  AssessorOutcome,
  CaptureChallengeDTO,
  CompensationUnit,
  CredentialStatus,
  CriterionSignal,
  EmployerAccountDTO,
  EmployerVideoProofDTO,
  EvidenceAssetDTO,
  EvidenceMediaType,
  EvidenceSyncState,
  JobApplicationDTO,
  JobApplicationStatus,
  JobPostingDTO,
  JobPostingStatus,
  KaushalApplicantPacketDTO,
  KaushalCredentialVerificationResult,
  KaushalMatchExplanationDTO,
  KaushalShareGrantDTO,
  KaushalSkillPassportDTO,
  KaushalStatusResponse,
  KaushalTaskManifest,
  LearningRecordDTO,
  LearningRecordStatus,
  ParsedJobDraftDTO,
  PortableCredentialDTO,
  ProvenanceState,
  SharedEvidenceSummaryDTO,
  SharedEvidenceWithSignedUrlDTO,
  SharedWorkerSummaryDTO,
  ShareGrantScope,
  ShareGrantStatus,
  SkillClaimDTO,
  SkillClaimType,
  SupportedLanguage,
  VideoCaptureSource,
  VideoVerificationReportDTO,
  VideoVerificationSignalDTO,
  WorkEngagementRecordDTO,
  WorkEngagementStatus,
  WorkerAvailabilityStatus,
  WorkerJobMatchDTO,
  WorkLensGuideInput,
  WorkLensGuideResult,
} from './kaushal.contracts';

export const KAUSHAL_FEATURE_MANIFEST: FeatureModuleManifest = {
  featureId: 'KAUSHAL',
  name: 'GaonLab Kaushal',
  displayNameInLanguage: {
    en: 'GaonLab Kaushal',
    hi: 'गाँवलैब कौशल',
    kn: 'ಗಾಂವ್‌ಲ್ಯಾಬ್ ಕೌಶಲ್',
  },
  description:
    'Adult vocational skill verification, Ed25519 portable credentials, Work Lens guidance, and explainable rural job matching.',
  frontendRoute: '/app/kaushal',
  status: 'ACTIVE',
  owner: 'GaonLab Kaushal',
  supportedLearnerSegments: ['POST_SCHOOL'],
  requiredPermissions: ['CAMERA_CAPTURE_OPTIONAL', 'OFFLINE_CACHE_STORAGE'],
  featureFlagKey: 'KAUSHAL_ENABLED',
  integrationReadiness: {
    contractsDefined: true,
    routerMounted: true,
    uiPlaceholderReady: false,
    businessLogicImplemented: true,
  },
  supportedIdentifiers: {
    learnerId: false,
    boardId: false,
    curriculumVersionId: false,
    textbookEditionId: false,
    chapterId: false,
    conceptId: false,
    activityId: true,
  },
};

function toIso(value: Date | string | null | undefined): string {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toOptionalIso(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function asLanguage(value: unknown): SupportedLanguage {
  if (value === 'hi' || value === 'kn' || value === 'en') return value;
  return 'en';
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function asCaptureSource(value: unknown): VideoCaptureSource | undefined {
  if (value === 'LIVE_CAMERA' || value === 'FILE_UPLOAD') return value;
  return undefined;
}

function asClaimType(value: unknown): SkillClaimType | undefined {
  if (value === 'STANDARD_TRADE' || value === 'CUSTOM_MANUAL') return value;
  return undefined;
}

function asVerificationReport(value: unknown): VideoVerificationReportDTO | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  const captureSource = asCaptureSource(obj.captureSource);
  const verdict = obj.verdict;
  if (
    (verdict !== 'HIGH_CONFIDENCE_ORIGINAL' &&
      verdict !== 'NEEDS_ASSESSOR_REVIEW' &&
      verdict !== 'FLAGGED_DUPLICATE_OR_SYNTHETIC') ||
    typeof obj.score !== 'number' ||
    !captureSource ||
    typeof obj.challengeCode !== 'string' ||
    typeof obj.challengeMatched !== 'boolean' ||
    typeof obj.verifiedAt !== 'string'
  ) {
    return undefined;
  }

  const rawSignals = Array.isArray(obj.signals) ? obj.signals : [];
  const signals: VideoVerificationSignalDTO[] = rawSignals.filter(
    (s): s is VideoVerificationSignalDTO =>
      Boolean(s) &&
      typeof s === 'object' &&
      typeof (s as Record<string, unknown>).code === 'string' &&
      ((s as Record<string, unknown>).severity === 'INFO' ||
        (s as Record<string, unknown>).severity === 'WARN' ||
        (s as Record<string, unknown>).severity === 'FLAG') &&
      typeof (s as Record<string, unknown>).message === 'string'
  );

  return {
    verdict,
    score: obj.score,
    captureSource,
    challengeCode: obj.challengeCode,
    challengeMatched: obj.challengeMatched,
    exactDuplicateOfAssetId:
      typeof obj.exactDuplicateOfAssetId === 'string' ? obj.exactDuplicateOfAssetId : undefined,
    perceptualMatchAssetId:
      typeof obj.perceptualMatchAssetId === 'string' ? obj.perceptualMatchAssetId : undefined,
    perceptualHammingDistance:
      typeof obj.perceptualHammingDistance === 'number' ? obj.perceptualHammingDistance : undefined,
    metadataFlags: asStringArray(obj.metadataFlags),
    signals,
    verifiedAt: obj.verifiedAt,
  };
}

export function normalizeSkillCodeSlug(skillTitle: string): string {
  const slug = skillTitle
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (slug) return slug;
  const hash = crypto.createHash('sha1').update(skillTitle.trim(), 'utf8').digest('hex').slice(0, 10);
  return `custom-skill-${hash}`;
}

function generateChallengeCode(): string {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function generateCredentialCode(tradeCode: string): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const cleanTrade = tradeCode.replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase() || 'TRADE';
  return `KSH-${cleanTrade}-${year}-${suffix}`;
}

function inferExtensionFromMime(mimeType: string, mediaType: EvidenceMediaType): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('mp4')) return 'mp4';
  if (lower.includes('webm')) return 'webm';
  if (lower.includes('png')) return 'png';
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  if (lower.includes('mpeg') || lower.includes('mp3')) return 'mp3';
  if (mediaType === 'VIDEO') return 'mp4';
  if (mediaType === 'AUDIO') return 'mp3';
  if (mediaType === 'DOCUMENT') return 'pdf';
  return 'jpg';
}

function toWorkerProfileDTO(row: {
  id: string;
  accountId: string;
  displayName: string;
  preferredLanguage: string;
  district: string;
  town: string;
  approxLat: number | null;
  approxLng: number | null;
  availabilityStatus: string;
  isAdultConfirmed: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}): AdultWorkerProfileDTO {
  return {
    id: row.id,
    accountId: row.accountId,
    displayName: row.displayName,
    preferredLanguage: asLanguage(row.preferredLanguage),
    district: row.district,
    town: row.town,
    approxLat: row.approxLat ?? undefined,
    approxLng: row.approxLng ?? undefined,
    availabilityStatus: row.availabilityStatus as WorkerAvailabilityStatus,
    isAdultConfirmed: row.isAdultConfirmed,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

type EvidenceAssetRow = {
  id: string;
  attemptId: string | null;
  skillClaimId?: string | null;
  clientAssetId: string | null;
  stepId: string | null;
  mediaType: string;
  storageKey: string;
  sha256Hash: string;
  challengeCode: string;
  mimeType: string;
  sizeBytes: number | null;
  durationSec: number | null;
  captureSource?: string | null;
  perceptualHashes?: unknown;
  verificationReport?: unknown;
  syncState: string;
  capturedAt: Date | string | null;
  uploadedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

function toSkillClaimDTO(
  row: {
    id: string;
    workerProfileId: string;
    tradeCode: string;
    tradeName: string;
    skillCode: string;
    skillTitle: string;
    claimType?: string | null;
    selfDeclaredYears: number | null;
    selfDescription: string | null;
    provenanceState: string;
    latestAttemptId: string | null;
    verifiedCredentialId: string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
    evidenceAssets?: EvidenceAssetRow[];
  },
  extraProofVideos?: EvidenceAssetRow[]
): SkillClaimDTO {
  let proofVideos: EvidenceAssetDTO[] | undefined;
  if (row.evidenceAssets !== undefined || extraProofVideos !== undefined) {
    const dedup = new Map<string, EvidenceAssetRow>();
    for (const item of row.evidenceAssets ?? []) {
      dedup.set(item.id, item);
    }
    for (const item of extraProofVideos ?? []) {
      dedup.set(item.id, item);
    }
    proofVideos = Array.from(dedup.values()).map(toEvidenceAssetDTO);
  }

  return {
    id: row.id,
    workerProfileId: row.workerProfileId,
    tradeCode: row.tradeCode,
    tradeName: row.tradeName,
    skillCode: row.skillCode,
    skillTitle: row.skillTitle,
    claimType: asClaimType(row.claimType),
    selfDeclaredYears: row.selfDeclaredYears ?? undefined,
    selfDescription: row.selfDescription ?? undefined,
    provenanceState: row.provenanceState as ProvenanceState,
    latestAttemptId: row.latestAttemptId ?? undefined,
    verifiedCredentialId: row.verifiedCredentialId ?? undefined,
    proofVideos,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toLearningRecordDTO(row: {
  id: string;
  workerProfileId: string;
  moduleCode: string;
  tradeCode: string;
  title: string;
  language: string;
  status: string;
  completionPercent: number;
  offlineCompleted: boolean;
  clientRecordId: string | null;
  completedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): LearningRecordDTO {
  return {
    id: row.id,
    workerProfileId: row.workerProfileId,
    moduleCode: row.moduleCode,
    tradeCode: row.tradeCode,
    title: row.title,
    language: asLanguage(row.language),
    status: row.status as LearningRecordStatus,
    completionPercent: row.completionPercent,
    offlineCompleted: row.offlineCompleted,
    clientRecordId: row.clientRecordId ?? undefined,
    completedAt: toOptionalIso(row.completedAt),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toEvidenceAssetDTO(row: EvidenceAssetRow): EvidenceAssetDTO {
  const perceptualFingerprint = asStringArray(row.perceptualHashes);
  return {
    id: row.id,
    attemptId: row.attemptId ?? undefined,
    skillClaimId: row.skillClaimId ?? undefined,
    clientAssetId: row.clientAssetId ?? undefined,
    stepId: row.stepId ?? undefined,
    mediaType: row.mediaType as EvidenceMediaType,
    storageKey: row.storageKey,
    sha256Hash: row.sha256Hash,
    challengeCode: row.challengeCode,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes ?? undefined,
    durationSec: row.durationSec ?? undefined,
    captureSource: asCaptureSource(row.captureSource),
    perceptualFingerprint: perceptualFingerprint.length > 0 ? perceptualFingerprint : undefined,
    verificationReport: asVerificationReport(row.verificationReport),
    syncState: row.syncState as EvidenceSyncState,
    capturedAt: toOptionalIso(row.capturedAt),
    uploadedAt: toOptionalIso(row.uploadedAt),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toAIObservationDTO(row: {
  id: string;
  attemptId: string;
  evidenceAssetId: string | null;
  modelName: string;
  promptVersion: string;
  status: string;
  challengeCodeMatched: boolean | null;
  qualityFlags: unknown;
  safetyFlags: unknown;
  criterionSignals: unknown;
  summary: string;
  confidenceScore: number | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): AIObservationDTO {
  return {
    id: row.id,
    attemptId: row.attemptId,
    evidenceAssetId: row.evidenceAssetId ?? undefined,
    modelName: row.modelName,
    promptVersion: row.promptVersion,
    status: row.status as AIObservationDTO['status'],
    challengeCodeMatched: row.challengeCodeMatched ?? undefined,
    qualityFlags: asStringArray(row.qualityFlags),
    safetyFlags: asStringArray(row.safetyFlags),
    criterionSignals: Array.isArray(row.criterionSignals)
      ? (row.criterionSignals as CriterionSignal[])
      : [],
    summary: row.summary,
    confidenceScore: row.confidenceScore ?? undefined,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toAssessorDecisionDTO(row: {
  id: string;
  attemptId: string;
  assessorAccountId: string;
  outcome: string;
  rubricEvaluations: unknown;
  rationale: string;
  improvementGuidance: string | null;
  challengeVerified: boolean;
  decidedAt: Date | string;
  createdAt: Date | string;
}): AssessorDecisionDTO {
  return {
    id: row.id,
    attemptId: row.attemptId,
    assessorAccountId: row.assessorAccountId,
    outcome: row.outcome as AssessorOutcome,
    rubricEvaluations: Array.isArray(row.rubricEvaluations)
      ? (row.rubricEvaluations as AssessorCriterionEvaluation[])
      : [],
    rationale: row.rationale,
    improvementGuidance: row.improvementGuidance ?? undefined,
    challengeVerified: row.challengeVerified,
    decidedAt: toIso(row.decidedAt),
    createdAt: toIso(row.createdAt),
  };
}

function toAttemptDTO(row: {
  id: string;
  clientAttemptId: string;
  workerProfileId: string;
  skillClaimId: string | null;
  taskManifestVersionId: string;
  tradeCode: string;
  skillCode: string;
  status: string;
  challengeCode: string;
  deviceId: string | null;
  offlineCreatedAt: Date | string | null;
  submittedAt: Date | string | null;
  assessedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  evidenceAssets?: Array<Parameters<typeof toEvidenceAssetDTO>[0]>;
  aiObservations?: Array<Parameters<typeof toAIObservationDTO>[0]>;
  assessorDecisions?: Array<Parameters<typeof toAssessorDecisionDTO>[0]>;
}): AssessmentAttemptDTO {
  const latestDecision = row.assessorDecisions?.[0];
  return {
    id: row.id,
    clientAttemptId: row.clientAttemptId,
    workerProfileId: row.workerProfileId,
    skillClaimId: row.skillClaimId ?? undefined,
    taskManifestVersionId: row.taskManifestVersionId,
    tradeCode: row.tradeCode,
    skillCode: row.skillCode,
    status: row.status as AssessmentAttemptStatus,
    challengeCode: row.challengeCode,
    deviceId: row.deviceId ?? undefined,
    offlineCreatedAt: toOptionalIso(row.offlineCreatedAt),
    submittedAt: toOptionalIso(row.submittedAt),
    assessedAt: toOptionalIso(row.assessedAt),
    evidenceAssets: row.evidenceAssets?.map(toEvidenceAssetDTO),
    aiObservations: row.aiObservations?.map(toAIObservationDTO),
    assessorDecision: latestDecision ? toAssessorDecisionDTO(latestDecision) : undefined,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toCredentialDTO(row: {
  id: string;
  credentialCode: string;
  workerProfileId: string;
  workerProfile?: { displayName: string } | null;
  skillClaimId: string | null;
  attemptId: string | null;
  tradeCode: string;
  tradeName: string;
  skillCode: string;
  skillTitle: string;
  provenanceState: string;
  status: string;
  issuerAccountId: string | null;
  assessorDecisionId: string | null;
  payloadHash: string;
  signature: string;
  issuedAt: Date | string;
  expiresAt: Date | string | null;
  revokedAt: Date | string | null;
  revocationReason: string | null;
}): PortableCredentialDTO {
  return {
    id: row.id,
    credentialCode: row.credentialCode,
    workerProfileId: row.workerProfileId,
    workerDisplayName: row.workerProfile?.displayName ?? 'Kaushal Worker',
    skillClaimId: row.skillClaimId ?? undefined,
    attemptId: row.attemptId ?? undefined,
    tradeCode: row.tradeCode,
    tradeName: row.tradeName,
    skillCode: row.skillCode,
    skillTitle: row.skillTitle,
    provenanceState: row.provenanceState as ProvenanceState,
    status: row.status as CredentialStatus,
    issuerAccountId: row.issuerAccountId ?? undefined,
    assessorDecisionId: row.assessorDecisionId ?? undefined,
    payloadHash: row.payloadHash,
    signature: row.signature,
    issuedAt: toIso(row.issuedAt),
    expiresAt: toOptionalIso(row.expiresAt),
    revokedAt: toOptionalIso(row.revokedAt),
    revocationReason: row.revocationReason ?? undefined,
  };
}

function toEmployerDTO(row: {
  id: string;
  accountId: string;
  organizationName: string;
  contactName: string;
  businessType: string;
  district: string;
  town: string;
  approxLat: number | null;
  approxLng: number | null;
  verificationStatus: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}): EmployerAccountDTO {
  return {
    id: row.id,
    accountId: row.accountId,
    organizationName: row.organizationName,
    contactName: row.contactName,
    businessType: row.businessType,
    district: row.district,
    town: row.town,
    approxLat: row.approxLat ?? undefined,
    approxLng: row.approxLng ?? undefined,
    verificationStatus: row.verificationStatus as EmployerAccountDTO['verificationStatus'],
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toJobPostingDTO(row: {
  id: string;
  employerAccountId: string;
  title: string;
  description: string;
  tradeCode: string;
  requiredSkillCodes: unknown;
  minimumProvenance: string;
  district: string;
  town: string;
  approxLat: number | null;
  approxLng: number | null;
  compensationMinInr: number | null;
  compensationMaxInr: number | null;
  compensationUnit: string | null;
  openingsCount: number;
  preferredLanguage: string | null;
  status: string;
  expiresAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): JobPostingDTO {
  return {
    id: row.id,
    employerAccountId: row.employerAccountId,
    title: row.title,
    description: row.description,
    tradeCode: row.tradeCode,
    requiredSkillCodes: asStringArray(row.requiredSkillCodes),
    minimumProvenance: row.minimumProvenance as ProvenanceState,
    district: row.district,
    town: row.town,
    approxLat: row.approxLat ?? undefined,
    approxLng: row.approxLng ?? undefined,
    compensationMinInr: row.compensationMinInr ?? undefined,
    compensationMaxInr: row.compensationMaxInr ?? undefined,
    compensationUnit: (row.compensationUnit as CompensationUnit | null) ?? undefined,
    openingsCount: row.openingsCount,
    preferredLanguage: row.preferredLanguage ? asLanguage(row.preferredLanguage) : undefined,
    status: row.status as JobPostingStatus,
    expiresAt: toOptionalIso(row.expiresAt),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toShareGrantDTO(row: {
  id: string;
  workerProfileId: string;
  employerAccountId: string;
  jobPostingId: string | null;
  grantedScopes: unknown;
  credentialIds: unknown;
  status: string;
  grantedAt: Date | string;
  expiresAt: Date | string | null;
  revokedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  shareAcademicPerformance?: boolean;
}): KaushalShareGrantDTO {
  const validScopes = new Set<ShareGrantScope>([
    'PROFILE_SUMMARY',
    'VERIFIED_CREDENTIALS',
    'EVIDENCE_PREVIEW',
    'FULL_PACKET',
  ]);
  const rawScopes = asStringArray(row.grantedScopes);
  const grantedScopes = rawScopes.filter((s): s is ShareGrantScope =>
    validScopes.has(s as ShareGrantScope)
  );
  return {
    id: row.id,
    workerProfileId: row.workerProfileId,
    employerAccountId: row.employerAccountId,
    jobPostingId: row.jobPostingId ?? undefined,
    grantedScopes,
    credentialIds: asStringArray(row.credentialIds),
    status: row.status as ShareGrantStatus,
    grantedAt: toIso(row.grantedAt),
    expiresAt: toOptionalIso(row.expiresAt),
    revokedAt: toOptionalIso(row.revokedAt),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    shareAcademicPerformance: hasAcademicPerformanceShare(row),
  };
}

function parseMatchExplanation(value: unknown): KaushalMatchExplanationDTO | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.overallScore !== 'number' ||
    !Array.isArray(obj.matchedSkills) ||
    !Array.isArray(obj.missingSkills)
  ) {
    return undefined;
  }
  return obj as unknown as KaushalMatchExplanationDTO;
}

function toJobApplicationDTO(row: {
  id: string;
  jobPostingId: string;
  workerProfileId: string;
  shareGrantId: string | null;
  status: string;
  coverNote: string | null;
  matchScore: number | null;
  matchExplanationJson: unknown;
  appliedAt: Date | string;
  updatedAt: Date | string;
}): JobApplicationDTO {
  return {
    id: row.id,
    jobPostingId: row.jobPostingId,
    workerProfileId: row.workerProfileId,
    shareGrantId: row.shareGrantId ?? undefined,
    status: row.status as JobApplicationStatus,
    coverNote: row.coverNote ?? undefined,
    matchScore: row.matchScore ?? undefined,
    matchExplanation: parseMatchExplanation(row.matchExplanationJson),
    appliedAt: toIso(row.appliedAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function toWorkEngagementDTO(row: {
  id: string;
  workerProfileId: string;
  employerAccountId: string;
  jobPostingId: string | null;
  jobApplicationId: string | null;
  tradeCode: string;
  skillCodesConfirmed: unknown;
  status: string;
  startedAt: Date | string;
  completedAt: Date | string | null;
  employerConfirmedAt: Date | string | null;
  workerConfirmedAt: Date | string | null;
  employerFeedback: string | null;
  rating: number | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): WorkEngagementRecordDTO {
  return {
    id: row.id,
    workerProfileId: row.workerProfileId,
    employerAccountId: row.employerAccountId,
    jobPostingId: row.jobPostingId ?? undefined,
    jobApplicationId: row.jobApplicationId ?? undefined,
    tradeCode: row.tradeCode,
    skillCodesConfirmed: asStringArray(row.skillCodesConfirmed),
    status: row.status as WorkEngagementStatus,
    startedAt: toIso(row.startedAt),
    completedAt: toOptionalIso(row.completedAt),
    employerConfirmedAt: toOptionalIso(row.employerConfirmedAt),
    workerConfirmedAt: toOptionalIso(row.workerConfirmedAt),
    employerFeedback: row.employerFeedback ?? undefined,
    rating: row.rating ?? undefined,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

export class KaushalService {
  getManifest(): FeatureModuleManifest {
    return KAUSHAL_FEATURE_MANIFEST;
  }

  async getStatus(): Promise<KaushalStatusResponse> {
    let isEnabled = false;
    try {
      isEnabled = await featureFlagsService.isEnabled(KAUSHAL_FEATURE_MANIFEST.featureFlagKey);
    } catch {
      isEnabled = false;
    }

    const tasks = await kaushalManifestLoader.loadAllManifests();

    return {
      featureId: 'KAUSHAL',
      moduleName: KAUSHAL_FEATURE_MANIFEST.name,
      description: KAUSHAL_FEATURE_MANIFEST.description,
      frontendRoute: KAUSHAL_FEATURE_MANIFEST.frontendRoute,
      status: isEnabled ? 'ACTIVE' : 'REGISTERED',
      isFeatureFlagActive: isEnabled,
      manifest: KAUSHAL_FEATURE_MANIFEST,
      tasksLoaded: tasks.length,
      pilotIssuer: {
        issuer: KAUSHAL_PILOT_ISSUER,
        accreditationStatus: KAUSHAL_ACCREDITATION_STATUS,
        isGovernmentAccredited: false,
      },
      isolationBoundary: {
        queriesLearnerProfile: false,
        queriesGuardianLink: false,
      },
    };
  }

  private async ensureAccount(
    accountId: string,
    accountType: 'ADULT_WORKER' | 'TRADE_ASSESSOR' | 'EMPLOYER'
  ): Promise<string> {
    const existing = await prisma.account.findUnique({ where: { id: accountId } });
    if (existing) return existing.id;

    const created = await prisma.account.create({
      data: {
        id: accountId,
        loginIdentifier: `${accountType.toLowerCase()}.${accountId}@kaushal.gaonlab.internal`,
        status: 'ACTIVATED',
        accountType,
      },
    });
    return created.id;
  }

  // ============================================================================
  // WORKER PROFILE, CLAIMS, LEARNING RECORDS & PASSPORT
  // ============================================================================

  async getOrCreateWorkerProfile(input: {
    accountId?: string;
    workerProfileId?: string;
    displayName?: string;
    preferredLanguage?: SupportedLanguage;
    district?: string;
    town?: string;
    approxLat?: number;
    approxLng?: number;
    availabilityStatus?: WorkerAvailabilityStatus;
    isAdultConfirmed?: boolean;
  }): Promise<AdultWorkerProfileDTO> {
    if (input.workerProfileId) {
      const byId = await prisma.adultWorkerProfile.findUnique({
        where: { id: input.workerProfileId },
      });
      if (byId) return toWorkerProfileDTO(byId);
    }

    const accountId = input.accountId?.trim() || 'kaushal-demo-worker';
    const existing = await prisma.adultWorkerProfile.findUnique({ where: { accountId } });

    if (existing) {
      const hasUpdates =
        input.displayName !== undefined ||
        input.preferredLanguage !== undefined ||
        input.district !== undefined ||
        input.town !== undefined ||
        input.approxLat !== undefined ||
        input.approxLng !== undefined ||
        input.availabilityStatus !== undefined ||
        input.isAdultConfirmed !== undefined;

      if (!hasUpdates) {
        return toWorkerProfileDTO(existing);
      }

      const updated = await prisma.adultWorkerProfile.update({
        where: { id: existing.id },
        data: {
          displayName: input.displayName ?? existing.displayName,
          preferredLanguage: input.preferredLanguage ?? existing.preferredLanguage,
          district: input.district ?? existing.district,
          town: input.town ?? existing.town,
          approxLat: input.approxLat !== undefined ? input.approxLat : existing.approxLat,
          approxLng: input.approxLng !== undefined ? input.approxLng : existing.approxLng,
          availabilityStatus: input.availabilityStatus ?? existing.availabilityStatus,
          isAdultConfirmed:
            input.isAdultConfirmed !== undefined ? input.isAdultConfirmed : existing.isAdultConfirmed,
          adultConfirmedAt:
            input.isAdultConfirmed === true && !existing.adultConfirmedAt
              ? new Date()
              : existing.adultConfirmedAt,
        },
      });
      return toWorkerProfileDTO(updated);
    }

    await this.ensureAccount(accountId, 'ADULT_WORKER');
    const isAdultConfirmed = input.isAdultConfirmed ?? true;

    const created = await prisma.adultWorkerProfile.create({
      data: {
        accountId,
        displayName: input.displayName?.trim() || 'Kaushal Pilot Worker',
        preferredLanguage: input.preferredLanguage ?? 'en',
        district: input.district?.trim() || 'Mandya',
        town: input.town?.trim() || 'Maddur',
        approxLat: input.approxLat ?? null,
        approxLng: input.approxLng ?? null,
        availabilityStatus: input.availabilityStatus ?? 'AVAILABLE',
        isAdultConfirmed,
        adultConfirmedAt: isAdultConfirmed ? new Date() : null,
      },
    });

    return toWorkerProfileDTO(created);
  }

  async addSkillClaim(
    workerProfileId: string,
    input: {
      tradeCode?: string;
      tradeName?: string;
      skillCode?: string;
      skillTitle: string;
      claimType?: SkillClaimType;
      selfDeclaredYears?: number;
      selfDescription?: string;
    }
  ): Promise<SkillClaimDTO> {
    const worker = await prisma.adultWorkerProfile.findUnique({ where: { id: workerProfileId } });
    if (!worker) throw new NotFoundError('AdultWorkerProfile', workerProfileId);

    const skillTitle = input.skillTitle.trim();
    if (!skillTitle) {
      throw new ValidationError('skillTitle is required');
    }

    const tradeCode = input.tradeCode?.trim() || 'GENERAL';
    const tradeName =
      input.tradeName?.trim() ||
      (tradeCode === 'GENERAL' ? 'General / Custom Trade' : tradeCode);
    const explicitSkillCode = input.skillCode?.trim();
    const skillCode = explicitSkillCode || normalizeSkillCodeSlug(skillTitle);
    const claimType: SkillClaimType =
      input.claimType ?? (explicitSkillCode ? 'STANDARD_TRADE' : 'CUSTOM_MANUAL');

    const claim = await prisma.skillClaim.upsert({
      where: {
        workerProfileId_tradeCode_skillCode: {
          workerProfileId,
          tradeCode,
          skillCode,
        },
      },
      create: {
        workerProfileId,
        tradeCode,
        tradeName,
        skillCode,
        skillTitle,
        claimType,
        selfDeclaredYears: input.selfDeclaredYears ?? null,
        selfDescription: input.selfDescription ?? null,
        provenanceState: 'SELF_CLAIMED',
      },
      update: {
        tradeName,
        skillTitle,
        selfDeclaredYears: input.selfDeclaredYears ?? undefined,
        selfDescription: input.selfDescription ?? undefined,
      },
    });

    return toSkillClaimDTO(claim);
  }

  async issueVideoCaptureChallenge(workerProfileId: string): Promise<CaptureChallengeDTO> {
    const worker = await prisma.adultWorkerProfile.findUnique({ where: { id: workerProfileId } });
    if (!worker) throw new NotFoundError('AdultWorkerProfile', workerProfileId);
    return kaushalVideoVerificationService.issueCaptureChallenge(worker.id);
  }

  async createSkillClaimUploadUrl(
    claimId: string,
    input: {
      workerProfileId?: string;
      clientAssetId?: string;
      mediaType?: EvidenceMediaType;
      mimeType?: string;
      sha256Hash?: string;
      sizeBytes?: number;
      durationSec?: number;
      challengeCode?: string;
      capturedAt?: string;
    }
  ): Promise<{
    skillClaimId: string;
    uploadUrl: string;
    bucket: string;
    storageKey: string;
    expiresAt: string;
    provider: 'SUPABASE_STORAGE' | 'LOCAL_DEMO_FALLBACK';
    token?: string;
  }> {
    const claim = await prisma.skillClaim.findUnique({ where: { id: claimId } });
    if (!claim) {
      throw new NotFoundError('SkillClaim', claimId);
    }

    if (input.workerProfileId && claim.workerProfileId !== input.workerProfileId) {
      throw new ForbiddenError('Skill claim belongs to another worker');
    }

    const mediaType: EvidenceMediaType = input.mediaType ?? 'VIDEO';
    const mimeType = input.mimeType?.trim() || 'video/webm';
    const ext = inferExtensionFromMime(mimeType, mediaType);
    const storageKey = `claims/${claim.workerProfileId}/${claim.id}/${crypto.randomUUID()}.${ext}`;

    const signed = await kaushalStorageService.createSignedUploadUrl({
      storageKey,
      mimeType,
    });

    return {
      skillClaimId: claim.id,
      uploadUrl: signed.signedUrl,
      bucket: signed.bucket,
      storageKey: signed.storageKey,
      expiresAt: signed.expiresAt,
      provider: signed.provider,
      token: signed.token,
    };
  }

  async addSkillClaimVideoProof(
    claimId: string,
    input: {
      workerProfileId?: string;
      clientAssetId?: string;
      storageKey: string;
      sha256Hash: string;
      mimeType?: string;
      sizeBytes?: number;
      durationSec?: number;
      captureSource?: VideoCaptureSource;
      challengeCode?: string;
      challengeToken?: string;
      perceptualHashes?: string[];
      capturedAt?: string;
      fileUrlOrPath?: string;
    }
  ): Promise<{
    asset: EvidenceAssetDTO;
    verificationReport: VideoVerificationReportDTO;
  }> {
    const claim = await prisma.skillClaim.findUnique({ where: { id: claimId } });
    if (!claim) {
      throw new NotFoundError('SkillClaim', claimId);
    }

    if (input.workerProfileId && claim.workerProfileId !== input.workerProfileId) {
      throw new ForbiddenError('Skill claim belongs to another worker');
    }

    if (input.clientAssetId) {
      const existing = await prisma.evidenceAsset.findUnique({
        where: { clientAssetId: input.clientAssetId },
      });
      if (existing) {
        if (existing.skillClaimId !== claim.id) {
          throw new ForbiddenError('Evidence asset belongs to another skill claim');
        }
        const existingDto = toEvidenceAssetDTO(existing);
        const existingReport =
          existingDto.verificationReport ??
          (await kaushalVideoVerificationService.verifyVideoProof({
            workerProfileId: claim.workerProfileId,
            sha256Hash: existing.sha256Hash,
            perceptualHashes: existingDto.perceptualFingerprint,
            captureSource: existingDto.captureSource ?? 'FILE_UPLOAD',
            challengeCode: existing.challengeCode,
            excludeAssetId: existing.id,
          }));
        return { asset: existingDto, verificationReport: existingReport };
      }
    }

    const captureSource: VideoCaptureSource = input.captureSource ?? 'FILE_UPLOAD';
    const verificationReport = await kaushalVideoVerificationService.verifyVideoProof({
      workerProfileId: claim.workerProfileId,
      sha256Hash: input.sha256Hash,
      perceptualHashes: input.perceptualHashes,
      captureSource,
      challengeCode: input.challengeCode,
      challengeToken: input.challengeToken,
      durationSec: input.durationSec,
      capturedAt: input.capturedAt,
      fileUrlOrPath: input.fileUrlOrPath,
    });

    const now = new Date();
    const asset = await prisma.evidenceAsset.create({
      data: {
        attemptId: null,
        skillClaimId: claim.id,
        clientAssetId: input.clientAssetId ?? null,
        mediaType: 'VIDEO',
        storageKey: input.storageKey,
        sha256Hash: input.sha256Hash,
        challengeCode: verificationReport.challengeCode,
        mimeType: input.mimeType?.trim() || 'video/webm',
        sizeBytes: input.sizeBytes ?? null,
        durationSec: input.durationSec ?? null,
        captureSource,
        perceptualHashes: input.perceptualHashes
          ? (input.perceptualHashes as unknown as object)
          : undefined,
        verificationReport: verificationReport as unknown as object,
        syncState: 'UPLOADED',
        capturedAt: input.capturedAt ? new Date(input.capturedAt) : now,
        uploadedAt: now,
      },
    });

    if (claim.provenanceState === 'SELF_CLAIMED') {
      await prisma.skillClaim.update({
        where: { id: claim.id },
        data: { provenanceState: 'EVIDENCE_SUBMITTED' },
      });
    }

    return {
      asset: toEvidenceAssetDTO(asset),
      verificationReport,
    };
  }

  async addLearningRecord(
    workerProfileId: string,
    input: {
      moduleCode: string;
      tradeCode: string;
      title: string;
      language?: SupportedLanguage;
      status?: LearningRecordStatus;
      completionPercent?: number;
      offlineCompleted?: boolean;
      clientRecordId?: string;
    }
  ): Promise<LearningRecordDTO> {
    const worker = await prisma.adultWorkerProfile.findUnique({ where: { id: workerProfileId } });
    if (!worker) throw new NotFoundError('AdultWorkerProfile', workerProfileId);

    if (input.clientRecordId) {
      const existingByClientId = await prisma.kaushalLearningRecord.findUnique({
        where: { clientRecordId: input.clientRecordId },
      });
      if (existingByClientId) {
        if (existingByClientId.workerProfileId !== workerProfileId) {
          throw new ForbiddenError('Learning record belongs to another worker');
        }
        return toLearningRecordDTO(existingByClientId);
      }
    }

    const completionPercent = Math.min(100, Math.max(0, input.completionPercent ?? 0));
    const status: LearningRecordStatus =
      input.status ??
      (completionPercent >= 100
        ? 'COMPLETED'
        : completionPercent > 0
          ? 'IN_PROGRESS'
          : 'NOT_STARTED');
    const completedAt = status === 'COMPLETED' ? new Date() : null;

    const record = await prisma.kaushalLearningRecord.upsert({
      where: {
        workerProfileId_moduleCode: {
          workerProfileId,
          moduleCode: input.moduleCode,
        },
      },
      create: {
        workerProfileId,
        moduleCode: input.moduleCode,
        tradeCode: input.tradeCode,
        title: input.title,
        language: input.language ?? 'en',
        status,
        completionPercent,
        offlineCompleted: input.offlineCompleted ?? false,
        clientRecordId: input.clientRecordId ?? null,
        completedAt,
      },
      update: {
        tradeCode: input.tradeCode,
        title: input.title,
        language: input.language ?? undefined,
        status,
        completionPercent,
        offlineCompleted: input.offlineCompleted ?? undefined,
        completedAt: completedAt ?? undefined,
      },
    });

    return toLearningRecordDTO(record);
  }

  async getSkillPassport(workerProfileId: string): Promise<KaushalSkillPassportDTO> {
    const worker = await prisma.adultWorkerProfile.findUnique({ where: { id: workerProfileId } });
    if (!worker) throw new NotFoundError('AdultWorkerProfile', workerProfileId);

    const [claims, learningRows, attemptRows, credentialRows, workRows] = await Promise.all([
      prisma.skillClaim.findMany({
        where: { workerProfileId },
        include: { evidenceAssets: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.kaushalLearningRecord.findMany({
        where: { workerProfileId },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.assessmentAttempt.findMany({
        where: { workerProfileId },
        include: {
          evidenceAssets: true,
          aiObservations: true,
          assessorDecisions: { orderBy: { decidedAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.credentialRecord.findMany({
        where: { workerProfileId, status: 'ACTIVE' },
        include: { workerProfile: true },
        orderBy: { issuedAt: 'desc' },
      }),
      prisma.workEngagementRecord.findMany({
        where: { workerProfileId },
        orderBy: { startedAt: 'desc' },
      }),
    ]);

    const claimIds = claims.map((c) => c.id);
    const claimIdSet = new Set(claimIds);
    const claimEvidenceRows =
      claimIds.length > 0
        ? (
            await prisma.evidenceAsset.findMany({
              where: { skillClaimId: { in: claimIds } },
              orderBy: { createdAt: 'desc' },
            })
          ).filter((a) => Boolean(a.skillClaimId && claimIdSet.has(a.skillClaimId)))
        : [];

    const evidenceByClaimId = new Map<string, EvidenceAssetRow[]>();
    for (const asset of claimEvidenceRows) {
      if (!asset.skillClaimId) continue;
      const list = evidenceByClaimId.get(asset.skillClaimId) ?? [];
      list.push(asset);
      evidenceByClaimId.set(asset.skillClaimId, list);
    }

    // Strictly separate unverified claims from assessor-verified credentials
    const unverifiedClaims = claims
      .filter(
        (c) =>
          !c.verifiedCredentialId &&
          c.provenanceState !== 'ASSESSOR_VERIFIED' &&
          c.provenanceState !== 'EMPLOYER_CONFIRMED'
      )
      .map((c) => toSkillClaimDTO(c, evidenceByClaimId.get(c.id) ?? []));

    return {
      workerProfile: toWorkerProfileDTO(worker),
      selfClaims: unverifiedClaims,
      learningHistory: learningRows.map(toLearningRecordDTO),
      attempts: attemptRows.map(toAttemptDTO),
      verifiedCredentials: credentialRows.map(toCredentialDTO),
      workHistory: workRows.map(toWorkEngagementDTO),
    };
  }

  // ============================================================================
  // TASK CARDS & IDEMPOTENT ATTEMPTS
  // ============================================================================

  async listTasks(filters?: {
    tradeCode?: string;
    skillCode?: string;
    language?: string;
    activeOnly?: boolean;
  }): Promise<KaushalTaskManifest[]> {
    let tasks = await kaushalManifestLoader.loadAllManifests();

    if (filters?.activeOnly !== false) {
      tasks = tasks.filter((t) => t.isActive);
    }
    if (filters?.tradeCode) {
      const target = filters.tradeCode.trim().toLowerCase();
      tasks = tasks.filter(
        (t) => t.tradeCode.toLowerCase() === target || t.trade.toLowerCase() === target
      );
    }
    if (filters?.skillCode) {
      const target = filters.skillCode.trim().toLowerCase();
      tasks = tasks.filter(
        (t) => t.skillCode.toLowerCase() === target || t.competencyId.toLowerCase() === target
      );
    }
    if (filters?.language) {
      const lang = filters.language.trim().toLowerCase() as SupportedLanguage;
      tasks = tasks.filter((t) => t.supportedLanguages.includes(lang));
    }

    return tasks;
  }

  async getTaskById(idOrCode: string): Promise<KaushalTaskManifest | null> {
    return kaushalManifestLoader.getManifestByIdOrCode(idOrCode);
  }

  private async ensureTaskManifestVersion(manifest: KaushalTaskManifest): Promise<string> {
    const record = await prisma.taskManifestVersion.upsert({
      where: {
        taskCode_version: {
          taskCode: manifest.taskCode,
          version: manifest.version,
        },
      },
      create: {
        id: manifest.id,
        taskCode: manifest.taskCode,
        version: manifest.version,
        tradeCode: manifest.tradeCode,
        skillCode: manifest.skillCode,
        title: manifest.title,
        titleInLanguage: (manifest.titleInLanguage ?? {}) as object,
        summary: manifest.summary,
        estimatedDurationMin: manifest.estimatedDurationMin,
        supportedLanguages: manifest.supportedLanguages,
        offlineCapable: manifest.offlineCapable,
        requiredChallengePrompt: manifest.requiredChallengePrompt,
        stepsJson: manifest.steps as unknown as object,
        rubricJson: manifest.rubricCriteria as unknown as object,
        isActive: manifest.isActive,
        publishedAt: manifest.publishedAt ? new Date(manifest.publishedAt) : null,
      },
      update: {},
    });
    return record.id;
  }

  async reconcileAttempt(input: {
    clientAttemptId: string;
    taskId: string;
    workerProfileId?: string;
    accountId?: string;
    skillClaimId?: string;
    challengeCode?: string;
    deviceId?: string;
    offlineCreatedAt?: string;
    evidenceAssets?: Array<{
      clientAssetId?: string;
      stepId?: string;
      mediaType: EvidenceMediaType;
      storageKey: string;
      sha256Hash: string;
      challengeCode?: string;
      mimeType: string;
      sizeBytes?: number;
      durationSec?: number;
      capturedAt?: string;
    }>;
  }): Promise<AssessmentAttemptDTO & { deduplicated: boolean }> {
    if (!input.clientAttemptId?.trim()) {
      throw new ValidationError('clientAttemptId is required for idempotent reconciliation');
    }

    const manifest = await this.getTaskById(input.taskId);
    if (!manifest) {
      throw new NotFoundError('KaushalTaskManifest', input.taskId);
    }

    const existing = await prisma.assessmentAttempt.findUnique({
      where: { clientAttemptId: input.clientAttemptId },
      include: {
        evidenceAssets: true,
        aiObservations: true,
        assessorDecisions: { orderBy: { decidedAt: 'desc' } },
      },
    });

    if (existing) {
      if (input.workerProfileId && existing.workerProfileId !== input.workerProfileId) {
        throw new ForbiddenError('Cross-worker attempt reconciliation is forbidden');
      }

      if (input.evidenceAssets && input.evidenceAssets.length > 0) {
        const existingClientAssetIds = new Set(
          existing.evidenceAssets.map((a) => a.clientAssetId).filter(Boolean)
        );
        for (const asset of input.evidenceAssets) {
          if (asset.clientAssetId && existingClientAssetIds.has(asset.clientAssetId)) {
            continue;
          }
          await prisma.evidenceAsset.create({
            data: {
              attemptId: existing.id,
              clientAssetId: asset.clientAssetId ?? null,
              stepId: asset.stepId ?? null,
              mediaType: asset.mediaType,
              storageKey: asset.storageKey,
              sha256Hash: asset.sha256Hash,
              challengeCode: asset.challengeCode ?? existing.challengeCode,
              mimeType: asset.mimeType,
              sizeBytes: asset.sizeBytes ?? null,
              durationSec: asset.durationSec ?? null,
              syncState: 'PENDING_UPLOAD',
              capturedAt: asset.capturedAt ? new Date(asset.capturedAt) : null,
            },
          });
        }
      }

      const refreshed = await prisma.assessmentAttempt.findUnique({
        where: { id: existing.id },
        include: {
          evidenceAssets: true,
          aiObservations: true,
          assessorDecisions: { orderBy: { decidedAt: 'desc' } },
        },
      });

      return {
        ...toAttemptDTO(refreshed ?? existing),
        deduplicated: true,
      };
    }

    const workerProfile = await this.getOrCreateWorkerProfile({
      workerProfileId: input.workerProfileId,
      accountId: input.accountId,
    });
    const taskManifestVersionId = await this.ensureTaskManifestVersion(manifest);
    const challengeCode = input.challengeCode?.trim() || generateChallengeCode();

    const created = await prisma.assessmentAttempt.create({
      data: {
        clientAttemptId: input.clientAttemptId,
        workerProfileId: workerProfile.id,
        skillClaimId: input.skillClaimId ?? null,
        taskManifestVersionId,
        tradeCode: manifest.tradeCode,
        skillCode: manifest.skillCode,
        status: 'IN_PROGRESS',
        challengeCode,
        deviceId: input.deviceId ?? null,
        offlineCreatedAt: input.offlineCreatedAt ? new Date(input.offlineCreatedAt) : new Date(),
      },
      include: {
        evidenceAssets: true,
        aiObservations: true,
        assessorDecisions: true,
      },
    });

    if (input.evidenceAssets && input.evidenceAssets.length > 0) {
      for (const asset of input.evidenceAssets) {
        await prisma.evidenceAsset.create({
          data: {
            attemptId: created.id,
            clientAssetId: asset.clientAssetId ?? null,
            stepId: asset.stepId ?? null,
            mediaType: asset.mediaType,
            storageKey: asset.storageKey,
            sha256Hash: asset.sha256Hash,
            challengeCode: asset.challengeCode ?? challengeCode,
            mimeType: asset.mimeType,
            sizeBytes: asset.sizeBytes ?? null,
            durationSec: asset.durationSec ?? null,
            syncState: 'PENDING_UPLOAD',
            capturedAt: asset.capturedAt ? new Date(asset.capturedAt) : null,
          },
        });
      }

      const withAssets = await prisma.assessmentAttempt.findUnique({
        where: { id: created.id },
        include: {
          evidenceAssets: true,
          aiObservations: true,
          assessorDecisions: true,
        },
      });
      if (withAssets) {
        return {
          ...toAttemptDTO(withAssets),
          deduplicated: false,
        };
      }
    }

    return {
      ...toAttemptDTO(created),
      deduplicated: false,
    };
  }

  async createEvidenceUploadUrl(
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
  ): Promise<{
    asset: EvidenceAssetDTO;
    uploadUrl: string;
    bucket: string;
    storageKey: string;
    expiresAt: string;
    provider: 'SUPABASE_STORAGE' | 'LOCAL_DEMO_FALLBACK';
  }> {
    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: { evidenceAssets: true },
    });
    if (!attempt) {
      throw new NotFoundError('AssessmentAttempt', attemptId);
    }

    let assetRecord = input.clientAssetId
      ? await prisma.evidenceAsset.findUnique({ where: { clientAssetId: input.clientAssetId } })
      : null;

    if (assetRecord && assetRecord.attemptId !== attemptId) {
      throw new ForbiddenError('Evidence asset belongs to a different attempt');
    }

    if (!assetRecord) {
      const ext = inferExtensionFromMime(input.mimeType, input.mediaType);
      const uniqueSuffix = crypto.randomUUID();
      const storageKey = `attempts/${attemptId}/${input.stepId || 'general'}-${uniqueSuffix}.${ext}`;

      assetRecord = await prisma.evidenceAsset.create({
        data: {
          attemptId,
          clientAssetId: input.clientAssetId ?? null,
          stepId: input.stepId ?? null,
          mediaType: input.mediaType,
          storageKey,
          sha256Hash: input.sha256Hash,
          challengeCode: input.challengeCode ?? attempt.challengeCode,
          mimeType: input.mimeType,
          sizeBytes: input.sizeBytes ?? null,
          durationSec: input.durationSec ?? null,
          syncState: 'PENDING_UPLOAD',
          capturedAt: input.capturedAt ? new Date(input.capturedAt) : null,
        },
      });
    }

    const signed = await kaushalStorageService.createSignedUploadUrl({
      storageKey: assetRecord.storageKey,
      mimeType: assetRecord.mimeType,
    });

    return {
      asset: toEvidenceAssetDTO(assetRecord),
      uploadUrl: signed.signedUrl,
      bucket: signed.bucket,
      storageKey: assetRecord.storageKey,
      expiresAt: signed.expiresAt,
      provider: signed.provider,
    };
  }

  async submitAttemptForReview(
    attemptId: string,
    input?: {
      uploadedAssetIds?: string[];
      workerNotes?: string;
    }
  ): Promise<{
    attempt: AssessmentAttemptDTO;
    job: { id: string; jobType: string; status: string };
    aiObservation: AIObservationDTO;
  }> {
    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        evidenceAssets: true,
        taskManifestVersion: true,
      },
    });
    if (!attempt) {
      throw new NotFoundError('AssessmentAttempt', attemptId);
    }

    const uploadedAssetIds = new Set(input?.uploadedAssetIds ?? []);
    const now = new Date();
    for (const asset of attempt.evidenceAssets) {
      if (
        asset.syncState === 'PENDING_UPLOAD' &&
        (uploadedAssetIds.size === 0 || uploadedAssetIds.has(asset.id))
      ) {
        await prisma.evidenceAsset.update({
          where: { id: asset.id },
          data: { syncState: 'UPLOADED', uploadedAt: now },
        });
      }
    }

    const manifest =
      (await this.getTaskById(attempt.taskManifestVersion.taskCode)) ??
      (await this.getTaskById(attempt.skillCode));

    const refreshedAssets = await prisma.evidenceAsset.findMany({
      where: { attemptId },
    });

    const idempotencyKey = `kaushal-ai-prescreen:${attemptId}`;
    let job = await prisma.kaushalJob.findUnique({
      where: { idempotencyKey },
    });

    if (!job) {
      job = await prisma.kaushalJob.create({
        data: {
          jobType: 'AI_EVIDENCE_PRE_SCREEN',
          idempotencyKey,
          payloadJson: {
            attemptId,
            taskCode: attempt.taskManifestVersion.taskCode,
            assetIds: refreshedAssets.map((a) => a.id),
            workerNotes: input?.workerNotes ?? null,
          },
          status: 'COMPLETED',
          attempts: 1,
          completedAt: now,
        },
      });
    }

    const coveredSteps = new Set(
      refreshedAssets.map((a) => a.stepId).filter((s): s is string => Boolean(s))
    );
    const challengeMatched = refreshedAssets.some(
      (a) => a.challengeCode === attempt.challengeCode
    );

    const criterionSignals: CriterionSignal[] = (manifest?.rubricCriteria ?? []).map((criterion) => {
      const hasAnyStepEvidence = criterion.evidenceStepIds.some((stepId) =>
        coveredSteps.has(stepId)
      );
      if (!hasAnyStepEvidence) {
        return {
          criterionId: criterion.criterionId,
          status: 'UNCLEAR',
          confidence: 0.25,
          rationale:
            'No uploaded evidence mapped to this rubric step yet; human assessor must verify directly.',
        };
      }
      return {
        criterionId: criterion.criterionId,
        status: 'UNCLEAR',
        confidence: criterion.isCriticalSafetyCheck ? 0.45 : 0.55,
        rationale:
          'Evidence media uploaded; automated pre-screen cannot verify terminal torque, zero-volt meter reading, or live polarity — deferred to human Trade Assessor.',
      };
    });

    const qualityFlags: string[] = [];
    if (refreshedAssets.length === 0) {
      qualityFlags.push('NO_EVIDENCE_ASSETS_UPLOADED');
    }
    if (!challengeMatched) {
      qualityFlags.push('CHALLENGE_CODE_UNCONFIRMED_IN_METADATA');
    }
    qualityFlags.push('HUMAN_ASSESSOR_VERIFICATION_REQUIRED');

    const safetyFlags: string[] = [
      'CONFIRM_DEENERGISED_BOARD_0V_BEFORE_ASSESSMENT',
    ];

    const aiConfig = stemLensService.getAiProviderConfig();
    const observation = await prisma.aIObservation.create({
      data: {
        attemptId,
        evidenceAssetId: refreshedAssets[0]?.id ?? null,
        modelName: aiConfig.chatModel || 'kaushal-prescreen-heuristic-v1',
        promptVersion: 'kaushal-prescreen-v1',
        status: 'COMPLETED',
        challengeCodeMatched: challengeMatched,
        qualityFlags,
        safetyFlags,
        criterionSignals: criterionSignals as unknown as object,
        summary:
          'Pre-screen complete with explicit uncertainty: uploaded artifacts require human Trade Assessor inspection for zero-volt isolation, challenge card legibility, and circuit continuity before any PASS decision.',
        confidenceScore: refreshedAssets.length > 0 ? 0.52 : 0.2,
      },
    });

    const updatedAttempt = await prisma.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        status: 'PENDING_ASSESSOR',
        submittedAt: attempt.submittedAt ?? now,
      },
      include: {
        evidenceAssets: true,
        aiObservations: true,
        assessorDecisions: { orderBy: { decidedAt: 'desc' } },
      },
    });

    if (attempt.skillClaimId) {
      const claim = await prisma.skillClaim.findUnique({ where: { id: attempt.skillClaimId } });
      if (claim && PROVENANCE_RANK[claim.provenanceState as ProvenanceState] < PROVENANCE_RANK.AI_ASSISTED_REVIEW) {
        await prisma.skillClaim.update({
          where: { id: claim.id },
          data: {
            provenanceState: 'AI_ASSISTED_REVIEW',
            latestAttemptId: attempt.id,
          },
        });
      }
    }

    return {
      attempt: toAttemptDTO(updatedAttempt),
      job: {
        id: job.id,
        jobType: job.jobType,
        status: job.status,
      },
      aiObservation: toAIObservationDTO(observation),
    };
  }

  // ============================================================================
  // WORK LENS (TASK-SCOPED GUIDANCE, NEVER PASS/FAIL)
  // ============================================================================

  async guideWorkLens(input: WorkLensGuideInput): Promise<WorkLensGuideResult> {
    const manifest = await this.getTaskById(input.taskId);
    if (!manifest) {
      throw new NotFoundError('KaushalTaskManifest', input.taskId);
    }

    const activeStep = input.stepId
      ? manifest.steps.find((s) => s.stepId === input.stepId)
      : manifest.steps[0];

    const safetyReminders = [
      ...manifest.safetyRequirements,
      ...(activeStep?.safetyNotes ?? []),
    ].slice(0, 5);

    const disclaimer =
      'Work Lens offers step-by-step safety and wiring guidance only. It never issues pass/fail grades or certification verdicts.';

    const aiConfig = stemLensService.getAiProviderConfig();
    if (aiConfig.apiKey && aiConfig.chatModel) {
      try {
        const systemPrompt = [
          `You are GaonLab Kaushal Work Lens assisting an adult trainee on task "${manifest.title}" (${manifest.trade}).`,
          `Safety mandate: ${manifest.safetyRequirements.join(' ')}`,
          activeStep
            ? `Current step (${activeStep.stepOrder}): ${activeStep.title} — ${activeStep.instruction}`
            : '',
          'STRICT RULE: Provide clear practical guidance in plain language, prioritize de-energised safety checks, and NEVER output pass, fail, approved, rejected, or certification verdicts.',
        ]
          .filter(Boolean)
          .join('\n');

        const userContent = input.imageBase64
          ? [
              { type: 'text', text: input.question },
              {
                type: 'image_url',
                image_url: {
                  url: input.imageBase64.startsWith('data:')
                    ? input.imageBase64
                    : `data:${input.imageMimeType || 'image/jpeg'};base64,${input.imageBase64}`,
                },
              },
            ]
          : input.question;

        const response = await fetch(`${aiConfig.apiBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${aiConfig.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: aiConfig.chatModel,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userContent },
            ],
            temperature: 0.3,
          }),
        });

        if (response.ok) {
          const payload = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            model?: string;
          };
          const rawAnswer = payload.choices?.[0]?.message?.content?.trim();
          if (rawAnswer) {
            return {
              taskId: manifest.id,
              stepId: activeStep?.stepId,
              guidance: sanitizeWorkLensGuidance(rawAnswer),
              safetyReminders,
              model: payload.model || aiConfig.chatModel,
              usedFallback: false,
              canIssueVerdict: false,
              assessmentDisclaimer: disclaimer,
              timestamp: new Date().toISOString(),
            };
          }
        }
      } catch (err: unknown) {
        logger.warn(
          `[KaushalService] Work Lens AI call failed; using deterministic task guidance: ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }

    const stepSummary = activeStep
      ? `Focus on Step ${activeStep.stepOrder} (${activeStep.title}): ${activeStep.instruction}`
      : manifest.summary;

    const fallbackGuidance = sanitizeWorkLensGuidance(
      `Task guidance for ${manifest.title}: First verify the training board is completely de-energised (0 V across input terminals). ${stepSummary} Keep your handwritten challenge code card visible if capturing ${activeStep?.requiredEvidenceType ?? 'evidence'} for assessor review.`
    );

    return {
      taskId: manifest.id,
      stepId: activeStep?.stepId,
      guidance: fallbackGuidance,
      safetyReminders,
      model: aiConfig.chatModel || 'kaushal-task-guide-fallback',
      usedFallback: true,
      canIssueVerdict: false,
      assessmentDisclaimer: disclaimer,
      timestamp: new Date().toISOString(),
    };
  }

  // ============================================================================
  // ASSESSOR QUEUE & VERIFICATION DECISIONS
  // ============================================================================

  async getAssessorQueue(filters?: {
    tradeCode?: string;
    status?: AssessmentAttemptStatus;
  }): Promise<
    Array<{
      attempt: AssessmentAttemptDTO;
      workerDisplayName: string;
      workerLocation: { district: string; town: string };
      taskTitle: string;
      evidenceSignedUrls: Array<{ assetId: string; stepId?: string; mediaType: string; playbackUrl: string }>;
    }>
  > {
    const allowedStatuses: AssessmentAttemptStatus[] = filters?.status
      ? [filters.status]
      : ['PENDING_ASSESSOR', 'AI_REVIEWED', 'EVIDENCE_UPLOADED', 'SUBMITTED_OFFLINE'];

    const rows = await prisma.assessmentAttempt.findMany({
      where: {
        status: { in: allowedStatuses },
        ...(filters?.tradeCode ? { tradeCode: filters.tradeCode } : {}),
      },
      include: {
        workerProfile: true,
        taskManifestVersion: true,
        evidenceAssets: true,
        aiObservations: true,
        assessorDecisions: { orderBy: { decidedAt: 'desc' } },
      },
      orderBy: { submittedAt: 'asc' },
    });

    return Promise.all(
      rows.map(async (row) => {
        const evidenceSignedUrls = await Promise.all(
          row.evidenceAssets.map(async (asset) => {
            const signed = await kaushalStorageService.createSignedPlaybackUrl({
              storageKey: asset.storageKey,
            });
            return {
              assetId: asset.id,
              stepId: asset.stepId ?? undefined,
              mediaType: asset.mediaType,
              playbackUrl: signed.signedUrl,
            };
          })
        );

        return {
          attempt: toAttemptDTO(row),
          workerDisplayName: row.workerProfile.displayName,
          workerLocation: {
            district: row.workerProfile.district,
            town: row.workerProfile.town,
          },
          taskTitle: row.taskManifestVersion.title,
          evidenceSignedUrls,
        };
      })
    );
  }

  async getAttemptForReview(attemptId: string): Promise<{
    attempt: AssessmentAttemptDTO;
    workerProfile: SharedWorkerSummaryDTO;
    taskManifest: KaushalTaskManifest | null;
    evidenceSignedUrls: Array<{ assetId: string; stepId?: string; mediaType: string; playbackUrl: string }>;
  }> {
    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        workerProfile: true,
        taskManifestVersion: true,
        evidenceAssets: true,
        aiObservations: true,
        assessorDecisions: { orderBy: { decidedAt: 'desc' } },
      },
    });
    if (!attempt) {
      throw new NotFoundError('AssessmentAttempt', attemptId);
    }

    const taskManifest = await this.getTaskById(attempt.taskManifestVersion.taskCode);
    const evidenceSignedUrls = await Promise.all(
      attempt.evidenceAssets.map(async (asset) => {
        const signed = await kaushalStorageService.createSignedPlaybackUrl({
          storageKey: asset.storageKey,
        });
        return {
          assetId: asset.id,
          stepId: asset.stepId ?? undefined,
          mediaType: asset.mediaType,
          playbackUrl: signed.signedUrl,
        };
      })
    );

    return {
      attempt: toAttemptDTO(attempt),
      workerProfile: {
        id: attempt.workerProfile.id,
        displayName: attempt.workerProfile.displayName,
        preferredLanguage: asLanguage(attempt.workerProfile.preferredLanguage),
        district: attempt.workerProfile.district,
        town: attempt.workerProfile.town,
        availabilityStatus: attempt.workerProfile.availabilityStatus as WorkerAvailabilityStatus,
      },
      taskManifest,
      evidenceSignedUrls,
    };
  }

  async recordAssessorDecision(
    attemptId: string,
    input: {
      assessorAccountId?: string;
      outcome: AssessorOutcome;
      rubricEvaluations: AssessorCriterionEvaluation[];
      rationale: string;
      improvementGuidance?: string;
      challengeVerified: boolean;
    }
  ): Promise<{
    decision: AssessorDecisionDTO;
    credential?: PortableCredentialDTO;
  }> {
    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        workerProfile: true,
        taskManifestVersion: true,
      },
    });
    if (!attempt) {
      throw new NotFoundError('AssessmentAttempt', attemptId);
    }

    const manifest = await this.getTaskById(attempt.taskManifestVersion.taskCode);
    if (input.outcome === 'PASS') {
      if (!input.challengeVerified) {
        throw new ValidationError('Cannot issue PASS decision without verifying session challenge code');
      }

      const criticalIds = new Set(
        (manifest?.rubricCriteria ?? [])
          .filter((c) => c.isCriticalSafetyCheck)
          .map((c) => c.criterionId)
      );
      const failedCritical = input.rubricEvaluations.find(
        (ev) => criticalIds.has(ev.criterionId) && ev.met === false
      );
      if (failedCritical) {
        throw new ValidationError(
          `Cannot issue PASS decision when critical safety criterion '${failedCritical.criterionId}' is not met`
        );
      }
    }

    const assessorAccountId = input.assessorAccountId?.trim() || 'kaushal-demo-assessor';
    await this.ensureAccount(assessorAccountId, 'TRADE_ASSESSOR');

    const now = new Date();
    const decision = await prisma.assessorDecision.create({
      data: {
        attemptId,
        assessorAccountId,
        outcome: input.outcome,
        rubricEvaluations: input.rubricEvaluations as unknown as object,
        rationale: input.rationale,
        improvementGuidance: input.improvementGuidance ?? null,
        challengeVerified: input.challengeVerified,
        decidedAt: now,
      },
    });

    await prisma.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        status: 'ASSESSED',
        assessedAt: now,
      },
    });

    if (input.outcome !== 'PASS') {
      return { decision: toAssessorDecisionDTO(decision) };
    }

    const tradeName = manifest?.tradeName || manifest?.trade || attempt.tradeCode;
    const skillTitle = manifest?.skillTitle || attempt.taskManifestVersion.title;
    const credentialCode = generateCredentialCode(attempt.tradeCode);

    const signed = kaushalCredentialsService.signCredential({
      credentialCode,
      workerProfileId: attempt.workerProfileId,
      workerDisplayName: attempt.workerProfile.displayName,
      tradeCode: attempt.tradeCode,
      tradeName,
      skillCode: attempt.skillCode,
      skillTitle,
      provenanceState: 'ASSESSOR_VERIFIED',
      assessorDecisionId: decision.id,
      attemptId,
      issuedAt: now.toISOString(),
    });

    const credential = await prisma.credentialRecord.create({
      data: {
        credentialCode,
        workerProfileId: attempt.workerProfileId,
        skillClaimId: attempt.skillClaimId ?? null,
        attemptId,
        tradeCode: attempt.tradeCode,
        tradeName,
        skillCode: attempt.skillCode,
        skillTitle,
        provenanceState: 'ASSESSOR_VERIFIED',
        status: 'ACTIVE',
        issuerAccountId: assessorAccountId,
        assessorDecisionId: decision.id,
        payloadJson: signed.payload as unknown as object,
        payloadHash: signed.payloadHash,
        signature: signed.signature,
        issuedAt: now,
      },
      include: { workerProfile: true },
    });

    await prisma.skillClaim.upsert({
      where: {
        workerProfileId_tradeCode_skillCode: {
          workerProfileId: attempt.workerProfileId,
          tradeCode: attempt.tradeCode,
          skillCode: attempt.skillCode,
        },
      },
      create: {
        workerProfileId: attempt.workerProfileId,
        tradeCode: attempt.tradeCode,
        tradeName,
        skillCode: attempt.skillCode,
        skillTitle,
        provenanceState: 'ASSESSOR_VERIFIED',
        latestAttemptId: attemptId,
        verifiedCredentialId: credential.id,
      },
      update: {
        provenanceState: 'ASSESSOR_VERIFIED',
        latestAttemptId: attemptId,
        verifiedCredentialId: credential.id,
      },
    });

    await prisma.evidenceAsset.updateMany({
      where: { attemptId },
      data: { syncState: 'VERIFIED' },
    });

    return {
      decision: toAssessorDecisionDTO(decision),
      credential: toCredentialDTO(credential),
    };
  }

  // ============================================================================
  // CREDENTIAL VERIFIER & SHARE GRANTS
  // ============================================================================

  async verifyCredentialById(idOrCode: string): Promise<KaushalCredentialVerificationResult> {
    const record = await prisma.credentialRecord.findFirst({
      where: {
        OR: [{ id: idOrCode }, { credentialCode: idOrCode }],
      },
      include: { workerProfile: true },
    });

    if (!record) {
      return {
        found: false,
        isValid: false,
        credentialCode: idOrCode,
        signatureVerified: false,
        verifiedAt: new Date().toISOString(),
        failureReason: `Credential '${idOrCode}' not found`,
      };
    }

    return kaushalCredentialsService.verifyCredential({
      credentialCode: record.credentialCode,
      payload: record.payloadJson,
      payloadHash: record.payloadHash,
      signature: record.signature,
      status: record.status as CredentialStatus,
      expiresAt: record.expiresAt,
      revokedAt: record.revokedAt,
      revocationReason: record.revocationReason,
    });
  }

  async createShareGrant(
    workerProfileId: string,
    input: {
      employerAccountId: string;
      jobPostingId?: string;
      grantedScopes?: ShareGrantScope[];
      credentialIds?: string[];
      shareAcademicPerformance?: boolean;
      expiresAt?: string;
    }
  ): Promise<KaushalShareGrantDTO> {
    const [worker, employer] = await Promise.all([
      prisma.adultWorkerProfile.findUnique({ where: { id: workerProfileId } }),
      prisma.employerAccount.findUnique({ where: { id: input.employerAccountId } }),
    ]);

    if (!worker) throw new NotFoundError('AdultWorkerProfile', workerProfileId);
    if (!employer) throw new NotFoundError('EmployerAccount', input.employerAccountId);

    const baseScopes: ShareGrantScope[] = input.grantedScopes?.length
      ? input.grantedScopes
      : ['PROFILE_SUMMARY', 'VERIFIED_CREDENTIALS'];
    const persistedScopes: string[] = Array.from(new Set(baseScopes));
    if (input.shareAcademicPerformance === true && !persistedScopes.includes('ACADEMIC_PERFORMANCE')) {
      persistedScopes.push('ACADEMIC_PERFORMANCE');
    }

    const grant = await prisma.shareGrant.create({
      data: {
        workerProfileId,
        employerAccountId: input.employerAccountId,
        jobPostingId: input.jobPostingId ?? null,
        grantedScopes: persistedScopes,
        credentialIds: input.credentialIds ?? [],
        status: 'ACTIVE',
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });

    return toShareGrantDTO({
      ...grant,
      shareAcademicPerformance: Boolean(input.shareAcademicPerformance),
    });
  }

  // ============================================================================
  // EMPLOYER, JOBS, EXPLAINABLE MATCHING & APPLICATION PACKETS
  // ============================================================================

  async createOrGetEmployer(input: {
    accountId?: string;
    organizationName?: string;
    contactName?: string;
    businessType?: string;
    district?: string;
    town?: string;
    approxLat?: number;
    approxLng?: number;
  }): Promise<EmployerAccountDTO> {
    const accountId = input.accountId?.trim() || 'kaushal-demo-employer';
    const existing = await prisma.employerAccount.findUnique({ where: { accountId } });
    if (existing) {
      return toEmployerDTO(existing);
    }

    await this.ensureAccount(accountId, 'EMPLOYER');

    const created = await prisma.employerAccount.create({
      data: {
        accountId,
        organizationName: input.organizationName?.trim() || 'Mandya Rural Electrical Works',
        contactName: input.contactName?.trim() || 'Hiring Supervisor',
        businessType: input.businessType?.trim() || 'Electrical Contractor',
        district: input.district?.trim() || 'Mandya',
        town: input.town?.trim() || 'Maddur',
        approxLat: input.approxLat ?? null,
        approxLng: input.approxLng ?? null,
        verificationStatus: 'UNVERIFIED',
      },
    });

    return toEmployerDTO(created);
  }

  parseJobFromText(input: {
    text: string;
    district?: string;
    town?: string;
    preferredLanguage?: SupportedLanguage;
  }): ParsedJobDraftDTO {
    return parseJobDescriptionText(input);
  }

  async createJob(input: {
    employerAccountId?: string;
    accountId?: string;
    title: string;
    description: string;
    tradeCode: string;
    requiredSkillCodes: string[];
    minimumProvenance?: ProvenanceState;
    district: string;
    town: string;
    approxLat?: number;
    approxLng?: number;
    compensationMinInr?: number;
    compensationMaxInr?: number;
    compensationUnit?: CompensationUnit;
    openingsCount?: number;
    preferredLanguage?: SupportedLanguage;
    status?: JobPostingStatus;
  }): Promise<JobPostingDTO> {
    let employerAccountId = input.employerAccountId;
    if (!employerAccountId) {
      const employer = await this.createOrGetEmployer({
        accountId: input.accountId,
        district: input.district,
        town: input.town,
      });
      employerAccountId = employer.id;
    } else {
      const employer = await prisma.employerAccount.findUnique({ where: { id: employerAccountId } });
      if (!employer) throw new NotFoundError('EmployerAccount', employerAccountId);
    }

    const created = await prisma.jobPosting.create({
      data: {
        employerAccountId,
        title: input.title,
        description: input.description,
        tradeCode: input.tradeCode,
        requiredSkillCodes: input.requiredSkillCodes,
        minimumProvenance: input.minimumProvenance ?? 'ASSESSOR_VERIFIED',
        district: input.district,
        town: input.town,
        approxLat: input.approxLat ?? null,
        approxLng: input.approxLng ?? null,
        compensationMinInr: input.compensationMinInr ?? null,
        compensationMaxInr: input.compensationMaxInr ?? null,
        compensationUnit: input.compensationUnit ?? null,
        openingsCount: input.openingsCount ?? 1,
        preferredLanguage: input.preferredLanguage ?? 'en',
        status: input.status ?? 'OPEN',
      },
    });

    return toJobPostingDTO(created);
  }

  async confirmJob(
    jobId: string,
    overrides?: Partial<{
      title: string;
      description: string;
      requiredSkillCodes: string[];
      minimumProvenance: ProvenanceState;
      district: string;
      town: string;
      openingsCount: number;
    }>
  ): Promise<JobPostingDTO> {
    const existing = await prisma.jobPosting.findUnique({ where: { id: jobId } });
    if (!existing) throw new NotFoundError('JobPosting', jobId);

    const updated = await prisma.jobPosting.update({
      where: { id: jobId },
      data: {
        title: overrides?.title ?? existing.title,
        description: overrides?.description ?? existing.description,
        requiredSkillCodes: overrides?.requiredSkillCodes ?? (existing.requiredSkillCodes as object),
        minimumProvenance: overrides?.minimumProvenance ?? existing.minimumProvenance,
        district: overrides?.district ?? existing.district,
        town: overrides?.town ?? existing.town,
        openingsCount: overrides?.openingsCount ?? existing.openingsCount,
        status: 'OPEN',
      },
    });

    return toJobPostingDTO(updated);
  }

  async listJobs(filters?: {
    tradeCode?: string;
    district?: string;
    status?: JobPostingStatus;
  }): Promise<JobPostingDTO[]> {
    const rows = await prisma.jobPosting.findMany({
      where: {
        ...(filters?.tradeCode ? { tradeCode: filters.tradeCode } : {}),
        ...(filters?.district ? { district: filters.district } : {}),
        status: filters?.status ?? 'OPEN',
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map(toJobPostingDTO);
  }

  /**
   * Computes explainable job matches strictly over AdultWorkerProfile, SkillClaim, and CredentialRecord.
   * ISOLATION BOUNDARY: Never queries prisma.learnerProfile or prisma.guardianLink.
   */
  async getJobMatches(
    jobId: string,
    options?: {
      preferredSkillCodes?: string[];
      workerProfileId?: string;
    }
  ): Promise<WorkerJobMatchDTO[]> {
    const job = await prisma.jobPosting.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundError('JobPosting', jobId);

    const workers = await prisma.adultWorkerProfile.findMany({
      where: options?.workerProfileId ? { id: options.workerProfileId } : undefined,
      include: {
        skillClaims: true,
        credentials: { where: { status: 'ACTIVE' } },
      },
    });

    const jobDto = toJobPostingDTO(job);
    const preferredFromJob = Array.isArray((job as { preferredSkillCodes?: unknown }).preferredSkillCodes)
      ? asStringArray((job as { preferredSkillCodes?: unknown }).preferredSkillCodes)
      : [];
    const preferredSkillCodes = options?.preferredSkillCodes ?? preferredFromJob;

    const matches: WorkerJobMatchDTO[] = workers.map((worker) => {
      const matchExplanation = computeJobMatch({
        job: {
          tradeCode: jobDto.tradeCode,
          requiredSkillCodes: jobDto.requiredSkillCodes,
          preferredSkillCodes,
          minimumProvenance: jobDto.minimumProvenance,
          district: jobDto.district,
          town: jobDto.town,
          approxLat: jobDto.approxLat,
          approxLng: jobDto.approxLng,
        },
        worker: {
          district: worker.district,
          town: worker.town,
          approxLat: worker.approxLat,
          approxLng: worker.approxLng,
          availabilityStatus: worker.availabilityStatus as WorkerAvailabilityStatus,
        },
        claims: worker.skillClaims.map((c) => ({
          skillCode: c.skillCode,
          skillTitle: c.skillTitle,
          provenanceState: c.provenanceState as ProvenanceState,
        })),
        credentials: worker.credentials.map((c) => ({
          skillCode: c.skillCode,
          skillTitle: c.skillTitle,
          provenanceState: c.provenanceState as ProvenanceState,
          status: c.status as CredentialStatus,
        })),
      });

      return {
        workerProfile: {
          id: worker.id,
          displayName: worker.displayName,
          preferredLanguage: asLanguage(worker.preferredLanguage),
          district: worker.district,
          town: worker.town,
          availabilityStatus: worker.availabilityStatus as WorkerAvailabilityStatus,
          approxLat: worker.approxLat ?? undefined,
          approxLng: worker.approxLng ?? undefined,
        },
        matchScore: matchExplanation.overallScore,
        matchExplanation,
      };
    });

    return matches.sort((a, b) => b.matchScore - a.matchScore);
  }

  async applyToJob(
    jobId: string,
    input: {
      workerProfileId: string;
      coverNote?: string;
      grantedScopes?: ShareGrantScope[];
      credentialIds?: string[];
      shareAcademicPerformance?: boolean;
    }
  ): Promise<{
    application: JobApplicationDTO;
    shareGrant: KaushalShareGrantDTO;
  }> {
    const job = await prisma.jobPosting.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundError('JobPosting', jobId);
    if (job.status !== 'OPEN') {
      throw new ConflictError(`Job '${jobId}' is not open for applications (status: ${job.status})`);
    }

    const worker = await prisma.adultWorkerProfile.findUnique({
      where: { id: input.workerProfileId },
      include: {
        skillClaims: true,
        credentials: { where: { status: 'ACTIVE' } },
      },
    });
    if (!worker) throw new NotFoundError('AdultWorkerProfile', input.workerProfileId);

    const existingApp = await prisma.jobApplication.findUnique({
      where: {
        jobPostingId_workerProfileId: {
          jobPostingId: jobId,
          workerProfileId: input.workerProfileId,
        },
      },
      include: { shareGrant: true },
    });

    if (existingApp && existingApp.shareGrant) {
      return {
        application: toJobApplicationDTO(existingApp),
        shareGrant: toShareGrantDTO(existingApp.shareGrant),
      };
    }

    const activeCredentialIds =
      input.credentialIds && input.credentialIds.length > 0
        ? input.credentialIds
        : worker.credentials.map((c) => c.id);

    const shareGrant = await this.createShareGrant(input.workerProfileId, {
      employerAccountId: job.employerAccountId,
      jobPostingId: job.id,
      grantedScopes: input.grantedScopes ?? [
        'PROFILE_SUMMARY',
        'VERIFIED_CREDENTIALS',
        'EVIDENCE_PREVIEW',
      ],
      credentialIds: activeCredentialIds,
      shareAcademicPerformance: input.shareAcademicPerformance ?? false,
    });

    const matchExplanation = computeJobMatch({
      job: {
        tradeCode: job.tradeCode,
        requiredSkillCodes: asStringArray(job.requiredSkillCodes),
        minimumProvenance: job.minimumProvenance as ProvenanceState,
        district: job.district,
        town: job.town,
        approxLat: job.approxLat,
        approxLng: job.approxLng,
      },
      worker: {
        district: worker.district,
        town: worker.town,
        approxLat: worker.approxLat,
        approxLng: worker.approxLng,
        availabilityStatus: worker.availabilityStatus as WorkerAvailabilityStatus,
      },
      claims: worker.skillClaims.map((c) => ({
        skillCode: c.skillCode,
        skillTitle: c.skillTitle,
        provenanceState: c.provenanceState as ProvenanceState,
      })),
      credentials: worker.credentials.map((c) => ({
        skillCode: c.skillCode,
        skillTitle: c.skillTitle,
        provenanceState: c.provenanceState as ProvenanceState,
        status: c.status as CredentialStatus,
      })),
    });

    const application = await prisma.jobApplication.create({
      data: {
        jobPostingId: job.id,
        workerProfileId: input.workerProfileId,
        shareGrantId: shareGrant.id,
        status: 'APPLIED',
        coverNote: input.coverNote ?? null,
        matchScore: matchExplanation.overallScore,
        matchExplanationJson: matchExplanation as unknown as object,
      },
    });

    return {
      application: toJobApplicationDTO(application),
      shareGrant,
    };
  }

  /**
   * Returns consented applicant packets for an employer's job posting.
   * ISOLATION BOUNDARY: Never queries prisma.learnerProfile or prisma.guardianLink.
   * Omits academicPerformance unless worker's active ShareGrant explicitly authorizes it.
   */
  async getEmployerJobApplicants(
    jobId: string,
    employerAccountId?: string
  ): Promise<KaushalApplicantPacketDTO[]> {
    const job = await prisma.jobPosting.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundError('JobPosting', jobId);

    if (employerAccountId && job.employerAccountId !== employerAccountId) {
      throw new ForbiddenError('Employer does not own this job posting');
    }

    const applications = await prisma.jobApplication.findMany({
      where: { jobPostingId: jobId },
      include: {
        workerProfile: true,
        shareGrant: true,
      },
      orderBy: { appliedAt: 'desc' },
    });

    const packets: KaushalApplicantPacketDTO[] = [];

    for (const app of applications) {
      const grant = app.shareGrant;
      const isGrantActive = Boolean(
        grant &&
          grant.status === 'ACTIVE' &&
          (!grant.expiresAt || new Date(grant.expiresAt).getTime() > Date.now())
      );

      const rawScopes = isGrantActive ? asStringArray(grant?.grantedScopes) : [];
      const canSeeCredentials =
        isGrantActive &&
        (rawScopes.includes('VERIFIED_CREDENTIALS') || rawScopes.includes('FULL_PACKET'));
      const canSeeEvidence =
        isGrantActive &&
        (rawScopes.includes('EVIDENCE_PREVIEW') || rawScopes.includes('FULL_PACKET'));
      const canSeeAcademicPerformance = isGrantActive && hasAcademicPerformanceShare(grant);

      const [claims, credentials, attempts, learningRecords] = await Promise.all([
        prisma.skillClaim.findMany({ where: { workerProfileId: app.workerProfileId } }),
        canSeeCredentials
          ? prisma.credentialRecord.findMany({
              where: { workerProfileId: app.workerProfileId, status: 'ACTIVE' },
              include: { workerProfile: true },
            })
          : Promise.resolve([]),
        canSeeEvidence
          ? prisma.assessmentAttempt.findMany({
              where: { workerProfileId: app.workerProfileId },
              include: { evidenceAssets: true },
              orderBy: { createdAt: 'desc' },
            })
          : Promise.resolve([]),
        canSeeAcademicPerformance
          ? prisma.kaushalLearningRecord.findMany({
              where: { workerProfileId: app.workerProfileId },
              orderBy: { updatedAt: 'desc' },
            })
          : Promise.resolve([]),
      ]);

      const permittedCredIds = asStringArray(grant?.credentialIds);
      const filteredCredentials =
        permittedCredIds.length > 0
          ? credentials.filter((c) => permittedCredIds.includes(c.id))
          : credentials;

      const sharedCredentials = filteredCredentials.map(toCredentialDTO);
      const verifiedSkillProofs = filteredCredentials.map((cred) => {
        const verification = kaushalCredentialsService.verifyCredential({
          credentialCode: cred.credentialCode,
          payload: cred.payloadJson,
          payloadHash: cred.payloadHash,
          signature: cred.signature,
          status: cred.status as CredentialStatus,
          expiresAt: cred.expiresAt,
          revokedAt: cred.revokedAt,
          revocationReason: cred.revocationReason,
        });
        return {
          credentialId: cred.id,
          credentialCode: cred.credentialCode,
          skillCode: cred.skillCode,
          skillTitle: cred.skillTitle,
          provenanceState: cred.provenanceState as ProvenanceState,
          status: cred.status as CredentialStatus,
          signatureVerified: verification.signatureVerified && verification.isValid,
          issuedAt: toIso(cred.issuedAt),
        };
      });

      const sharedEvidenceSummaries: SharedEvidenceSummaryDTO[] = [];
      const sharedEvidenceWithUrls: SharedEvidenceWithSignedUrlDTO[] = [];
      const videoProofUrls: string[] = [];
      const videoProofs: EmployerVideoProofDTO[] = [];
      const claimEvidenceByClaimId = new Map<string, EvidenceAssetRow[]>();

      if (canSeeEvidence) {
        const claimIds = claims.map((c) => c.id);
        const claimIdSet = new Set(claimIds);
        const claimAssets =
          claimIds.length > 0
            ? (
                await prisma.evidenceAsset.findMany({
                  where: { skillClaimId: { in: claimIds } },
                  orderBy: { createdAt: 'desc' },
                })
              ).filter((a) => Boolean(a.skillClaimId && claimIdSet.has(a.skillClaimId)))
            : [];

        const dedupedAssets = new Map<string, EvidenceAssetRow>();
        for (const asset of attempts.flatMap((a) => a.evidenceAssets)) {
          dedupedAssets.set(asset.id, asset);
        }
        for (const asset of claimAssets) {
          dedupedAssets.set(asset.id, asset);
          if (asset.skillClaimId) {
            const list = claimEvidenceByClaimId.get(asset.skillClaimId) ?? [];
            list.push(asset);
            claimEvidenceByClaimId.set(asset.skillClaimId, list);
          }
        }

        for (const asset of dedupedAssets.values()) {
          const signed = await kaushalStorageService.createSignedPlaybackUrl({
            storageKey: asset.storageKey,
          });
          const captureSource = asCaptureSource(asset.captureSource);
          const verificationReport = asVerificationReport(asset.verificationReport);
          const summary: SharedEvidenceSummaryDTO = {
            id: asset.id,
            skillClaimId: asset.skillClaimId ?? undefined,
            mediaType: asset.mediaType as EvidenceMediaType,
            mimeType: asset.mimeType,
            durationSec: asset.durationSec ?? undefined,
            sha256Hash: asset.sha256Hash,
            syncState: asset.syncState as EvidenceSyncState,
            captureSource,
            verificationReport,
          };
          sharedEvidenceSummaries.push(summary);
          sharedEvidenceWithUrls.push({
            ...summary,
            stepId: asset.stepId ?? undefined,
            storageKey: asset.storageKey,
            playbackUrl: signed.signedUrl,
            playbackProvider: signed.provider,
          });
          if (asset.mediaType === 'VIDEO') {
            videoProofUrls.push(signed.signedUrl);
            videoProofs.push({
              assetId: asset.id,
              skillClaimId: asset.skillClaimId ?? undefined,
              attemptId: asset.attemptId ?? undefined,
              stepId: asset.stepId ?? undefined,
              playbackUrl: signed.signedUrl,
              playbackProvider: signed.provider,
              mimeType: asset.mimeType,
              durationSec: asset.durationSec ?? undefined,
              sha256Hash: asset.sha256Hash,
              syncState: asset.syncState as EvidenceSyncState,
              captureSource,
              verificationReport,
            });
          }
        }
      }

      const parsedStoredMatch = parseMatchExplanation(app.matchExplanationJson);
      const matchExplanation: KaushalMatchExplanationDTO =
        parsedStoredMatch ??
        computeJobMatch({
              job: {
                tradeCode: job.tradeCode,
                requiredSkillCodes: asStringArray(job.requiredSkillCodes),
                minimumProvenance: job.minimumProvenance as ProvenanceState,
                district: job.district,
                town: job.town,
                approxLat: job.approxLat,
                approxLng: job.approxLng,
              },
              worker: {
                district: app.workerProfile.district,
                town: app.workerProfile.town,
                approxLat: app.workerProfile.approxLat,
                approxLng: app.workerProfile.approxLng,
                availabilityStatus: app.workerProfile.availabilityStatus as WorkerAvailabilityStatus,
              },
              claims: claims.map((c) => ({
                skillCode: c.skillCode,
                skillTitle: c.skillTitle,
                provenanceState: c.provenanceState as ProvenanceState,
              })),
              credentials: filteredCredentials.map((c) => ({
                skillCode: c.skillCode,
                skillTitle: c.skillTitle,
                provenanceState: c.provenanceState as ProvenanceState,
                status: c.status as CredentialStatus,
              })),
            });

      const packet: KaushalApplicantPacketDTO = {
        application: toJobApplicationDTO(app),
        shareGrantId: grant?.id ?? '',
        workerSummary: {
          id: app.workerProfile.id,
          displayName: app.workerProfile.displayName,
          preferredLanguage: asLanguage(app.workerProfile.preferredLanguage),
          district: app.workerProfile.district,
          town: app.workerProfile.town,
          availabilityStatus: app.workerProfile.availabilityStatus as WorkerAvailabilityStatus,
        },
        sharedSkillClaims: isGrantActive
          ? claims.map((c) =>
              toSkillClaimDTO(c, canSeeEvidence ? claimEvidenceByClaimId.get(c.id) ?? [] : undefined)
            )
          : [],
        sharedCredentials,
        sharedEvidenceSummaries: canSeeEvidence ? sharedEvidenceSummaries : undefined,
        sharedEvidenceWithUrls: canSeeEvidence ? sharedEvidenceWithUrls : undefined,
        videoProofs: canSeeEvidence ? videoProofs : undefined,
        videoProofUrls,
        verifiedSkillProofs,
        matchExplanation,
      };

      if (canSeeAcademicPerformance) {
        const dtos = learningRecords.map(toLearningRecordDTO);
        const avg =
          dtos.length > 0
            ? Math.round(
                dtos.reduce((acc, item) => acc + item.completionPercent, 0) / dtos.length
              )
            : 0;
        const academicPerformance: AcademicPerformanceSummaryDTO = {
          records: dtos,
          completedModulesCount: dtos.filter((r) => r.status === 'COMPLETED').length,
          averageCompletionPercent: avg,
        };
        packet.academicPerformance = academicPerformance;
      }

      packets.push(packet);
    }

    return packets;
  }

  async updateApplicationStatus(
    applicationId: string,
    input: {
      status: JobApplicationStatus;
      employerAccountId?: string;
    }
  ): Promise<{
    application: JobApplicationDTO;
    workEngagement?: WorkEngagementRecordDTO;
  }> {
    const existing = await prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: { jobPosting: true, workEngagement: true },
    });
    if (!existing) throw new NotFoundError('JobApplication', applicationId);

    if (input.employerAccountId && existing.jobPosting.employerAccountId !== input.employerAccountId) {
      throw new ForbiddenError('Employer does not own this job application');
    }

    const updated = await prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status: input.status },
    });

    if (input.status !== 'HIRED') {
      return { application: toJobApplicationDTO(updated) };
    }

    const engagement =
      existing.workEngagement ??
      (await prisma.workEngagementRecord.create({
        data: {
          workerProfileId: existing.workerProfileId,
          employerAccountId: existing.jobPosting.employerAccountId,
          jobPostingId: existing.jobPostingId,
          jobApplicationId: existing.id,
          tradeCode: existing.jobPosting.tradeCode,
          skillCodesConfirmed: existing.jobPosting.requiredSkillCodes as object,
          status: 'ACTIVE',
        },
      }));

    return {
      application: toJobApplicationDTO(updated),
      workEngagement: toWorkEngagementDTO(engagement),
    };
  }

  async confirmWorkEngagement(
    engagementId: string,
    input: {
      actorType: 'EMPLOYER' | 'WORKER';
      actorAccountId?: string;
      skillCodesConfirmed?: string[];
      feedback?: string;
      rating?: number;
    }
  ): Promise<WorkEngagementRecordDTO> {
    const existing = await prisma.workEngagementRecord.findUnique({
      where: { id: engagementId },
    });
    if (!existing) throw new NotFoundError('WorkEngagementRecord', engagementId);

    const now = new Date();
    const nextEmployerConfirmedAt =
      input.actorType === 'EMPLOYER' ? now : existing.employerConfirmedAt;
    const nextWorkerConfirmedAt =
      input.actorType === 'WORKER' ? now : existing.workerConfirmedAt;

    const shouldComplete = Boolean(nextEmployerConfirmedAt && nextWorkerConfirmedAt) || input.actorType === 'EMPLOYER';
    const confirmedSkills = input.skillCodesConfirmed ?? asStringArray(existing.skillCodesConfirmed);

    const updated = await prisma.workEngagementRecord.update({
      where: { id: engagementId },
      data: {
        employerConfirmedAt: nextEmployerConfirmedAt,
        workerConfirmedAt: nextWorkerConfirmedAt,
        skillCodesConfirmed: confirmedSkills,
        employerFeedback: input.feedback ?? existing.employerFeedback,
        rating: input.rating ?? existing.rating,
        status: shouldComplete ? 'COMPLETED' : existing.status,
        completedAt: shouldComplete ? existing.completedAt ?? now : existing.completedAt,
      },
    });

    if (input.actorType === 'EMPLOYER' && confirmedSkills.length > 0) {
      for (const skillCode of confirmedSkills) {
        const claim = await prisma.skillClaim.findFirst({
          where: {
            workerProfileId: existing.workerProfileId,
            skillCode,
          },
        });
        if (
          claim &&
          PROVENANCE_RANK[claim.provenanceState as ProvenanceState] <
            PROVENANCE_RANK.ASSESSOR_VERIFIED
        ) {
          await prisma.skillClaim.update({
            where: { id: claim.id },
            data: { provenanceState: 'EMPLOYER_CONFIRMED' },
          });
        }
      }
    }

    return toWorkEngagementDTO(updated);
  }
}

export const kaushalService = new KaushalService();
