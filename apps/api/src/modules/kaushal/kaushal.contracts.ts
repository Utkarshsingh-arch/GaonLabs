import type {
  AIObservationDTO,
  AIObservationStatus,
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
  CriterionSignal,
  EmployerAccountDTO,
  EmployerApplicantPacketDTO,
  EmployerVerificationStatus,
  EmployerVideoProofDTO,
  EvidenceAssetDTO,
  EvidenceMediaType,
  EvidenceSyncState,
  FeatureModuleManifest,
  JobApplicationDTO,
  JobApplicationStatus,
  JobPostingDTO,
  JobPostingStatus,
  KaushalJobStatus,
  KaushalRole,
  LearningRecordDTO,
  LearningRecordStatus,
  MatchedSkillItem,
  MatchExplanationDTO,
  PortableCredentialDTO,
  ProvenanceState,
  RubricCriterion,
  SharedEvidenceSummaryDTO,
  SharedWorkerSummaryDTO,
  ShareGrantDTO,
  ShareGrantScope,
  ShareGrantStatus,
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
  WorkEngagementStatus,
  WorkerAvailabilityStatus,
} from '@gaonlab/shared-types';

export type {
  AIObservationDTO,
  AIObservationStatus,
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
  CriterionSignal,
  EmployerAccountDTO,
  EmployerApplicantPacketDTO,
  EmployerVerificationStatus,
  EmployerVideoProofDTO,
  EvidenceAssetDTO,
  EvidenceMediaType,
  EvidenceSyncState,
  JobApplicationDTO,
  JobApplicationStatus,
  JobPostingDTO,
  JobPostingStatus,
  KaushalJobStatus,
  KaushalRole,
  LearningRecordDTO,
  LearningRecordStatus,
  MatchedSkillItem,
  MatchExplanationDTO,
  PortableCredentialDTO,
  ProvenanceState,
  RubricCriterion,
  SharedEvidenceSummaryDTO,
  SharedWorkerSummaryDTO,
  ShareGrantDTO,
  ShareGrantScope,
  ShareGrantStatus,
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
  WorkEngagementStatus,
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

export interface KaushalSignedCredentialPayload {
  schemaVersion: '1.0';
  credentialCode: string;
  workerProfileId: string;
  workerDisplayName: string;
  tradeCode: string;
  tradeName: string;
  skillCode: string;
  skillTitle: string;
  provenanceState: ProvenanceState;
  assessorDecisionId?: string;
  attemptId?: string;
  issuer: 'GaonLab Kaushal Pilot';
  accreditationStatus: 'NON_ACCREDITED_PILOT';
  isGovernmentAccredited: false;
  issuerNotice: string;
  issuedAt: string;
  expiresAt?: string;
}

export interface SignedCredentialArtifact {
  payload: KaushalSignedCredentialPayload;
  payloadHash: string;
  signature: string;
  algorithm: 'Ed25519';
  publicKeyPem: string;
  issuer: 'GaonLab Kaushal Pilot';
  accreditationStatus: 'NON_ACCREDITED_PILOT';
  isGovernmentAccredited: false;
}

export type KaushalCredentialVerificationResult = CredentialVerificationResultDTO & {
  issuer?: string;
  accreditationStatus?: string;
  isGovernmentAccredited?: boolean;
  issuerNotice?: string;
};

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

export interface SignedStorageUrlResult {
  signedUrl: string;
  bucket: string;
  storageKey: string;
  expiresAt: string;
  provider: 'SUPABASE_STORAGE' | 'LOCAL_DEMO_FALLBACK';
  token?: string;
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

export interface KaushalStatusResponse {
  featureId: 'KAUSHAL';
  moduleName: string;
  description: string;
  frontendRoute: string;
  status: FeatureModuleManifest['status'];
  isFeatureFlagActive: boolean;
  manifest: FeatureModuleManifest;
  tasksLoaded: number;
  pilotIssuer: {
    issuer: 'GaonLab Kaushal Pilot';
    accreditationStatus: 'NON_ACCREDITED_PILOT';
    isGovernmentAccredited: false;
  };
  isolationBoundary: {
    queriesLearnerProfile: false;
    queriesGuardianLink: false;
  };
}
