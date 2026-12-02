import crypto from 'node:crypto';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockStore, prismaMock } = vi.hoisted(() => {
  interface Store {
    accounts: Map<string, any>;
    featureFlags: Map<string, any>;
    workers: Map<string, any>;
    skillClaims: Map<string, any>;
    learningRecords: Map<string, any>;
    taskManifestVersions: Map<string, any>;
    attempts: Map<string, any>;
    evidenceAssets: Map<string, any>;
    kaushalJobs: Map<string, any>;
    aiObservations: Map<string, any>;
    assessorDecisions: Map<string, any>;
    credentials: Map<string, any>;
    employers: Map<string, any>;
    jobPostings: Map<string, any>;
    shareGrants: Map<string, any>;
    jobApplications: Map<string, any>;
    workEngagements: Map<string, any>;
  }

  const store: Store = {
    accounts: new Map(),
    featureFlags: new Map(),
    workers: new Map(),
    skillClaims: new Map(),
    learningRecords: new Map(),
    taskManifestVersions: new Map(),
    attempts: new Map(),
    evidenceAssets: new Map(),
    kaushalJobs: new Map(),
    aiObservations: new Map(),
    assessorDecisions: new Map(),
    credentials: new Map(),
    employers: new Map(),
    jobPostings: new Map(),
    shareGrants: new Map(),
    jobApplications: new Map(),
    workEngagements: new Map(),
  };

  const now = () => new Date();
  const uuid = () => crypto.randomUUID();

  function enrichEvidenceAsset(asset: any, include?: any) {
    if (!asset) return null;
    const copy = { ...asset };
    if (include?.attempt) {
      copy.attempt = asset.attemptId ? store.attempts.get(asset.attemptId) ?? null : null;
    }
    if (include?.skillClaim) {
      copy.skillClaim = asset.skillClaimId
        ? store.skillClaims.get(asset.skillClaimId) ?? null
        : null;
    }
    return copy;
  }

  function enrichSkillClaim(claim: any, include?: any) {
    if (!claim) return null;
    const copy = { ...claim };
    if (include?.evidenceAssets) {
      copy.evidenceAssets = Array.from(store.evidenceAssets.values()).filter(
        (a) => a.skillClaimId === claim.id
      );
    }
    return copy;
  }

  const mock = {
    account: {
      findUnique: vi.fn(async ({ where }: any) => (where.id ? store.accounts.get(where.id) ?? null : null)),
      create: vi.fn(async ({ data }: any) => {
        const row = { id: data.id ?? uuid(), createdAt: now(), updatedAt: now(), ...data };
        store.accounts.set(row.id, row);
        return row;
      }),
    },
    featureFlag: {
      findUnique: vi.fn(async ({ where }: any) => store.featureFlags.get(where.key) ?? null),
    },
    adultWorkerProfile: {
      findUnique: vi.fn(async ({ where, include }: any) => {
        let found: any = null;
        if (where.id) found = store.workers.get(where.id) ?? null;
        else if (where.accountId) {
          found =
            Array.from(store.workers.values()).find((w) => w.accountId === where.accountId) ?? null;
        }
        if (!found) return null;
        const copy = { ...found };
        if (include?.skillClaims) {
          copy.skillClaims = Array.from(store.skillClaims.values()).filter(
            (c) => c.workerProfileId === found.id
          );
        }
        if (include?.credentials) {
          copy.credentials = Array.from(store.credentials.values()).filter(
            (c) =>
              c.workerProfileId === found.id &&
              (!include.credentials.where?.status || c.status === include.credentials.where.status)
          );
        }
        return copy;
      }),
      findMany: vi.fn(async ({ where, include }: any = {}) => {
        let rows = Array.from(store.workers.values());
        if (where?.id) rows = rows.filter((w) => w.id === where.id);
        return rows.map((w) => {
          const copy = { ...w };
          if (include?.skillClaims) {
            copy.skillClaims = Array.from(store.skillClaims.values()).filter(
              (c) => c.workerProfileId === w.id
            );
          }
          if (include?.credentials) {
            copy.credentials = Array.from(store.credentials.values()).filter(
              (c) =>
                c.workerProfileId === w.id &&
                (!include.credentials.where?.status || c.status === include.credentials.where.status)
            );
          }
          return copy;
        });
      }),
      create: vi.fn(async ({ data }: any) => {
        const row = {
          id: data.id ?? uuid(),
          approxLat: null,
          approxLng: null,
          adultConfirmedAt: null,
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.workers.set(row.id, row);
        return row;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const existing = store.workers.get(where.id);
        const updated = { ...existing, ...data, updatedAt: now() };
        store.workers.set(updated.id, updated);
        return updated;
      }),
    },
    skillClaim: {
      findUnique: vi.fn(async ({ where, include }: any) =>
        enrichSkillClaim(store.skillClaims.get(where.id) ?? null, include)
      ),
      findFirst: vi.fn(async ({ where }: any) => {
        return (
          Array.from(store.skillClaims.values()).find(
            (c) =>
              (!where.workerProfileId || c.workerProfileId === where.workerProfileId) &&
              (!where.skillCode || c.skillCode === where.skillCode)
          ) ?? null
        );
      }),
      findMany: vi.fn(async ({ where, include }: any = {}) => {
        const rows = Array.from(store.skillClaims.values()).filter(
          (c) => !where?.workerProfileId || c.workerProfileId === where.workerProfileId
        );
        return rows.map((c) => enrichSkillClaim(c, include));
      }),
      upsert: vi.fn(async ({ where, create, update }: any) => {
        const key = where.workerProfileId_tradeCode_skillCode;
        const existing = Array.from(store.skillClaims.values()).find(
          (c) =>
            c.workerProfileId === key.workerProfileId &&
            c.tradeCode === key.tradeCode &&
            c.skillCode === key.skillCode
        );
        if (existing) {
          const cleanUpdate = Object.fromEntries(
            Object.entries(update).filter(([, v]) => v !== undefined)
          );
          const next = { ...existing, ...cleanUpdate, updatedAt: now() };
          store.skillClaims.set(next.id, next);
          return next;
        }
        const created = {
          id: uuid(),
          claimType: 'CUSTOM_MANUAL',
          selfDeclaredYears: null,
          selfDescription: null,
          latestAttemptId: null,
          verifiedCredentialId: null,
          createdAt: now(),
          updatedAt: now(),
          ...create,
        };
        store.skillClaims.set(created.id, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const existing = store.skillClaims.get(where.id);
        const next = { ...existing, ...data, updatedAt: now() };
        store.skillClaims.set(next.id, next);
        return next;
      }),
    },
    kaushalLearningRecord: {
      findMany: vi.fn(async ({ where }: any) =>
        Array.from(store.learningRecords.values()).filter(
          (r) => !where?.workerProfileId || r.workerProfileId === where.workerProfileId
        )
      ),
    },
    assessmentAttempt: {
      findMany: vi.fn(async ({ where, include }: any = {}) => {
        let rows = Array.from(store.attempts.values());
        if (where?.workerProfileId) {
          rows = rows.filter((a) => a.workerProfileId === where.workerProfileId);
        }
        return rows.map((a) => ({
          ...a,
          evidenceAssets: include?.evidenceAssets
            ? Array.from(store.evidenceAssets.values()).filter((ev) => ev.attemptId === a.id)
            : undefined,
          aiObservations: include?.aiObservations ? [] : undefined,
          assessorDecisions: include?.assessorDecisions ? [] : undefined,
        }));
      }),
    },
    evidenceAsset: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return store.evidenceAssets.get(where.id) ?? null;
        if (where.clientAssetId) {
          return (
            Array.from(store.evidenceAssets.values()).find(
              (a) => a.clientAssetId === where.clientAssetId
            ) ?? null
          );
        }
        return null;
      }),
      findMany: vi.fn(async ({ where, include, take }: any = {}) => {
        let rows = Array.from(store.evidenceAssets.values());
        if (where?.attemptId) {
          rows = rows.filter((a) => a.attemptId === where.attemptId);
        }
        if (where?.sha256Hash) {
          rows = rows.filter((a) => a.sha256Hash === where.sha256Hash);
        }
        if (where?.mediaType) {
          rows = rows.filter((a) => a.mediaType === where.mediaType);
        }
        if (where?.skillClaimId?.in) {
          const allowed = new Set(where.skillClaimId.in);
          rows = rows.filter((a) => a.skillClaimId && allowed.has(a.skillClaimId));
        } else if (typeof where?.skillClaimId === 'string') {
          rows = rows.filter((a) => a.skillClaimId === where.skillClaimId);
        }
        if (typeof take === 'number') {
          rows = rows.slice(0, take);
        }
        return rows.map((a) => enrichEvidenceAsset(a, include));
      }),
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          attemptId: null,
          skillClaimId: null,
          clientAssetId: null,
          stepId: null,
          sizeBytes: null,
          durationSec: null,
          captureSource: 'FILE_UPLOAD',
          perceptualHashes: null,
          verificationReport: null,
          capturedAt: null,
          uploadedAt: null,
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.evidenceAssets.set(created.id, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const existing = store.evidenceAssets.get(where.id);
        const updated = { ...existing, ...data, updatedAt: now() };
        store.evidenceAssets.set(updated.id, updated);
        return updated;
      }),
    },
    credentialRecord: {
      findMany: vi.fn(async ({ where, include }: any) => {
        let rows = Array.from(store.credentials.values());
        if (where?.workerProfileId) {
          rows = rows.filter((c) => c.workerProfileId === where.workerProfileId);
        }
        if (where?.status) {
          rows = rows.filter((c) => c.status === where.status);
        }
        return rows.map((c) =>
          include?.workerProfile
            ? { ...c, workerProfile: store.workers.get(c.workerProfileId) ?? null }
            : c
        );
      }),
    },
    employerAccount: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return store.employers.get(where.id) ?? null;
        if (where.accountId) {
          return (
            Array.from(store.employers.values()).find((e) => e.accountId === where.accountId) ?? null
          );
        }
        return null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          approxLat: null,
          approxLng: null,
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.employers.set(created.id, created);
        return created;
      }),
    },
    jobPosting: {
      findUnique: vi.fn(async ({ where }: any) => store.jobPostings.get(where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          approxLat: null,
          approxLng: null,
          compensationMinInr: null,
          compensationMaxInr: null,
          compensationUnit: null,
          preferredLanguage: null,
          expiresAt: null,
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.jobPostings.set(created.id, created);
        return created;
      }),
    },
    shareGrant: {
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          jobPostingId: null,
          expiresAt: null,
          revokedAt: null,
          grantedAt: now(),
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.shareGrants.set(created.id, created);
        return created;
      }),
    },
    jobApplication: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return store.jobApplications.get(where.id) ?? null;
        if (where.jobPostingId_workerProfileId) {
          const key = where.jobPostingId_workerProfileId;
          return (
            Array.from(store.jobApplications.values()).find(
              (a) => a.jobPostingId === key.jobPostingId && a.workerProfileId === key.workerProfileId
            ) ?? null
          );
        }
        return null;
      }),
      findMany: vi.fn(async ({ where, include }: any) => {
        const rows = Array.from(store.jobApplications.values()).filter(
          (a) => !where?.jobPostingId || a.jobPostingId === where.jobPostingId
        );
        return rows.map((a) => {
          const copy = { ...a };
          if (include?.workerProfile) {
            copy.workerProfile = store.workers.get(a.workerProfileId) ?? null;
          }
          if (include?.shareGrant) {
            copy.shareGrant = a.shareGrantId ? store.shareGrants.get(a.shareGrantId) ?? null : null;
          }
          return copy;
        });
      }),
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          shareGrantId: null,
          coverNote: null,
          matchScore: null,
          matchExplanationJson: null,
          appliedAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.jobApplications.set(created.id, created);
        return created;
      }),
    },
    workEngagementRecord: {
      findMany: vi.fn(async ({ where }: any) =>
        Array.from(store.workEngagements.values()).filter(
          (e) => !where?.workerProfileId || e.workerProfileId === where.workerProfileId
        )
      ),
    },
  };

  return { mockStore: store, prismaMock: mock };
});

vi.mock('../shared/database/prisma', () => ({
  prisma: prismaMock,
  checkDatabaseConnection: vi.fn(async () => ({
    isHealthy: true,
    latencyMs: 1,
    activeSource: 'FALLBACK_LOCAL',
    primaryHealthy: false,
  })),
  disconnectDatabase: vi.fn(async () => undefined),
}));

import { createApp } from '../app';
import {
  analyzeFfprobeMetadata,
  comparePerceptualVectors,
  computeHammingDistance,
  inspectVideoMetadataWithFfprobe,
  kaushalService,
  kaushalVideoVerificationService,
} from '../modules/kaushal';

const SAMPLE_DHASH_VEC_A = [
  '0000000000000000',
  '1111111111111111',
  '2222222222222222',
  '3333333333333333',
  '4444444444444444',
];

// Each frame differs from SAMPLE_DHASH_VEC_A by exactly 4 bits in the lowest nibble
const SAMPLE_DHASH_VEC_A_4BIT_PERTURBED = [
  '000000000000000f',
  '111111111111111e',
  '222222222222222d',
  '333333333333333c',
  '444444444444444b',
];

// Distinct frames (>= 24 bits apart from every frame in SAMPLE_DHASH_VEC_A)
const SAMPLE_DHASH_VEC_DISTINCT = [
  'a5a5a5a5a5a5a5a5',
  '5a5a5a5a5a5a5a5a',
  'f0f0f0f0f0f0f0f0',
  '0f0f0f0f0f0f0f0f',
  '9696969696969696',
];

// 16 bits different from VEC_A and 12 bits different from VEC_A_4BIT_PERTURBED (> threshold 10)
const SAMPLE_DHASH_VEC_ABOVE_THRESHOLD = [
  '000000000000ffff',
  '111111111111eeee',
  '222222222222dddd',
  '333333333333cccc',
  '444444444444bbbb',
];

describe('GaonLab Kaushal Manual Skill Claims & 5-Layer Video Verification', () => {
  beforeEach(() => {
    for (const collection of Object.values(mockStore)) {
      collection.clear();
    }
    vi.clearAllMocks();
    mockStore.featureFlags.set('KAUSHAL_ENABLED', {
      key: 'KAUSHAL_ENABLED',
      isEnabledGlobally: true,
      enabledEnvironments: ['development', 'test', 'production'],
      allowedCategories: ['POST_SCHOOL'],
      allowedOrganisations: [],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('1. Bitwise dHash Hamming Distance & Container Forensics Primitives', () => {
    it('computes exact 64-bit Hamming distance and vector average minimum distance', () => {
      expect(computeHammingDistance('0000000000000000', '0000000000000000')).toBe(0);
      expect(computeHammingDistance('0000000000000000', '000000000000000f')).toBe(4);
      expect(computeHammingDistance('0000000000000000', 'ffffffffffffffff')).toBe(64);
      expect(
        comparePerceptualVectors(SAMPLE_DHASH_VEC_A, SAMPLE_DHASH_VEC_A_4BIT_PERTURBED)
      ).toBe(4);
      expect(comparePerceptualVectors(SAMPLE_DHASH_VEC_A, SAMPLE_DHASH_VEC_DISTINCT)).toBeGreaterThan(
        20
      );
    });

    it('gracefully skips ffprobe when input is missing or remote and flags editing muxers/stale creation_time when parsed', async () => {
      const skippedMissing = await inspectVideoMetadataWithFfprobe(undefined);
      expect(skippedMissing.inspected).toBe(false);
      expect(skippedMissing.metadataFlags).toContain('FFPROBE_UNAVAILABLE');

      const skippedRemote = await inspectVideoMetadataWithFfprobe(
        'https://storage.example.com/private/video.webm'
      );
      expect(skippedRemote.inspected).toBe(false);
      expect(skippedRemote.metadataFlags).toContain('FFPROBE_UNAVAILABLE');

      const analyzed = analyzeFfprobeMetadata(
        {
          format: {
            duration: '14.5',
            tags: {
              encoder: 'CapCut 3.8.0',
              creation_time: '2024-01-05T10:00:00.000Z',
            },
          },
          streams: [{ codec_type: 'video', duration: '14.5' }],
        },
        { challengeIssuedAtMs: Date.parse('2026-12-01T10:00:00.000Z') }
      );
      expect(analyzed.inspected).toBe(true);
      expect(analyzed.metadataFlags).toContain('EDITING_SOFTWARE_DETECTED');
      expect(analyzed.metadataFlags).toContain('STALE_CREATION_TIME');
    });
  });

  describe('2. 5-Layer Video Genuineness Pipeline', () => {
    it('flags cross-worker exact SHA-256 duplicates as FLAGGED_DUPLICATE_OR_SYNTHETIC', async () => {
      const workerA = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-dup-a',
        displayName: 'Ramesh A',
      });
      const workerB = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-dup-b',
        displayName: 'Suresh B',
      });

      const claimA = await kaushalService.addSkillClaim(workerA.id, {
        skillTitle: 'Solar Pump Wiring',
      });
      const challengeA = kaushalVideoVerificationService.issueCaptureChallenge(workerA.id);
      const proofA = await kaushalService.addSkillClaimVideoProof(claimA.id, {
        workerProfileId: workerA.id,
        storageKey: `claims/${workerA.id}/${claimA.id}/orig.webm`,
        sha256Hash: 'sha256-exact-shared-video-hash',
        captureSource: 'LIVE_CAMERA',
        challengeCode: challengeA.challengeCode,
        challengeToken: challengeA.challengeToken,
        perceptualHashes: SAMPLE_DHASH_VEC_A,
        durationSec: 12,
      });
      expect(proofA.verificationReport.verdict).toBe('HIGH_CONFIDENCE_ORIGINAL');

      const claimB = await kaushalService.addSkillClaim(workerB.id, {
        skillTitle: 'Solar Pump Wiring',
      });
      const challengeB = kaushalVideoVerificationService.issueCaptureChallenge(workerB.id);
      const proofB = await kaushalService.addSkillClaimVideoProof(claimB.id, {
        workerProfileId: workerB.id,
        storageKey: `claims/${workerB.id}/${claimB.id}/stolen.webm`,
        sha256Hash: 'sha256-exact-shared-video-hash',
        captureSource: 'LIVE_CAMERA',
        challengeCode: challengeB.challengeCode,
        challengeToken: challengeB.challengeToken,
        perceptualHashes: SAMPLE_DHASH_VEC_DISTINCT,
        durationSec: 12,
      });

      expect(proofB.verificationReport.verdict).toBe('FLAGGED_DUPLICATE_OR_SYNTHETIC');
      expect(proofB.verificationReport.exactDuplicateOfAssetId).toBe(proofA.asset.id);
      expect(
        proofB.verificationReport.signals.some(
          (s) => s.code === 'CROSS_WORKER_EXACT_DUPLICATE' && s.severity === 'FLAG'
        )
      ).toBe(true);
    });

    it('flags cross-worker perceptual dHash match (4 bits different) even when SHA-256 differs', async () => {
      const workerA = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-perc-a',
        displayName: 'Meena K',
      });
      const workerB = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-perc-b',
        displayName: 'Arjun P',
      });

      const claimA = await kaushalService.addSkillClaim(workerA.id, {
        skillTitle: 'Motor Winding',
      });
      const challengeA = kaushalVideoVerificationService.issueCaptureChallenge(workerA.id);
      const proofA = await kaushalService.addSkillClaimVideoProof(claimA.id, {
        workerProfileId: workerA.id,
        storageKey: `claims/${workerA.id}/${claimA.id}/motor-orig.webm`,
        sha256Hash: 'sha256-original-motor-bytes',
        captureSource: 'LIVE_CAMERA',
        challengeCode: challengeA.challengeCode,
        challengeToken: challengeA.challengeToken,
        perceptualHashes: SAMPLE_DHASH_VEC_A,
        durationSec: 15,
      });

      // Same-worker re-submission does NOT self-flag as cross-worker duplicate
      const selfReport = await kaushalVideoVerificationService.verifyVideoProof({
        workerProfileId: workerA.id,
        sha256Hash: 'sha256-original-motor-bytes',
        captureSource: 'LIVE_CAMERA',
        challengeCode: challengeA.challengeCode,
        challengeToken: challengeA.challengeToken,
        perceptualHashes: SAMPLE_DHASH_VEC_A,
        durationSec: 15,
      });
      expect(selfReport.verdict).toBe('HIGH_CONFIDENCE_ORIGINAL');

      const claimB = await kaushalService.addSkillClaim(workerB.id, {
        skillTitle: 'Motor Rewinding',
      });
      const challengeB = kaushalVideoVerificationService.issueCaptureChallenge(workerB.id);
      const proofB = await kaushalService.addSkillClaimVideoProof(claimB.id, {
        workerProfileId: workerB.id,
        storageKey: `claims/${workerB.id}/${claimB.id}/motor-whatsapp.mp4`,
        sha256Hash: 'sha256-reencoded-whatsapp-bytes',
        captureSource: 'LIVE_CAMERA',
        challengeCode: challengeB.challengeCode,
        challengeToken: challengeB.challengeToken,
        perceptualHashes: SAMPLE_DHASH_VEC_A_4BIT_PERTURBED,
        durationSec: 14,
      });

      expect(proofB.verificationReport.verdict).toBe('FLAGGED_DUPLICATE_OR_SYNTHETIC');
      expect(proofB.verificationReport.exactDuplicateOfAssetId).toBeUndefined();
      expect(proofB.verificationReport.perceptualMatchAssetId).toBe(proofA.asset.id);
      expect(proofB.verificationReport.perceptualHammingDistance).toBe(4);
      expect(
        proofB.verificationReport.signals.some(
          (s) => s.code === 'CROSS_WORKER_PERCEPTUAL_MATCH' && s.severity === 'FLAG'
        )
      ).toBe(true);

      // Boundary check: 16 bits from proofA and 12 bits from proofB (> 10 threshold) is NOT flagged
      const workerC = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-perc-c',
        displayName: 'Deepa S',
      });
      const challengeC = kaushalVideoVerificationService.issueCaptureChallenge(workerC.id);
      const reportC = await kaushalVideoVerificationService.verifyVideoProof({
        workerProfileId: workerC.id,
        sha256Hash: 'sha256-distinct-motor-work',
        captureSource: 'LIVE_CAMERA',
        challengeCode: challengeC.challengeCode,
        challengeToken: challengeC.challengeToken,
        perceptualHashes: SAMPLE_DHASH_VEC_ABOVE_THRESHOLD,
        durationSec: 15,
      });
      expect(reportC.verdict).toBe('HIGH_CONFIDENCE_ORIGINAL');
    });

    it('returns HIGH_CONFIDENCE_ORIGINAL for valid LIVE_CAMERA capture with signed challenge and unique hashes', async () => {
      const worker = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-orig-1',
        displayName: 'Kavya N',
      });
      const challenge = kaushalVideoVerificationService.issueCaptureChallenge(worker.id);
      expect(challenge.challengeCode).toMatch(/^GL-[0-9A-F]{4}$/);

      const report = await kaushalVideoVerificationService.verifyVideoProof({
        workerProfileId: worker.id,
        sha256Hash: 'sha256-unique-live-recording-001',
        perceptualHashes: SAMPLE_DHASH_VEC_A,
        captureSource: 'LIVE_CAMERA',
        challengeCode: challenge.challengeCode,
        challengeToken: challenge.challengeToken,
        durationSec: 18,
      });

      expect(report.verdict).toBe('HIGH_CONFIDENCE_ORIGINAL');
      expect(report.score).toBe(100);
      expect(report.challengeMatched).toBe(true);
      expect(report.challengeCode).toBe(challenge.challengeCode);
      expect(report.captureSource).toBe('LIVE_CAMERA');
    });

    it('routes FILE_UPLOAD and forged/expired LIVE_CAMERA challenge tokens to NEEDS_ASSESSOR_REVIEW', async () => {
      const worker = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-review-1',
        displayName: 'Basavaraj T',
      });

      // 1. FILE_UPLOAD
      const uploadReport = await kaushalVideoVerificationService.verifyVideoProof({
        workerProfileId: worker.id,
        sha256Hash: 'sha256-gallery-upload-001',
        perceptualHashes: SAMPLE_DHASH_VEC_A,
        captureSource: 'FILE_UPLOAD',
        durationSec: 10,
      });
      expect(uploadReport.verdict).toBe('NEEDS_ASSESSOR_REVIEW');
      expect(uploadReport.challengeMatched).toBe(false);
      expect(
        uploadReport.signals.some(
          (s) => s.code === 'FILE_UPLOAD_LOWER_ASSURANCE' && s.severity === 'WARN'
        )
      ).toBe(true);

      // 2. Forged challengeToken
      const forgedReport = await kaushalVideoVerificationService.verifyVideoProof({
        workerProfileId: worker.id,
        sha256Hash: 'sha256-forged-token-001',
        perceptualHashes: SAMPLE_DHASH_VEC_DISTINCT,
        captureSource: 'LIVE_CAMERA',
        challengeCode: 'GL-ABCD',
        challengeToken: 'ZmFrZS1wYXlsb2Fk.ZmFrZS1zaWc',
        durationSec: 10,
      });
      expect(forgedReport.verdict).toBe('NEEDS_ASSESSOR_REVIEW');
      expect(forgedReport.challengeMatched).toBe(false);
      expect(
        forgedReport.signals.some((s) => s.code === 'INVALID_OR_EXPIRED_CHALLENGE')
      ).toBe(true);

      // 3. Expired challengeToken (> 15 min)
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
      const issued = kaushalVideoVerificationService.issueCaptureChallenge(worker.id);
      vi.setSystemTime(new Date('2026-12-01T10:16:00.000Z'));

      const expiredReport = await kaushalVideoVerificationService.verifyVideoProof({
        workerProfileId: worker.id,
        sha256Hash: 'sha256-expired-token-001',
        perceptualHashes: SAMPLE_DHASH_VEC_DISTINCT,
        captureSource: 'LIVE_CAMERA',
        challengeCode: issued.challengeCode,
        challengeToken: issued.challengeToken,
        durationSec: 10,
      });
      expect(expiredReport.verdict).toBe('NEEDS_ASSESSOR_REVIEW');
      expect(expiredReport.challengeMatched).toBe(false);
      expect(
        expiredReport.signals.some((s) => s.code === 'INVALID_OR_EXPIRED_CHALLENGE')
      ).toBe(true);
    });
  });

  describe('3. Manual Skill Claims, Video Proof Endpoints, Passport & Employer Packet', () => {
    it('creates a free-text manual claim without skillCode, attaches video proof via API, and surfaces it in Passport and Employer Applicants', async () => {
      const app = createApp();

      // Create manual skill claim without skillCode, tradeCode, or tradeName
      const claimRes = await request(app)
        .post('/api/v1/kaushal/workers/me/claims')
        .send({
          accountId: 'wrk-manual-e2e',
          skillTitle: 'Solar Water Pump Wiring',
          selfDeclaredYears: 4,
          selfDescription: 'Installs and maintains DC solar borewell controllers',
        });

      expect(claimRes.status).toBe(201);
      expect(claimRes.body.success).toBe(true);
      const claim = claimRes.body.data;
      expect(claim.skillCode).toBe('solar-water-pump-wiring');
      expect(claim.tradeCode).toBe('GENERAL');
      expect(claim.tradeName).toBe('General / Custom Trade');
      expect(claim.claimType).toBe('CUSTOM_MANUAL');
      expect(claim.provenanceState).toBe('SELF_CLAIMED');

      // Request live video capture challenge
      const challengeRes = await request(app)
        .post('/api/v1/kaushal/workers/me/video-challenge')
        .send({ accountId: 'wrk-manual-e2e' });

      expect(challengeRes.status).toBe(201);
      const challenge = challengeRes.body.data;
      expect(challenge.challengeCode).toMatch(/^GL-[0-9A-F]{4}$/);
      expect(challenge.challengeToken).toContain('.');

      // Request signed upload URL for the skill claim
      const uploadUrlRes = await request(app)
        .post(`/api/v1/kaushal/workers/me/claims/${claim.id}/upload-url`)
        .send({
          accountId: 'wrk-manual-e2e',
          mimeType: 'video/webm',
        });

      expect(uploadUrlRes.status).toBe(201);
      expect(uploadUrlRes.body.data.storageKey).toContain(`claims/${claim.workerProfileId}/${claim.id}/`);
      expect(uploadUrlRes.body.data.uploadUrl).toContain('kaushal-evidence');

      // Register & verify video proof against the skill claim
      const proofRes = await request(app)
        .post(`/api/v1/kaushal/workers/me/claims/${claim.id}/video-proof`)
        .send({
          accountId: 'wrk-manual-e2e',
          storageKey: uploadUrlRes.body.data.storageKey,
          sha256Hash: 'sha256-solar-pump-live-001',
          mimeType: 'video/webm',
          durationSec: 20,
          captureSource: 'LIVE_CAMERA',
          challengeCode: challenge.challengeCode,
          challengeToken: challenge.challengeToken,
          perceptualHashes: SAMPLE_DHASH_VEC_A,
        });

      expect(proofRes.status).toBe(201);
      expect(proofRes.body.data.asset.skillClaimId).toBe(claim.id);
      expect(proofRes.body.data.asset.attemptId).toBeUndefined();
      expect(proofRes.body.data.asset.captureSource).toBe('LIVE_CAMERA');
      expect(proofRes.body.data.asset.perceptualFingerprint).toEqual(SAMPLE_DHASH_VEC_A);
      expect(proofRes.body.data.verificationReport.verdict).toBe('HIGH_CONFIDENCE_ORIGINAL');

      // Passport reflects EVIDENCE_SUBMITTED + proofVideos
      const passportRes = await request(app)
        .get('/api/v1/kaushal/workers/me/passport')
        .query({ accountId: 'wrk-manual-e2e' });

      expect(passportRes.status).toBe(200);
      const passportClaim = passportRes.body.data.selfClaims.find((c: any) => c.id === claim.id);
      expect(passportClaim).toBeDefined();
      expect(passportClaim.provenanceState).toBe('EVIDENCE_SUBMITTED');
      expect(passportClaim.proofVideos).toHaveLength(1);
      expect(passportClaim.proofVideos[0].verificationReport.verdict).toBe('HIGH_CONFIDENCE_ORIGINAL');

      // Employer job + worker application with EVIDENCE_PREVIEW surfaces claim-linked videoProofs
      const employer = await kaushalService.createOrGetEmployer({
        accountId: 'emp-solar-1',
        organizationName: 'Kaveri Solar Agro',
        district: 'Mandya',
        town: 'Maddur',
      });
      const job = await kaushalService.createJob({
        employerAccountId: employer.id,
        title: 'Solar Pump Technician',
        description: 'Install DC solar borewell pumps',
        tradeCode: 'GENERAL',
        requiredSkillCodes: ['solar-water-pump-wiring'],
        minimumProvenance: 'EVIDENCE_SUBMITTED',
        district: 'Mandya',
        town: 'Maddur',
      });

      await kaushalService.applyToJob(job.id, {
        workerProfileId: claim.workerProfileId,
        grantedScopes: ['PROFILE_SUMMARY', 'EVIDENCE_PREVIEW'],
      });

      const applicantsRes = await request(app)
        .get(`/api/v1/kaushal/employer/jobs/${job.id}/applicants`)
        .set('x-employer-id', employer.id);

      expect(applicantsRes.status).toBe(200);
      expect(applicantsRes.body.data).toHaveLength(1);
      const packet = applicantsRes.body.data[0];
      expect(packet.videoProofs).toHaveLength(1);
      expect(packet.videoProofs[0].skillClaimId).toBe(claim.id);
      expect(packet.videoProofs[0].captureSource).toBe('LIVE_CAMERA');
      expect(packet.videoProofs[0].verificationReport.verdict).toBe('HIGH_CONFIDENCE_ORIGINAL');
      expect(packet.videoProofUrls).toHaveLength(1);
      expect(packet.sharedSkillClaims[0].proofVideos).toHaveLength(1);

      // Consent isolation: applicant who withholds EVIDENCE_PREVIEW does not expose videoProofs
      const privateClaim = await kaushalService.addSkillClaim(
        (
          await kaushalService.getOrCreateWorkerProfile({
            accountId: 'wrk-private-claim',
            displayName: 'Nagesh R',
          })
        ).id,
        { skillTitle: 'Solar Water Pump Wiring' }
      );
      await kaushalService.addSkillClaimVideoProof(privateClaim.id, {
        workerProfileId: privateClaim.workerProfileId,
        storageKey: `claims/${privateClaim.workerProfileId}/${privateClaim.id}/private.webm`,
        sha256Hash: 'sha256-private-worker-video',
        captureSource: 'FILE_UPLOAD',
        perceptualHashes: SAMPLE_DHASH_VEC_DISTINCT,
        durationSec: 12,
      });
      await kaushalService.applyToJob(job.id, {
        workerProfileId: privateClaim.workerProfileId,
        grantedScopes: ['PROFILE_SUMMARY'],
      });
      const updatedApplicantsRes = await request(app)
        .get(`/api/v1/kaushal/employer/jobs/${job.id}/applicants`)
        .set('x-employer-id', employer.id);
      const privatePacket = updatedApplicantsRes.body.data.find(
        (p: any) => p.workerSummary.id === privateClaim.workerProfileId
      );
      expect(privatePacket).toBeDefined();
      expect(privatePacket.videoProofs).toBeUndefined();
      expect(privatePacket.videoProofUrls).toEqual([]);
      expect(privatePacket.sharedSkillClaims[0].proofVideos).toBeUndefined();
    });
  });
});
