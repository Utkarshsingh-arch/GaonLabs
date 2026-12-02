import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from '../../shared/errors';
import { sendSuccess } from '../../shared/utils/response';
import { kaushalService } from './kaushal.service';
import {
  AssessmentAttemptStatus,
  AssessorOutcome,
  CompensationUnit,
  EvidenceMediaType,
  JobApplicationStatus,
  JobPostingStatus,
  LearningRecordStatus,
  ProvenanceState,
  ShareGrantScope,
  SkillClaimType,
  SupportedLanguage,
  VideoCaptureSource,
  WorkerAvailabilityStatus,
} from './kaushal.contracts';

export const kaushalRouter = Router();

function parseBody<T extends z.ZodTypeAny>(schema: T, payload: unknown): z.infer<T> {
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new ValidationError('Invalid Kaushal request payload', {
      issues: result.error.issues,
    });
  }
  return result.data;
}

function resolveAccountId(req: Request): string | undefined {
  const headerId = req.headers['x-account-id'];
  if (typeof headerId === 'string' && headerId.trim()) return headerId.trim();
  const queryId = req.query.accountId;
  if (typeof queryId === 'string' && queryId.trim()) return queryId.trim();
  const bodyAccountId = (req.body as { accountId?: unknown } | undefined)?.accountId;
  if (typeof bodyAccountId === 'string' && bodyAccountId.trim()) return bodyAccountId.trim();
  return undefined;
}

function resolveEmployerAccountIdHeader(req: Request): string | undefined {
  const headerId = req.headers['x-employer-id'];
  if (typeof headerId === 'string' && headerId.trim()) return headerId.trim();
  const queryId = req.query.employerAccountId;
  if (typeof queryId === 'string' && queryId.trim()) return queryId.trim();
  return undefined;
}

const LanguageEnum = z.enum(['en', 'hi', 'kn']);
const AvailabilityEnum = z.enum(['AVAILABLE', 'OPEN_TO_OFFERS', 'ENGAGED', 'UNAVAILABLE']);
const ProvenanceEnum = z.enum([
  'SELF_CLAIMED',
  'EVIDENCE_SUBMITTED',
  'AI_ASSISTED_REVIEW',
  'PEER_ATTESTED',
  'ASSESSOR_VERIFIED',
  'EMPLOYER_CONFIRMED',
]);

const WorkerProfileUpsertSchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
  displayName: z.string().min(1).optional(),
  preferredLanguage: LanguageEnum.optional(),
  district: z.string().min(1).optional(),
  town: z.string().min(1).optional(),
  approxLat: z.number().optional(),
  approxLng: z.number().optional(),
  availabilityStatus: AvailabilityEnum.optional(),
  isAdultConfirmed: z.boolean().optional(),
});

const SkillClaimCreateSchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
  tradeCode: z.string().min(1).optional(),
  tradeName: z.string().min(1).optional(),
  skillCode: z.string().min(1).optional(),
  skillTitle: z.string().min(1),
  claimType: z.enum(['STANDARD_TRADE', 'CUSTOM_MANUAL']).optional(),
  selfDeclaredYears: z.number().min(0).optional(),
  selfDescription: z.string().optional(),
});

const VideoChallengeRequestSchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
});

const SkillClaimUploadUrlSchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
  clientAssetId: z.string().min(1).optional(),
  mediaType: z.enum(['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT']).default('VIDEO'),
  mimeType: z.string().min(1).default('video/webm'),
  sha256Hash: z.string().min(1).optional(),
  sizeBytes: z.number().int().positive().optional(),
  durationSec: z.number().positive().optional(),
  challengeCode: z.string().min(1).optional(),
  captureSource: z.enum(['LIVE_CAMERA', 'FILE_UPLOAD']).optional(),
  capturedAt: z.string().optional(),
});

const HexDHashSchema = z.string().regex(/^[0-9a-fA-F]{16}$/, 'Expected 64-bit hex dHash');

const SkillClaimVideoProofSchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
  clientAssetId: z.string().min(1).optional(),
  storageKey: z.string().min(1),
  sha256Hash: z.string().min(1),
  mimeType: z.string().min(1).default('video/webm'),
  sizeBytes: z.number().int().positive().optional(),
  durationSec: z.number().positive().optional(),
  captureSource: z.enum(['LIVE_CAMERA', 'FILE_UPLOAD']).default('FILE_UPLOAD'),
  challengeCode: z.string().min(1).optional(),
  challengeToken: z.string().min(1).optional(),
  perceptualHashes: z.array(HexDHashSchema).max(12).optional(),
  perceptualFingerprint: z.array(HexDHashSchema).max(12).optional(),
  capturedAt: z.string().optional(),
  fileUrlOrPath: z.string().min(1).optional(),
});

const LearningRecordCreateSchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
  moduleCode: z.string().min(1),
  tradeCode: z.string().min(1),
  title: z.string().min(1),
  language: LanguageEnum.optional(),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']).optional(),
  completionPercent: z.number().min(0).max(100).optional(),
  offlineCompleted: z.boolean().optional(),
  clientRecordId: z.string().min(1).optional(),
});

const ShareGrantCreateSchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
  employerAccountId: z.string().min(1),
  jobPostingId: z.string().min(1).optional(),
  grantedScopes: z
    .array(z.enum(['PROFILE_SUMMARY', 'VERIFIED_CREDENTIALS', 'EVIDENCE_PREVIEW', 'FULL_PACKET']))
    .optional(),
  credentialIds: z.array(z.string().min(1)).optional(),
  shareAcademicPerformance: z.boolean().optional(),
  expiresAt: z.string().optional(),
});

const AttemptReconcileSchema = z.object({
  clientAttemptId: z.string().min(1),
  taskId: z.string().min(1),
  workerProfileId: z.string().min(1).optional(),
  accountId: z.string().min(1).optional(),
  skillClaimId: z.string().min(1).optional(),
  challengeCode: z.string().min(1).optional(),
  deviceId: z.string().min(1).optional(),
  offlineCreatedAt: z.string().optional(),
  evidenceAssets: z
    .array(
      z.object({
        clientAssetId: z.string().min(1).optional(),
        stepId: z.string().min(1).optional(),
        mediaType: z.enum(['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT']),
        storageKey: z.string().min(1),
        sha256Hash: z.string().min(1),
        challengeCode: z.string().min(1).optional(),
        mimeType: z.string().min(1),
        sizeBytes: z.number().int().positive().optional(),
        durationSec: z.number().positive().optional(),
        capturedAt: z.string().optional(),
      })
    )
    .optional(),
});

const EvidenceUploadUrlSchema = z.object({
  clientAssetId: z.string().min(1).optional(),
  stepId: z.string().min(1).optional(),
  mediaType: z.enum(['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT']),
  mimeType: z.string().min(1),
  sha256Hash: z.string().min(1),
  sizeBytes: z.number().int().positive().optional(),
  durationSec: z.number().positive().optional(),
  challengeCode: z.string().min(1).optional(),
  capturedAt: z.string().optional(),
});

const SubmitAttemptSchema = z.object({
  uploadedAssetIds: z.array(z.string().min(1)).optional(),
  workerNotes: z.string().optional(),
});

const WorkLensGuideSchema = z.object({
  taskId: z.string().min(1),
  stepId: z.string().min(1).optional(),
  question: z.string().min(1),
  language: LanguageEnum.optional(),
  imageBase64: z.string().optional(),
  imageMimeType: z.string().optional(),
});

const AssessorDecisionSchema = z.object({
  assessorAccountId: z.string().min(1).optional(),
  outcome: z.enum(['PASS', 'NEEDS_IMPROVEMENT', 'REQUIRES_REASSESSMENT', 'UNABLE_TO_VERIFY']),
  rubricEvaluations: z.array(
    z.object({
      criterionId: z.string().min(1),
      met: z.boolean(),
      score: z.number().optional(),
      note: z.string().optional(),
    })
  ),
  rationale: z.string().min(1),
  improvementGuidance: z.string().optional(),
  challengeVerified: z.boolean(),
});

const EmployerProfileSchema = z.object({
  accountId: z.string().min(1).optional(),
  organizationName: z.string().min(1).optional(),
  contactName: z.string().min(1).optional(),
  businessType: z.string().min(1).optional(),
  district: z.string().min(1).optional(),
  town: z.string().min(1).optional(),
  approxLat: z.number().optional(),
  approxLng: z.number().optional(),
});

const JobParseSchema = z.object({
  text: z.string().min(1),
  district: z.string().optional(),
  town: z.string().optional(),
  preferredLanguage: LanguageEnum.optional(),
});

const JobCreateSchema = z.object({
  employerAccountId: z.string().min(1).optional(),
  accountId: z.string().min(1).optional(),
  title: z.string().min(1),
  description: z.string().min(1),
  tradeCode: z.string().min(1),
  requiredSkillCodes: z.array(z.string().min(1)),
  minimumProvenance: ProvenanceEnum.optional(),
  district: z.string().min(1),
  town: z.string().min(1),
  approxLat: z.number().optional(),
  approxLng: z.number().optional(),
  compensationMinInr: z.number().int().nonnegative().optional(),
  compensationMaxInr: z.number().int().nonnegative().optional(),
  compensationUnit: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'FIXED_TASK']).optional(),
  openingsCount: z.number().int().positive().optional(),
  preferredLanguage: LanguageEnum.optional(),
  status: z.enum(['DRAFT', 'OPEN', 'PAUSED', 'FILLED', 'CLOSED']).optional(),
});

const JobConfirmSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  requiredSkillCodes: z.array(z.string().min(1)).optional(),
  minimumProvenance: ProvenanceEnum.optional(),
  district: z.string().min(1).optional(),
  town: z.string().min(1).optional(),
  openingsCount: z.number().int().positive().optional(),
});

const JobApplySchema = z.object({
  accountId: z.string().min(1).optional(),
  workerProfileId: z.string().min(1).optional(),
  coverNote: z.string().optional(),
  grantedScopes: z
    .array(z.enum(['PROFILE_SUMMARY', 'VERIFIED_CREDENTIALS', 'EVIDENCE_PREVIEW', 'FULL_PACKET']))
    .optional(),
  credentialIds: z.array(z.string().min(1)).optional(),
  shareAcademicPerformance: z.boolean().optional(),
});

const ApplicationStatusSchema = z.object({
  status: z.enum([
    'APPLIED',
    'SHORTLISTED',
    'INTERVIEWING',
    'OFFERED',
    'HIRED',
    'REJECTED',
    'WITHDRAWN',
  ]),
  employerAccountId: z.string().min(1).optional(),
});

const EngagementConfirmSchema = z.object({
  actorType: z.enum(['EMPLOYER', 'WORKER']),
  actorAccountId: z.string().min(1).optional(),
  skillCodesConfirmed: z.array(z.string().min(1)).optional(),
  feedback: z.string().optional(),
  rating: z.number().int().min(1).max(5).optional(),
});

function hasExplicitWorkerSelector(
  req: Request,
  body?: { accountId?: string; workerProfileId?: string }
): boolean {
  return Boolean(
    body?.workerProfileId ||
      body?.accountId ||
      (typeof req.query.workerProfileId === 'string' && req.query.workerProfileId.trim()) ||
      resolveAccountId(req)
  );
}

async function resolveWorkerId(req: Request, explicitWorkerId?: string): Promise<string> {
  if (explicitWorkerId) return explicitWorkerId;
  const queryWorkerId = req.query.workerProfileId;
  if (typeof queryWorkerId === 'string' && queryWorkerId.trim()) return queryWorkerId.trim();
  const profile = await kaushalService.getOrCreateWorkerProfile({
    accountId: resolveAccountId(req),
  });
  return profile.id;
}

// ============================================================================
// STATUS & TASK CARDS
// ============================================================================

kaushalRouter.get('/status', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await kaushalService.getStatus();
    sendSuccess(res, status);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.get('/tasks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tasks = await kaushalService.listTasks({
      tradeCode: typeof req.query.tradeCode === 'string' ? req.query.tradeCode : undefined,
      skillCode: typeof req.query.skillCode === 'string' ? req.query.skillCode : undefined,
      language: typeof req.query.language === 'string' ? req.query.language : undefined,
      activeOnly: req.query.activeOnly === 'false' ? false : true,
    });
    sendSuccess(res, tasks);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.get('/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const task = await kaushalService.getTaskById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: `Task '${req.params.id}' not found` },
      });
    }
    return sendSuccess(res, task);
  } catch (err) {
    return next(err);
  }
});

// ============================================================================
// WORKER PROFILE, CLAIMS, LEARNING & PASSPORT
// ============================================================================

kaushalRouter.get('/workers/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await kaushalService.getOrCreateWorkerProfile({
      accountId: resolveAccountId(req),
      workerProfileId:
        typeof req.query.workerProfileId === 'string' ? req.query.workerProfileId : undefined,
    });
    sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.put('/workers/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(WorkerProfileUpsertSchema, req.body);
    const profile = await kaushalService.getOrCreateWorkerProfile({
      ...body,
      accountId: body.accountId ?? resolveAccountId(req),
      preferredLanguage: body.preferredLanguage as SupportedLanguage | undefined,
      availabilityStatus: body.availabilityStatus as WorkerAvailabilityStatus | undefined,
    });
    sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post('/workers/me/claims', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(SkillClaimCreateSchema, req.body);
    const workerProfileId = await resolveWorkerId(req, body.workerProfileId);
    const claim = await kaushalService.addSkillClaim(workerProfileId, {
      ...body,
      claimType: body.claimType as SkillClaimType | undefined,
    });
    sendSuccess(res, claim, 201);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post('/workers/me/video-challenge', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(VideoChallengeRequestSchema, req.body ?? {});
    const workerProfileId = await resolveWorkerId(req, body.workerProfileId);
    const challenge = await kaushalService.issueVideoCaptureChallenge(workerProfileId);
    sendSuccess(res, challenge, 201);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post(
  '/workers/me/claims/:claimId/upload-url',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = parseBody(SkillClaimUploadUrlSchema, req.body ?? {});
      const workerProfileId = hasExplicitWorkerSelector(req, body)
        ? await resolveWorkerId(req, body.workerProfileId)
        : undefined;
      const result = await kaushalService.createSkillClaimUploadUrl(req.params.claimId, {
        ...body,
        workerProfileId,
        mediaType: body.mediaType as EvidenceMediaType,
      });
      sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

kaushalRouter.post(
  '/workers/me/claims/:claimId/video-proof',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = parseBody(SkillClaimVideoProofSchema, req.body);
      const workerProfileId = hasExplicitWorkerSelector(req, body)
        ? await resolveWorkerId(req, body.workerProfileId)
        : undefined;
      const result = await kaushalService.addSkillClaimVideoProof(req.params.claimId, {
        ...body,
        workerProfileId,
        captureSource: body.captureSource as VideoCaptureSource,
        perceptualHashes: body.perceptualHashes ?? body.perceptualFingerprint,
      });
      sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

kaushalRouter.post('/workers/me/learning', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(LearningRecordCreateSchema, req.body);
    const workerProfileId = await resolveWorkerId(req, body.workerProfileId);
    const record = await kaushalService.addLearningRecord(workerProfileId, {
      ...body,
      language: body.language as SupportedLanguage | undefined,
      status: body.status as LearningRecordStatus | undefined,
    });
    sendSuccess(res, record, 201);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.get('/workers/me/passport', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workerProfileId = await resolveWorkerId(req);
    const passport = await kaushalService.getSkillPassport(workerProfileId);
    sendSuccess(res, passport);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post('/workers/me/shares', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(ShareGrantCreateSchema, req.body);
    const workerProfileId = await resolveWorkerId(req, body.workerProfileId);
    const grant = await kaushalService.createShareGrant(workerProfileId, {
      ...body,
      grantedScopes: body.grantedScopes as ShareGrantScope[] | undefined,
    });
    sendSuccess(res, grant, 201);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// ATTEMPTS & EVIDENCE
// ============================================================================

kaushalRouter.post('/attempts/reconcile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(AttemptReconcileSchema, req.body);
    const result = await kaushalService.reconcileAttempt({
      ...body,
      accountId: body.accountId ?? resolveAccountId(req),
      evidenceAssets: body.evidenceAssets?.map((a) => ({
        ...a,
        mediaType: a.mediaType as EvidenceMediaType,
      })),
    });
    sendSuccess(res, result, 200, { deduplicated: result.deduplicated });
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post(
  '/attempts/:id/evidence/upload-url',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = parseBody(EvidenceUploadUrlSchema, req.body);
      const result = await kaushalService.createEvidenceUploadUrl(req.params.id, {
        ...body,
        mediaType: body.mediaType as EvidenceMediaType,
      });
      sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

kaushalRouter.post('/attempts/:id/submit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(SubmitAttemptSchema, req.body ?? {});
    const result = await kaushalService.submitAttemptForReview(req.params.id, body);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// WORK LENS
// ============================================================================

kaushalRouter.post('/work-lens/guide', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(WorkLensGuideSchema, req.body);
    const result = await kaushalService.guideWorkLens({
      ...body,
      language: body.language as SupportedLanguage | undefined,
    });
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// ASSESSOR & CREDENTIALS
// ============================================================================

kaushalRouter.get('/assessor/queue', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const queue = await kaushalService.getAssessorQueue({
      tradeCode: typeof req.query.tradeCode === 'string' ? req.query.tradeCode : undefined,
      status:
        typeof req.query.status === 'string'
          ? (req.query.status as AssessmentAttemptStatus)
          : undefined,
    });
    sendSuccess(res, queue);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.get(
  '/assessor/attempts/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const review = await kaushalService.getAttemptForReview(req.params.id);
      sendSuccess(res, review);
    } catch (err) {
      next(err);
    }
  }
);

kaushalRouter.post(
  '/assessor/attempts/:id/decide',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = parseBody(AssessorDecisionSchema, req.body);
      const result = await kaushalService.recordAssessorDecision(req.params.id, {
        ...body,
        assessorAccountId: body.assessorAccountId ?? resolveAccountId(req),
        outcome: body.outcome as AssessorOutcome,
      });
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
);

kaushalRouter.get(
  '/credentials/:id/verify',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const verification = await kaushalService.verifyCredentialById(req.params.id);
      sendSuccess(res, verification);
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// EMPLOYER, JOBS, MATCHING & ENGAGEMENTS
// ============================================================================

kaushalRouter.post('/employer/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(EmployerProfileSchema, req.body);
    const employer = await kaushalService.createOrGetEmployer({
      ...body,
      accountId: body.accountId ?? resolveAccountId(req),
    });
    sendSuccess(res, employer);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post('/jobs/parse', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(JobParseSchema, req.body);
    const draft = kaushalService.parseJobFromText({
      ...body,
      preferredLanguage: body.preferredLanguage as SupportedLanguage | undefined,
    });
    sendSuccess(res, draft);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post('/jobs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(JobCreateSchema, req.body);
    const job = await kaushalService.createJob({
      ...body,
      accountId: body.accountId ?? resolveAccountId(req),
      minimumProvenance: body.minimumProvenance as ProvenanceState | undefined,
      compensationUnit: body.compensationUnit as CompensationUnit | undefined,
      preferredLanguage: body.preferredLanguage as SupportedLanguage | undefined,
      status: body.status as JobPostingStatus | undefined,
    });
    sendSuccess(res, job, 201);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post('/jobs/:id/confirm', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(JobConfirmSchema, req.body ?? {});
    const job = await kaushalService.confirmJob(req.params.id, {
      ...body,
      minimumProvenance: body.minimumProvenance as ProvenanceState | undefined,
    });
    sendSuccess(res, job);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.get('/jobs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const jobs = await kaushalService.listJobs({
      tradeCode: typeof req.query.tradeCode === 'string' ? req.query.tradeCode : undefined,
      district: typeof req.query.district === 'string' ? req.query.district : undefined,
      status:
        typeof req.query.status === 'string'
          ? (req.query.status as JobPostingStatus)
          : undefined,
    });
    sendSuccess(res, jobs);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.get('/jobs/:id/matches', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const preferredRaw = req.query.preferredSkillCodes;
    const preferredSkillCodes =
      typeof preferredRaw === 'string'
        ? preferredRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
    const matches = await kaushalService.getJobMatches(req.params.id, {
      preferredSkillCodes,
      workerProfileId:
        typeof req.query.workerProfileId === 'string' ? req.query.workerProfileId : undefined,
    });
    sendSuccess(res, matches);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.post('/jobs/:id/apply', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = parseBody(JobApplySchema, req.body ?? {});
    const workerProfileId = await resolveWorkerId(req, body.workerProfileId);
    const result = await kaushalService.applyToJob(req.params.id, {
      ...body,
      workerProfileId,
      grantedScopes: body.grantedScopes as ShareGrantScope[] | undefined,
    });
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
});

kaushalRouter.get(
  '/employer/jobs/:id/applicants',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const packets = await kaushalService.getEmployerJobApplicants(
        req.params.id,
        resolveEmployerAccountIdHeader(req)
      );
      sendSuccess(res, packets);
    } catch (err) {
      next(err);
    }
  }
);

kaushalRouter.patch(
  '/employer/applications/:id/status',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = parseBody(ApplicationStatusSchema, req.body);
      const result = await kaushalService.updateApplicationStatus(req.params.id, {
        status: body.status as JobApplicationStatus,
        employerAccountId: body.employerAccountId ?? resolveEmployerAccountIdHeader(req),
      });
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
);

kaushalRouter.post(
  '/engagements/:id/confirm',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = parseBody(EngagementConfirmSchema, req.body);
      const result = await kaushalService.confirmWorkEngagement(req.params.id, {
        ...body,
        actorAccountId: body.actorAccountId ?? resolveAccountId(req),
      });
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
);
