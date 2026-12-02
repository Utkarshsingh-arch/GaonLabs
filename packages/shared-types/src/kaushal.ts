/**
 * GaonLab Kaushal — Adult Vocational Skill Verification, Credentials & Job Matching Contracts
 * Strictly isolated from K-12 minor learner profiles and guardian links.
 */

import { SupportedLanguage } from './learner-context';

export type KaushalRole =
  | 'ADULT_WORKER'
  | 'TRADE_ASSESSOR'
  | 'EMPLOYER'
  | 'KAUSHAL_ADMIN';

export type ProvenanceState =
  | 'SELF_CLAIMED'
  | 'EVIDENCE_SUBMITTED'
  | 'AI_ASSISTED_REVIEW'
  | 'PEER_ATTESTED'
  | 'ASSESSOR_VERIFIED'
  | 'EMPLOYER_CONFIRMED';

export type AssessorOutcome =
  | 'PASS'
  | 'NEEDS_IMPROVEMENT'
  | 'REQUIRES_REASSESSMENT'
  | 'UNABLE_TO_VERIFY';

export type CredentialStatus = 'ACTIVE' | 'REVOKED' | 'DISPUTED';

export type WorkerAvailabilityStatus =
  | 'AVAILABLE'
  | 'OPEN_TO_OFFERS'
  | 'ENGAGED'
  | 'UNAVAILABLE';

export type LearningRecordStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export type EvidenceMediaType = 'PHOTO' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';

export type EvidenceSyncState =
  | 'PENDING_UPLOAD'
  | 'UPLOADING'
  | 'UPLOADED'
  | 'VERIFIED'
  | 'FAILED';

export type AssessmentAttemptStatus =
  | 'IN_PROGRESS'
  | 'SUBMITTED_OFFLINE'
  | 'EVIDENCE_UPLOADED'
  | 'AI_REVIEWED'
  | 'PENDING_ASSESSOR'
  | 'ASSESSED'
  | 'CANCELLED';

export type AIObservationStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export type EmployerVerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'SUSPENDED';

export type JobPostingStatus = 'DRAFT' | 'OPEN' | 'PAUSED' | 'FILLED' | 'CLOSED';

export type CompensationUnit = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'FIXED_TASK';

export type ShareGrantScope =
  | 'PROFILE_SUMMARY'
  | 'VERIFIED_CREDENTIALS'
  | 'EVIDENCE_PREVIEW'
  | 'FULL_PACKET';

export type ShareGrantStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';

export type JobApplicationStatus =
  | 'APPLIED'
  | 'SHORTLISTED'
  | 'INTERVIEWING'
  | 'OFFERED'
  | 'HIRED'
  | 'REJECTED'
  | 'WITHDRAWN';

export type WorkEngagementStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'DISPUTED';

export type VideoCaptureSource = 'LIVE_CAMERA' | 'FILE_UPLOAD';

export type VideoGenuinenessVerdict =
  | 'HIGH_CONFIDENCE_ORIGINAL'
  | 'NEEDS_ASSESSOR_REVIEW'
  | 'FLAGGED_DUPLICATE_OR_SYNTHETIC';

export interface VideoVerificationSignalDTO {
  code: string;
  severity: 'INFO' | 'WARN' | 'FLAG';
  message: string;
}

export interface VideoVerificationReportDTO {
  verdict: VideoGenuinenessVerdict;
  score: number;
  captureSource: VideoCaptureSource;
  challengeCode: string;
  challengeMatched: boolean;
  exactDuplicateOfAssetId?: string;
  perceptualMatchAssetId?: string;
  perceptualHammingDistance?: number;
  metadataFlags: string[];
  signals: VideoVerificationSignalDTO[];
  verifiedAt: string;
}

export interface CaptureChallengeDTO {
  challengeCode: string;
  challengeToken: string;
  workerProfileId: string;
  issuedAt: string;
  expiresAt: string;
}

export type SkillClaimType = 'STANDARD_TRADE' | 'CUSTOM_MANUAL';

export type KaushalJobStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'DEAD_LETTER';

export interface AdultWorkerProfileDTO {
  id: string;
  accountId: string;
  displayName: string;
  preferredLanguage: SupportedLanguage;
  district: string;
  town: string;
  approxLat?: number;
  approxLng?: number;
  availabilityStatus: WorkerAvailabilityStatus;
  isAdultConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SkillClaimDTO {
  id: string;
  workerProfileId: string;
  tradeCode: string;
  tradeName: string;
  skillCode: string;
  skillTitle: string;
  claimType?: SkillClaimType;
  selfDeclaredYears?: number;
  selfDescription?: string;
  provenanceState: ProvenanceState;
  latestAttemptId?: string;
  verifiedCredentialId?: string;
  proofVideos?: EvidenceAssetDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface LearningRecordDTO {
  id: string;
  workerProfileId: string;
  moduleCode: string;
  tradeCode: string;
  title: string;
  language: SupportedLanguage;
  status: LearningRecordStatus;
  completionPercent: number;
  offlineCompleted: boolean;
  clientRecordId?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStepDefinition {
  stepId: string;
  stepOrder: number;
  title: string;
  titleInLanguage?: Partial<Record<SupportedLanguage, string>>;
  instruction: string;
  instructionInLanguage?: Partial<Record<SupportedLanguage, string>>;
  requiredEvidenceType: EvidenceMediaType;
  requiresChallengeCode: boolean;
  safetyNotes?: string[];
  maxDurationSec?: number;
}

export interface RubricCriterion {
  criterionId: string;
  code: string;
  label: string;
  description: string;
  weight: number;
  isCriticalSafetyCheck: boolean;
  passingStandard: string;
  evidenceStepIds: string[];
}

export interface TaskManifestDTO {
  id: string;
  taskCode: string;
  version: string;
  tradeCode: string;
  skillCode: string;
  title: string;
  titleInLanguage?: Partial<Record<SupportedLanguage, string>>;
  summary: string;
  estimatedDurationMin: number;
  supportedLanguages: SupportedLanguage[];
  offlineCapable: boolean;
  requiredChallengePrompt: string;
  steps: TaskStepDefinition[];
  rubricCriteria: RubricCriterion[];
  isActive: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EvidenceAssetDTO {
  id: string;
  attemptId?: string;
  skillClaimId?: string;
  clientAssetId?: string;
  stepId?: string;
  mediaType: EvidenceMediaType;
  storageKey: string;
  sha256Hash: string;
  challengeCode: string;
  mimeType: string;
  sizeBytes?: number;
  durationSec?: number;
  captureSource?: VideoCaptureSource;
  perceptualFingerprint?: string[];
  verificationReport?: VideoVerificationReportDTO;
  syncState: EvidenceSyncState;
  capturedAt?: string;
  uploadedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CriterionSignal {
  criterionId: string;
  status: 'LIKELY_MET' | 'UNCLEAR' | 'LIKELY_MISSED';
  confidence: number;
  rationale: string;
}

export interface AIObservationDTO {
  id: string;
  attemptId: string;
  evidenceAssetId?: string;
  modelName: string;
  promptVersion: string;
  status: AIObservationStatus;
  challengeCodeMatched?: boolean;
  qualityFlags: string[];
  safetyFlags: string[];
  criterionSignals: CriterionSignal[];
  summary: string;
  confidenceScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssessorCriterionEvaluation {
  criterionId: string;
  met: boolean;
  score?: number;
  note?: string;
}

export interface AssessorDecisionDTO {
  id: string;
  attemptId: string;
  assessorAccountId: string;
  outcome: AssessorOutcome;
  rubricEvaluations: AssessorCriterionEvaluation[];
  rationale: string;
  improvementGuidance?: string;
  challengeVerified: boolean;
  decidedAt: string;
  createdAt: string;
}

export interface AssessmentAttemptDTO {
  id: string;
  clientAttemptId: string;
  workerProfileId: string;
  skillClaimId?: string;
  taskManifestVersionId: string;
  tradeCode: string;
  skillCode: string;
  status: AssessmentAttemptStatus;
  challengeCode: string;
  deviceId?: string;
  offlineCreatedAt?: string;
  submittedAt?: string;
  assessedAt?: string;
  evidenceAssets?: EvidenceAssetDTO[];
  aiObservations?: AIObservationDTO[];
  assessorDecision?: AssessorDecisionDTO;
  createdAt: string;
  updatedAt: string;
}

export interface PortableCredentialDTO {
  id: string;
  credentialCode: string;
  workerProfileId: string;
  workerDisplayName: string;
  skillClaimId?: string;
  attemptId?: string;
  tradeCode: string;
  tradeName: string;
  skillCode: string;
  skillTitle: string;
  provenanceState: ProvenanceState;
  status: CredentialStatus;
  issuerAccountId?: string;
  assessorDecisionId?: string;
  payloadHash: string;
  signature: string;
  issuedAt: string;
  expiresAt?: string;
  revokedAt?: string;
  revocationReason?: string;
}

export type CredentialVerificationResultDTO =
  | {
      found: false;
      isValid: false;
      credentialCode: string;
      signatureVerified: false;
      verifiedAt: string;
      failureReason: string;
    }
  | {
      found: true;
      isValid: boolean;
      credentialCode: string;
      status: CredentialStatus;
      signatureVerified: boolean;
      provenanceState: ProvenanceState;
      holderDisplayName: string;
      tradeCode: string;
      tradeName: string;
      skillCode: string;
      skillTitle: string;
      issuedAt: string;
      expiresAt?: string;
      revokedAt?: string;
      revocationReason?: string;
      verifiedAt: string;
      failureReason?: string;
    };

export interface EmployerAccountDTO {
  id: string;
  accountId: string;
  organizationName: string;
  contactName: string;
  businessType: string;
  district: string;
  town: string;
  approxLat?: number;
  approxLng?: number;
  verificationStatus: EmployerVerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface JobPostingDTO {
  id: string;
  employerAccountId: string;
  title: string;
  description: string;
  tradeCode: string;
  requiredSkillCodes: string[];
  minimumProvenance: ProvenanceState;
  district: string;
  town: string;
  approxLat?: number;
  approxLng?: number;
  compensationMinInr?: number;
  compensationMaxInr?: number;
  compensationUnit?: CompensationUnit;
  openingsCount: number;
  preferredLanguage?: SupportedLanguage;
  status: JobPostingStatus;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShareGrantDTO {
  id: string;
  workerProfileId: string;
  employerAccountId: string;
  jobPostingId?: string;
  grantedScopes: ShareGrantScope[];
  credentialIds: string[];
  status: ShareGrantStatus;
  grantedAt: string;
  expiresAt?: string;
  revokedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MatchedSkillItem {
  skillCode: string;
  skillTitle: string;
  provenanceState: ProvenanceState;
  meetsMinimum: boolean;
}

export interface MatchExplanationDTO {
  overallScore: number;
  matchedSkills: MatchedSkillItem[];
  missingSkills: string[];
  distanceKm?: number;
  locationMatch: 'SAME_TOWN' | 'SAME_DISTRICT' | 'REGIONAL' | 'UNKNOWN';
  availabilityMatch: boolean;
  reasons: string[];
}

export interface JobApplicationDTO {
  id: string;
  jobPostingId: string;
  workerProfileId: string;
  shareGrantId?: string;
  status: JobApplicationStatus;
  coverNote?: string;
  matchScore?: number;
  matchExplanation?: MatchExplanationDTO;
  appliedAt: string;
  updatedAt: string;
}

export type SharedWorkerSummaryDTO = Pick<
  AdultWorkerProfileDTO,
  'id' | 'displayName' | 'preferredLanguage' | 'district' | 'town' | 'availabilityStatus'
>;

export type SharedEvidenceSummaryDTO = Pick<
  EvidenceAssetDTO,
  | 'id'
  | 'skillClaimId'
  | 'mediaType'
  | 'mimeType'
  | 'durationSec'
  | 'sha256Hash'
  | 'syncState'
  | 'captureSource'
  | 'verificationReport'
>;

export interface EmployerVideoProofDTO {
  assetId: string;
  skillClaimId?: string;
  attemptId?: string;
  stepId?: string;
  playbackUrl: string;
  playbackProvider: 'SUPABASE_STORAGE' | 'LOCAL_DEMO_FALLBACK';
  mimeType: string;
  durationSec?: number;
  sha256Hash: string;
  syncState: EvidenceSyncState;
  captureSource?: VideoCaptureSource;
  verificationReport?: VideoVerificationReportDTO;
}

export interface EmployerApplicantPacketDTO {
  application: JobApplicationDTO;
  shareGrantId: string;
  workerSummary: SharedWorkerSummaryDTO;
  sharedSkillClaims: SkillClaimDTO[];
  sharedCredentials: PortableCredentialDTO[];
  sharedEvidenceSummaries?: SharedEvidenceSummaryDTO[];
  videoProofs?: EmployerVideoProofDTO[];
  matchExplanation: MatchExplanationDTO;
}

export interface WorkEngagementRecordDTO {
  id: string;
  workerProfileId: string;
  employerAccountId: string;
  jobPostingId?: string;
  jobApplicationId?: string;
  tradeCode: string;
  skillCodesConfirmed: string[];
  status: WorkEngagementStatus;
  startedAt: string;
  completedAt?: string;
  employerConfirmedAt?: string;
  workerConfirmedAt?: string;
  employerFeedback?: string;
  rating?: number;
  createdAt: string;
  updatedAt: string;
}
