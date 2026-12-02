import type {
  AIObservationDTO,
  AdultWorkerProfileDTO,
  AssessmentAttemptDTO,
  AssessmentAttemptStatus,
  AssessorCriterionEvaluation,
  AssessorDecisionDTO,
  AssessorOutcome,
  CaptureChallengeDTO,
  CompensationUnit,
  CredentialStatus,
  CredentialVerificationResultDTO,
  EmployerAccountDTO,
  EmployerApplicantPacketDTO,
  EmployerVideoProofDTO,
  EvidenceAssetDTO,
  EvidenceMediaType,
  EvidenceSyncState,
  FeatureModuleManifest,
  JobApplicationDTO,
  JobApplicationStatus,
  JobPostingDTO,
  JobPostingStatus,
  LearningRecordDTO,
  LearningRecordStatus,
  MatchExplanationDTO,
  PortableCredentialDTO,
  ProvenanceState,
  RubricCriterion,
  ShareGrantDTO,
  ShareGrantScope,
  SharedEvidenceSummaryDTO,
  SharedWorkerSummaryDTO,
  SkillClaimDTO,
  SkillClaimType,
  SupportedLanguage,
  TaskManifestDTO,
  TaskStepDefinition,
  VideoCaptureSource,
  VideoGenuinenessVerdict,
  VideoVerificationReportDTO,
  VideoVerificationSignalDTO,
  WorkEngagementRecordDTO,
  WorkerAvailabilityStatus,
} from '@gaonlab/shared-types';

export type {
  AIObservationDTO,
  AdultWorkerProfileDTO,
  AssessmentAttemptDTO,
  AssessmentAttemptStatus,
  AssessorCriterionEvaluation,
  AssessorDecisionDTO,
  AssessorOutcome,
  CaptureChallengeDTO,
  CompensationUnit,
  CredentialStatus,
  CredentialVerificationResultDTO,
  EmployerAccountDTO,
  EmployerApplicantPacketDTO,
  EmployerVideoProofDTO,
  EvidenceAssetDTO,
  EvidenceMediaType,
  EvidenceSyncState,
  FeatureModuleManifest,
  JobApplicationDTO,
  JobApplicationStatus,
  JobPostingDTO,
  JobPostingStatus,
  LearningRecordDTO,
  LearningRecordStatus,
  MatchExplanationDTO,
  PortableCredentialDTO,
  ProvenanceState,
  RubricCriterion,
  ShareGrantDTO,
  ShareGrantScope,
  SharedEvidenceSummaryDTO,
  SharedWorkerSummaryDTO,
  SkillClaimDTO,
  SkillClaimType,
  SupportedLanguage,
  TaskManifestDTO,
  TaskStepDefinition,
  VideoCaptureSource,
  VideoGenuinenessVerdict,
  VideoVerificationReportDTO,
  VideoVerificationSignalDTO,
  WorkEngagementRecordDTO,
  WorkerAvailabilityStatus,
};

export type AssessmentMode = 'PRACTICAL' | 'ORAL' | 'HYBRID';

export interface RecommendedLearningModule {
  moduleCode: string;
  title: string;
  topicId?: string;
}

export interface KaushalTaskManifest extends TaskManifestDTO {
  trade: string;
  tradeName?: string;
  competencyId: string;
  skillTitle?: string;
  assessmentMode: AssessmentMode;
  safetyRequirements: string[];
  recommendedLearningModules?: RecommendedLearningModule[];
}

export interface KaushalSkillPassportDTO {
  workerProfile: AdultWorkerProfileDTO;
  selfClaims: SkillClaimDTO[];
  learningHistory: LearningRecordDTO[];
  attempts: AssessmentAttemptDTO[];
  verifiedCredentials: PortableCredentialDTO[];
  workHistory: WorkEngagementRecordDTO[];
}

export interface LearningTopicLink {
  skillCode: string;
  moduleCode: string;
  title: string;
  topicId?: string;
  route: string;
}

export interface KaushalMatchExplanationDTO extends MatchExplanationDTO {
  mandatoryMet?: string[];
  missingMandatory?: string[];
  preferredMatched?: string[];
  preferredMissing?: string[];
  selfClaimedOnly?: string[];
  learningTopicLinks?: LearningTopicLink[];
}

export interface WorkerJobMatchDTO {
  workerProfile: SharedWorkerSummaryDTO & {
    approxLat?: number;
    approxLng?: number;
  };
  matchScore: number;
  matchExplanation: KaushalMatchExplanationDTO;
}

export interface KaushalShareGrantDTO extends ShareGrantDTO {
  shareAcademicPerformance: boolean;
}

export interface SharedEvidenceWithSignedUrlDTO extends SharedEvidenceSummaryDTO {
  stepId?: string;
  storageKey: string;
  playbackUrl: string;
  playbackProvider: 'SUPABASE_STORAGE' | 'LOCAL_DEMO_FALLBACK';
}

export interface AcademicPerformanceSummaryDTO {
  records: LearningRecordDTO[];
  completedModulesCount: number;
  averageCompletionPercent: number;
}

export interface KaushalApplicantPacketDTO extends EmployerApplicantPacketDTO {
  videoProofUrls: string[];
  verifiedSkillProofs: Array<{
    credentialId: string;
    credentialCode: string;
    skillCode: string;
    skillTitle: string;
    provenanceState: ProvenanceState;
    status: CredentialStatus;
    signatureVerified: boolean;
    issuedAt: string;
  }>;
  sharedEvidenceWithUrls?: SharedEvidenceWithSignedUrlDTO[];
  academicPerformance?: AcademicPerformanceSummaryDTO;
}

export interface WorkLensGuideInput {
  taskId: string;
  stepId?: string;
  question: string;
  language?: SupportedLanguage;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface WorkLensGuideResult {
  taskId: string;
  stepId?: string;
  guidance: string;
  safetyReminders: string[];
  model: string;
  usedFallback: boolean;
  canIssueVerdict: false;
  assessmentDisclaimer: string;
  timestamp: string;
}

export interface ParsedJobDraftDTO {
  title: string;
  description: string;
  tradeCode: string;
  requiredSkillCodes: string[];
  preferredSkillCodes: string[];
  minimumProvenance: ProvenanceState;
  district: string;
  town: string;
  compensationMinInr?: number;
  compensationMaxInr?: number;
  compensationUnit?: CompensationUnit;
  openingsCount: number;
  preferredLanguage?: SupportedLanguage;
}

export type KaushalCredentialVerificationResult = CredentialVerificationResultDTO & {
  issuer?: string;
  accreditationStatus?: string;
  isGovernmentAccredited?: boolean;
  issuerNotice?: string;
};

export interface EvidenceUploadUrlResponse {
  asset: EvidenceAssetDTO;
  uploadUrl: string;
  bucket: string;
  storageKey: string;
  expiresAt: string;
  provider: 'SUPABASE_STORAGE' | 'LOCAL_DEMO_FALLBACK';
}

export interface ClaimVideoUploadUrlResponse {
  skillClaimId: string;
  uploadUrl: string;
  bucket: string;
  storageKey: string;
  expiresAt: string;
  provider: 'SUPABASE_STORAGE' | 'LOCAL_DEMO_FALLBACK';
  token?: string;
}

export interface ClaimVideoProofSubmitResponse {
  asset: EvidenceAssetDTO;
  verificationReport: VideoVerificationReportDTO;
}

export interface AttemptSubmitResponse {
  attempt: AssessmentAttemptDTO;
  job: { id: string; jobType: string; status: string };
  aiObservation: AIObservationDTO;
}

export interface AssessorSignedUrlItem {
  assetId: string;
  stepId?: string;
  mediaType: string;
  playbackUrl: string;
}

export interface AssessorQueueItemDTO {
  attempt: AssessmentAttemptDTO;
  workerDisplayName: string;
  workerLocation: { district: string; town: string };
  taskTitle: string;
  evidenceSignedUrls: AssessorSignedUrlItem[];
}

export interface AssessorAttemptReviewDTO {
  attempt: AssessmentAttemptDTO;
  workerProfile: SharedWorkerSummaryDTO;
  taskManifest: KaushalTaskManifest | null;
  evidenceSignedUrls: AssessorSignedUrlItem[];
}

export interface AssessorDecisionResponse {
  decision: AssessorDecisionDTO;
  credential?: PortableCredentialDTO;
}

export interface JobApplyResponse {
  application: JobApplicationDTO;
  shareGrant: KaushalShareGrantDTO;
}

export interface ApplicationStatusUpdateResponse {
  application: JobApplicationDTO;
  workEngagement?: WorkEngagementRecordDTO;
}

export type KaushalSyncStatus = 'SAVED_LOCALLY' | 'QUEUED' | 'SYNCED';

export interface LocalEvidenceCapture {
  clientAssetId: string;
  stepId: string;
  mediaType: EvidenceMediaType;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  durationSec?: number;
  sha256Hash: string;
  challengeCode: string;
  capturedAt: string;
  syncStatus: KaushalSyncStatus;
  serverAssetId?: string;
  storageKey?: string;
  previewDataUrl?: string;
}

export interface LocalAttemptRecord {
  clientAttemptId: string;
  serverAttemptId?: string;
  taskId: string;
  taskCode: string;
  workerProfileId?: string;
  accountId?: string;
  challengeCode: string;
  checkedSafetyItems: string[];
  workerNotes: string;
  captures: LocalEvidenceCapture[];
  status: AssessmentAttemptStatus;
  syncStatus: KaushalSyncStatus;
  lastError?: string;
  offlineCreatedAt: string;
  updatedAt: string;
}

export type KaushalSyncQueueItem =
  | {
      queueId: string;
      kind: 'RECONCILE_ATTEMPT';
      clientAttemptId: string;
      syncStatus: KaushalSyncStatus;
      createdAt: string;
      updatedAt: string;
      lastError?: string;
      payload: {
        clientAttemptId: string;
        taskId: string;
        workerProfileId?: string;
        accountId?: string;
        challengeCode: string;
        deviceId: string;
        offlineCreatedAt: string;
      };
    }
  | {
      queueId: string;
      kind: 'UPLOAD_EVIDENCE';
      clientAttemptId: string;
      syncStatus: KaushalSyncStatus;
      createdAt: string;
      updatedAt: string;
      lastError?: string;
      payload: {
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
      };
    }
  | {
      queueId: string;
      kind: 'SUBMIT_ATTEMPT';
      clientAttemptId: string;
      syncStatus: KaushalSyncStatus;
      createdAt: string;
      updatedAt: string;
      lastError?: string;
      payload: {
        clientAttemptId: string;
        workerNotes?: string;
      };
    };
