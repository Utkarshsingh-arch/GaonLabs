import crypto from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockStore, learnerProfileTrap, guardianLinkTrap, prismaMock } = vi.hoisted(() => {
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

  const learnerTrap = vi.fn(() => {
    throw new Error('ISOLATION BREACH: Kaushal must never query prisma.learnerProfile');
  });
  const guardianTrap = vi.fn(() => {
    throw new Error('ISOLATION BREACH: Kaushal must never query prisma.guardianLink');
  });

  function enrichAttempt(attempt: any, include?: any) {
    if (!attempt) return null;
    const copy = { ...attempt };
    if (include?.workerProfile) {
      copy.workerProfile = store.workers.get(attempt.workerProfileId) ?? null;
    }
    if (include?.taskManifestVersion) {
      copy.taskManifestVersion = store.taskManifestVersions.get(attempt.taskManifestVersionId) ?? null;
    }
    if (include?.evidenceAssets) {
      copy.evidenceAssets = Array.from(store.evidenceAssets.values()).filter(
        (a) => a.attemptId === attempt.id
      );
    }
    if (include?.aiObservations) {
      copy.aiObservations = Array.from(store.aiObservations.values()).filter(
        (o) => o.attemptId === attempt.id
      );
    }
    if (include?.assessorDecisions) {
      copy.assessorDecisions = Array.from(store.assessorDecisions.values())
        .filter((d) => d.attemptId === attempt.id)
        .sort((a, b) => new Date(b.decidedAt).getTime() - new Date(a.decidedAt).getTime());
    }
    return copy;
  }

  const mock = {
    account: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return store.accounts.get(where.id) ?? null;
        return null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const row = { id: data.id ?? uuid(), createdAt: now(), updatedAt: now(), ...data };
        store.accounts.set(row.id, row);
        return row;
      }),
    },
    featureFlag: {
      findUnique: vi.fn(async ({ where }: any) => store.featureFlags.get(where.key) ?? null),
    },
    learnerProfile: {
      findUnique: learnerTrap,
      findFirst: learnerTrap,
      findMany: learnerTrap,
      create: learnerTrap,
    },
    guardianLink: {
      findUnique: guardianTrap,
      findFirst: guardianTrap,
      findMany: guardianTrap,
      create: guardianTrap,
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
      findFirst: vi.fn(async ({ where }: any) => {
        return (
          Array.from(store.skillClaims.values()).find(
            (c) =>
              (!where.workerProfileId || c.workerProfileId === where.workerProfileId) &&
              (!where.skillCode || c.skillCode === where.skillCode)
          ) ?? null
        );
      }),
      findUnique: vi.fn(async ({ where }: any) => store.skillClaims.get(where.id) ?? null),
      findMany: vi.fn(async ({ where }: any) =>
        Array.from(store.skillClaims.values()).filter(
          (c) => !where?.workerProfileId || c.workerProfileId === where.workerProfileId
        )
      ),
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
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return store.learningRecords.get(where.id) ?? null;
        if (where.clientRecordId) {
          return (
            Array.from(store.learningRecords.values()).find(
              (r) => r.clientRecordId === where.clientRecordId
            ) ?? null
          );
        }
        return null;
      }),
      findMany: vi.fn(async ({ where }: any) =>
        Array.from(store.learningRecords.values()).filter(
          (r) => !where?.workerProfileId || r.workerProfileId === where.workerProfileId
        )
      ),
      upsert: vi.fn(async ({ where, create, update }: any) => {
        const key = where.workerProfileId_moduleCode;
        const existing = Array.from(store.learningRecords.values()).find(
          (r) => r.workerProfileId === key.workerProfileId && r.moduleCode === key.moduleCode
        );
        if (existing) {
          const cleanUpdate = Object.fromEntries(
            Object.entries(update).filter(([, v]) => v !== undefined)
          );
          const next = { ...existing, ...cleanUpdate, updatedAt: now() };
          store.learningRecords.set(next.id, next);
          return next;
        }
        const created = {
          id: uuid(),
          clientRecordId: null,
          completedAt: null,
          createdAt: now(),
          updatedAt: now(),
          ...create,
        };
        store.learningRecords.set(created.id, created);
        return created;
      }),
    },
    taskManifestVersion: {
      upsert: vi.fn(async ({ where, create }: any) => {
        const key = where.taskCode_version;
        const existing = Array.from(store.taskManifestVersions.values()).find(
          (t) => t.taskCode === key.taskCode && t.version === key.version
        );
        if (existing) return existing;
        const created = {
          id: create.id ?? uuid(),
          createdAt: now(),
          updatedAt: now(),
          ...create,
        };
        store.taskManifestVersions.set(created.id, created);
        return created;
      }),
    },
    assessmentAttempt: {
      findUnique: vi.fn(async ({ where, include }: any) => {
        let found: any = null;
        if (where.id) found = store.attempts.get(where.id) ?? null;
        else if (where.clientAttemptId) {
          found =
            Array.from(store.attempts.values()).find(
              (a) => a.clientAttemptId === where.clientAttemptId
            ) ?? null;
        }
        return enrichAttempt(found, include);
      }),
      findMany: vi.fn(async ({ where, include }: any = {}) => {
        let rows = Array.from(store.attempts.values());
        if (where?.workerProfileId) {
          rows = rows.filter((a) => a.workerProfileId === where.workerProfileId);
        }
        if (where?.tradeCode) {
          rows = rows.filter((a) => a.tradeCode === where.tradeCode);
        }
        if (where?.status?.in) {
          rows = rows.filter((a) => where.status.in.includes(a.status));
        }
        return rows.map((r) => enrichAttempt(r, include));
      }),
      create: vi.fn(async ({ data, include }: any) => {
        const created = {
          id: data.id ?? uuid(),
          skillClaimId: null,
          deviceId: null,
          offlineCreatedAt: null,
          submittedAt: null,
          assessedAt: null,
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.attempts.set(created.id, created);
        return enrichAttempt(created, include);
      }),
      update: vi.fn(async ({ where, data, include }: any) => {
        const existing = store.attempts.get(where.id);
        const updated = { ...existing, ...data, updatedAt: now() };
        store.attempts.set(updated.id, updated);
        return enrichAttempt(updated, include);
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
      findMany: vi.fn(async ({ where }: any) =>
        Array.from(store.evidenceAssets.values()).filter(
          (a) => !where?.attemptId || a.attemptId === where.attemptId
        )
      ),
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          clientAssetId: null,
          stepId: null,
          sizeBytes: null,
          durationSec: null,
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
      updateMany: vi.fn(async ({ where, data }: any) => {
        let count = 0;
        for (const [id, asset] of store.evidenceAssets.entries()) {
          if (!where?.attemptId || asset.attemptId === where.attemptId) {
            store.evidenceAssets.set(id, { ...asset, ...data, updatedAt: now() });
            count += 1;
          }
        }
        return { count };
      }),
    },
    kaushalJob: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return store.kaushalJobs.get(where.id) ?? null;
        if (where.idempotencyKey) {
          return (
            Array.from(store.kaushalJobs.values()).find(
              (j) => j.idempotencyKey === where.idempotencyKey
            ) ?? null
          );
        }
        return null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          resultJson: null,
          attempts: 0,
          maxAttempts: 3,
          runAfter: now(),
          lockedAt: null,
          lockedBy: null,
          lastError: null,
          completedAt: null,
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.kaushalJobs.set(created.id, created);
        return created;
      }),
    },
    aIObservation: {
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          evidenceAssetId: null,
          challengeCodeMatched: null,
          confidenceScore: null,
          rawOutputJson: null,
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.aiObservations.set(created.id, created);
        return created;
      }),
    },
    assessorDecision: {
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          improvementGuidance: null,
          decidedAt: now(),
          createdAt: now(),
          ...data,
        };
        store.assessorDecisions.set(created.id, created);
        return created;
      }),
    },
    credentialRecord: {
      findFirst: vi.fn(async ({ where, include }: any) => {
        const orList = where?.OR ?? [where];
        const found =
          Array.from(store.credentials.values()).find((c) =>
            orList.some(
              (cond: any) =>
                (cond.id && c.id === cond.id) ||
                (cond.credentialCode && c.credentialCode === cond.credentialCode)
            )
          ) ?? null;
        if (!found) return null;
        return include?.workerProfile
          ? { ...found, workerProfile: store.workers.get(found.workerProfileId) ?? null }
          : found;
      }),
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
      create: vi.fn(async ({ data, include }: any) => {
        const created = {
          id: uuid(),
          skillClaimId: null,
          attemptId: null,
          issuerAccountId: null,
          assessorDecisionId: null,
          expiresAt: null,
          revokedAt: null,
          revocationReason: null,
          issuedAt: now(),
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.credentials.set(created.id, created);
        return include?.workerProfile
          ? { ...created, workerProfile: store.workers.get(created.workerProfileId) ?? null }
          : created;
      }),
    },
    employerAccount: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return store.employers.get(where.id) ?? null;
        if (where.accountId) {
          return (
            Array.from(store.employers.values()).find((e) => e.accountId === where.accountId) ??
            null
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
      findMany: vi.fn(async ({ where }: any = {}) => {
        let rows = Array.from(store.jobPostings.values());
        if (where?.tradeCode) rows = rows.filter((j) => j.tradeCode === where.tradeCode);
        if (where?.district) rows = rows.filter((j) => j.district === where.district);
        if (where?.status) rows = rows.filter((j) => j.status === where.status);
        return rows;
      }),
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
      update: vi.fn(async ({ where, data }: any) => {
        const existing = store.jobPostings.get(where.id);
        const updated = { ...existing, ...data, updatedAt: now() };
        store.jobPostings.set(updated.id, updated);
        return updated;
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
      findUnique: vi.fn(async ({ where, include }: any) => {
        let found: any = null;
        if (where.id) found = store.jobApplications.get(where.id) ?? null;
        else if (where.jobPostingId_workerProfileId) {
          const key = where.jobPostingId_workerProfileId;
          found =
            Array.from(store.jobApplications.values()).find(
              (a) => a.jobPostingId === key.jobPostingId && a.workerProfileId === key.workerProfileId
            ) ?? null;
        }
        if (!found) return null;
        const copy = { ...found };
        if (include?.shareGrant) {
          copy.shareGrant = found.shareGrantId ? store.shareGrants.get(found.shareGrantId) ?? null : null;
        }
        if (include?.jobPosting) {
          copy.jobPosting = store.jobPostings.get(found.jobPostingId) ?? null;
        }
        if (include?.workEngagement) {
          copy.workEngagement =
            Array.from(store.workEngagements.values()).find(
              (e) => e.jobApplicationId === found.id
            ) ?? null;
        }
        return copy;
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
      update: vi.fn(async ({ where, data }: any) => {
        const existing = store.jobApplications.get(where.id);
        const updated = { ...existing, ...data, updatedAt: now() };
        store.jobApplications.set(updated.id, updated);
        return updated;
      }),
    },
    workEngagementRecord: {
      findMany: vi.fn(async ({ where }: any) =>
        Array.from(store.workEngagements.values()).filter(
          (e) => !where?.workerProfileId || e.workerProfileId === where.workerProfileId
        )
      ),
      findUnique: vi.fn(async ({ where }: any) => store.workEngagements.get(where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const created = {
          id: uuid(),
          jobPostingId: null,
          jobApplicationId: null,
          completedAt: null,
          employerConfirmedAt: null,
          workerConfirmedAt: null,
          employerFeedback: null,
          rating: null,
          startedAt: now(),
          createdAt: now(),
          updatedAt: now(),
          ...data,
        };
        store.workEngagements.set(created.id, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const existing = store.workEngagements.get(where.id);
        const updated = { ...existing, ...data, updatedAt: now() };
        store.workEngagements.set(updated.id, updated);
        return updated;
      }),
    },
  };

  return {
    mockStore: store,
    learnerProfileTrap: learnerTrap,
    guardianLinkTrap: guardianTrap,
    prismaMock: mock,
  };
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
  kaushalCredentialsService,
  kaushalManifestLoader,
  kaushalService,
  parseKaushalTaskManifest,
} from '../modules/kaushal';
import { featureCatalogueService } from '../modules/feature-catalogue/feature-catalogue.service';

describe('GaonLab Kaushal Phase 2 Backend Module', () => {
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

  describe('1. Task Manifest Loading & Zod Validation', () => {
    it('loads and validates pilot two-way-switch.json with de-energised safety rules, ordered steps, and rubric criteria', async () => {
      const manifests = await kaushalManifestLoader.loadAllManifests(true);
      expect(manifests.length).toBeGreaterThanOrEqual(1);

      const twoWay = manifests.find((m) => m.id === 'kaushal-elec-two-way-switch');
      expect(twoWay).toBeDefined();
      expect(twoWay?.version).toBe('1.0.0');
      expect(twoWay?.trade).toBe('Electrical');
      expect(twoWay?.competencyId).toBe('elec-two-way-switch-training-board');
      expect(twoWay?.assessmentMode).toBe('PRACTICAL');
      expect(twoWay?.safetyRequirements.some((r) => /de-energised|0\s*v/i.test(r))).toBe(true);

      const orders = twoWay!.steps.map((s) => s.stepOrder);
      expect(orders).toEqual([1, 2, 3, 4, 5]);
      expect(twoWay!.steps.every((s) => ['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT'].includes(s.requiredEvidenceType))).toBe(true);
      expect(twoWay!.rubricCriteria.some((c) => c.isCriticalSafetyCheck)).toBe(true);

      const app = createApp();
      const res = await request(app).get('/api/v1/kaushal/tasks/kaushal-elec-two-way-switch');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe('kaushal-elec-two-way-switch');
    });

    it('rejects malformed task manifests failing Zod schema or step/rubric invariants', async () => {
      const valid = await kaushalManifestLoader.getManifestByIdOrCode('kaushal-elec-two-way-switch');
      expect(valid).not.toBeNull();

      expect(() =>
        parseKaushalTaskManifest({
          ...valid,
          safetyRequirements: [],
        })
      ).toThrow();

      expect(() =>
        parseKaushalTaskManifest({
          ...valid,
          rubricCriteria: [
            {
              ...valid!.rubricCriteria[0],
              evidenceStepIds: ['non-existent-step'],
            },
          ],
        })
      ).toThrow();
    });
  });

  describe('2. Ed25519 Credential Signing & Verification', () => {
    it('signs credentials with GaonLab Kaushal Pilot non-accredited metadata and catches tampered payloads and revocations', () => {
      const signed = kaushalCredentialsService.signCredential({
        credentialCode: 'KSH-ELEC-2026-AB12CD',
        workerProfileId: 'worker-1',
        workerDisplayName: 'Ramesh Gowda',
        tradeCode: 'ELECTRICAL',
        tradeName: 'Electrical',
        skillCode: 'elec-two-way-switch-training-board',
        skillTitle: 'Two-Way Switch Circuit Wiring',
        assessorDecisionId: 'dec-1',
        attemptId: 'att-1',
      });

      expect(signed.algorithm).toBe('Ed25519');
      expect(signed.issuer).toBe('GaonLab Kaushal Pilot');
      expect(signed.accreditationStatus).toBe('NON_ACCREDITED_PILOT');
      expect(signed.isGovernmentAccredited).toBe(false);

      const validResult = kaushalCredentialsService.verifyCredential({
        credentialCode: signed.payload.credentialCode,
        payload: signed.payload,
        payloadHash: signed.payloadHash,
        signature: signed.signature,
        status: 'ACTIVE',
      });
      expect(validResult.isValid).toBe(true);
      expect(validResult.signatureVerified).toBe(true);
      expect(validResult.issuer).toBe('GaonLab Kaushal Pilot');
      expect(validResult.isGovernmentAccredited).toBe(false);

      const tamperedPayload = {
        ...signed.payload,
        skillTitle: 'High-Voltage Substation Engineering',
      };
      const tamperedResult = kaushalCredentialsService.verifyCredential({
        credentialCode: signed.payload.credentialCode,
        payload: tamperedPayload,
        payloadHash: signed.payloadHash,
        signature: signed.signature,
        status: 'ACTIVE',
      });
      expect(tamperedResult.isValid).toBe(false);
      expect(tamperedResult.signatureVerified).toBe(false);

      const tamperedSignatureResult = kaushalCredentialsService.verifyCredential({
        credentialCode: signed.payload.credentialCode,
        payload: signed.payload,
        payloadHash: signed.payloadHash,
        signature: 'AAAA' + signed.signature.slice(4),
        status: 'ACTIVE',
      });
      expect(tamperedSignatureResult.isValid).toBe(false);
      expect(tamperedSignatureResult.signatureVerified).toBe(false);

      const revokedResult = kaushalCredentialsService.verifyCredential({
        credentialCode: signed.payload.credentialCode,
        payload: signed.payload,
        payloadHash: signed.payloadHash,
        signature: signed.signature,
        status: 'REVOKED',
        revokedAt: new Date().toISOString(),
        revocationReason: 'Assessor audit correction',
      });
      expect(revokedResult.isValid).toBe(false);
      expect(revokedResult.signatureVerified).toBe(true);
      expect(revokedResult.failureReason).toContain('Assessor audit correction');
    });
  });

  describe('3. Explainable Job Matching & Skill-Gap Learning Links', () => {
    it('distinguishes mandatory-met vs missing-mandatory vs self-claimed and computes centroid distance & topic links', async () => {
      const employer = await kaushalService.createOrGetEmployer({
        accountId: 'emp-acc-1',
        organizationName: 'Kaveri Rural Electricals',
        district: 'Mandya',
        town: 'Maddur',
        approxLat: 12.584,
        approxLng: 77.044,
      });

      const job = await kaushalService.createJob({
        employerAccountId: employer.id,
        title: 'Two-Way Switch & MCB Technician',
        description: 'Residential board wiring in Maddur',
        tradeCode: 'ELECTRICAL',
        requiredSkillCodes: ['elec-two-way-switch-training-board', 'elec-mcb-db-installation'],
        minimumProvenance: 'ASSESSOR_VERIFIED',
        district: 'Mandya',
        town: 'Maddur',
        approxLat: 12.584,
        approxLng: 77.044,
      });

      const workerVerified = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-acc-verified',
        displayName: 'Savitha K',
        district: 'Mandya',
        town: 'Maddur',
        approxLat: 12.592,
        approxLng: 77.051,
        availabilityStatus: 'AVAILABLE',
      });

      const signed = kaushalCredentialsService.signCredential({
        credentialCode: 'KSH-ELEC-2026-VER001',
        workerProfileId: workerVerified.id,
        workerDisplayName: workerVerified.displayName,
        tradeCode: 'ELECTRICAL',
        tradeName: 'Electrical',
        skillCode: 'elec-two-way-switch-training-board',
        skillTitle: 'Two-Way Switch Circuit Wiring',
      });
      await prismaMock.credentialRecord.create({
        data: {
          credentialCode: signed.payload.credentialCode,
          workerProfileId: workerVerified.id,
          tradeCode: 'ELECTRICAL',
          tradeName: 'Electrical',
          skillCode: 'elec-two-way-switch-training-board',
          skillTitle: 'Two-Way Switch Circuit Wiring',
          provenanceState: 'ASSESSOR_VERIFIED',
          status: 'ACTIVE',
          payloadJson: signed.payload,
          payloadHash: signed.payloadHash,
          signature: signed.signature,
        },
      });

      const workerSelfClaimed = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-acc-self',
        displayName: 'Manjunath R',
        district: 'Mandya',
        town: 'Maddur',
        approxLat: 12.586,
        approxLng: 77.046,
        availabilityStatus: 'AVAILABLE',
      });
      await kaushalService.addSkillClaim(workerSelfClaimed.id, {
        tradeCode: 'ELECTRICAL',
        tradeName: 'Electrical',
        skillCode: 'elec-two-way-switch-training-board',
        skillTitle: 'Two-Way Switch Circuit Wiring',
        selfDeclaredYears: 2,
      });

      const workerMissing = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-acc-none',
        displayName: 'Prakash D',
        district: 'Mysuru',
        town: 'Nanjangud',
        approxLat: 12.119,
        approxLng: 76.68,
        availabilityStatus: 'ENGAGED',
      });

      const matches = await kaushalService.getJobMatches(job.id, {
        preferredSkillCodes: ['elec-earthing-testing'],
      });

      expect(matches).toHaveLength(3);
      expect(matches[0].workerProfile.id).toBe(workerVerified.id);
      expect(matches[1].workerProfile.id).toBe(workerSelfClaimed.id);
      expect(matches[2].workerProfile.id).toBe(workerMissing.id);

      const verifiedExp = matches[0].matchExplanation;
      expect(verifiedExp.mandatoryMet).toEqual(['elec-two-way-switch-training-board']);
      expect(verifiedExp.missingMandatory).toEqual(['elec-mcb-db-installation']);
      expect(verifiedExp.selfClaimedOnly).toEqual([]);
      expect(verifiedExp.distanceKm).toBeGreaterThan(0);
      expect(verifiedExp.distanceKm).toBeLessThan(5);
      expect(verifiedExp.locationMatch).toBe('SAME_TOWN');
      expect(verifiedExp.learningTopicLinks?.some((l) => l.skillCode === 'elec-mcb-db-installation')).toBe(true);

      const selfExp = matches[1].matchExplanation;
      expect(selfExp.mandatoryMet).toEqual([]);
      expect(selfExp.selfClaimedOnly).toEqual(['elec-two-way-switch-training-board']);
      expect(selfExp.missingMandatory).toEqual([
        'elec-two-way-switch-training-board',
        'elec-mcb-db-installation',
      ]);
      expect(
        selfExp.matchedSkills.find((s) => s.skillCode === 'elec-two-way-switch-training-board')
      ).toMatchObject({
        provenanceState: 'SELF_CLAIMED',
        meetsMinimum: false,
      });

      const noneExp = matches[2].matchExplanation;
      expect(noneExp.missingSkills).toEqual([
        'elec-two-way-switch-training-board',
        'elec-mcb-db-installation',
      ]);
      expect(noneExp.availabilityMatch).toBe(false);
      expect(noneExp.locationMatch).toBe('REGIONAL');
    });
  });

  describe('4. Isolation Boundary & Worker-Authorized Share Grants', () => {
    it('never queries learnerProfile or guardianLink and omits academicPerformance when shareAcademicPerformance is false', async () => {
      const employer = await kaushalService.createOrGetEmployer({
        accountId: 'emp-iso-1',
        organizationName: 'Rural Grid Services',
        district: 'Mandya',
        town: 'Maddur',
      });

      const job = await kaushalService.createJob({
        employerAccountId: employer.id,
        title: 'Village Electrician',
        description: 'Maintain two-way switch boards',
        tradeCode: 'ELECTRICAL',
        requiredSkillCodes: ['elec-two-way-switch-training-board'],
        district: 'Mandya',
        town: 'Maddur',
      });

      const workerPrivate = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-iso-private',
        displayName: 'Kavitha M',
        district: 'Mandya',
        town: 'Maddur',
      });
      await kaushalService.addLearningRecord(workerPrivate.id, {
        moduleCode: 'KAUSHAL_ELEC_SAFETY_01',
        tradeCode: 'ELECTRICAL',
        title: 'Electrical Isolation Safety',
        completionPercent: 100,
        status: 'COMPLETED',
      });

      const attempt = await kaushalService.reconcileAttempt({
        clientAttemptId: 'att-iso-1',
        taskId: 'kaushal-elec-two-way-switch',
        workerProfileId: workerPrivate.id,
      });
      await kaushalService.createEvidenceUploadUrl(attempt.id, {
        stepId: 'step-4-continuity-verification',
        mediaType: 'VIDEO',
        mimeType: 'video/mp4',
        sha256Hash: 'abc123def456',
      });
      await kaushalService.submitAttemptForReview(attempt.id);
      await kaushalService.recordAssessorDecision(attempt.id, {
        assessorAccountId: 'assessor-1',
        outcome: 'PASS',
        rubricEvaluations: [
          { criterionId: 'crit-1-deenergised-isolation', met: true },
          { criterionId: 'crit-2-clean-terminations', met: true },
        ],
        rationale: 'Verified de-energised 0V check and all 4 switch combinations.',
        challengeVerified: true,
      });

      const workerSharedAcademic = await kaushalService.getOrCreateWorkerProfile({
        accountId: 'wrk-iso-shared',
        displayName: 'Deepak S',
        district: 'Mandya',
        town: 'Maddur',
      });
      await kaushalService.addLearningRecord(workerSharedAcademic.id, {
        moduleCode: 'KAUSHAL_ELEC_TWOWAY_01',
        tradeCode: 'ELECTRICAL',
        title: 'Two-Way Switch Fundamentals',
        completionPercent: 80,
        status: 'IN_PROGRESS',
      });

      await kaushalService.applyToJob(job.id, {
        workerProfileId: workerPrivate.id,
        grantedScopes: ['PROFILE_SUMMARY', 'VERIFIED_CREDENTIALS', 'EVIDENCE_PREVIEW'],
        shareAcademicPerformance: false,
      });

      await kaushalService.applyToJob(job.id, {
        workerProfileId: workerSharedAcademic.id,
        grantedScopes: ['PROFILE_SUMMARY', 'VERIFIED_CREDENTIALS'],
        shareAcademicPerformance: true,
      });

      await kaushalService.getJobMatches(job.id);
      const packets = await kaushalService.getEmployerJobApplicants(job.id, employer.id);

      expect(learnerProfileTrap).not.toHaveBeenCalled();
      expect(guardianLinkTrap).not.toHaveBeenCalled();

      const privatePacket = packets.find((p) => p.workerSummary.id === workerPrivate.id)!;
      expect(privatePacket).toBeDefined();
      expect(privatePacket.verifiedSkillProofs).toHaveLength(1);
      expect(privatePacket.verifiedSkillProofs[0].signatureVerified).toBe(true);
      expect(privatePacket.videoProofUrls).toHaveLength(1);
      expect(privatePacket.videoProofUrls[0]).toContain('kaushal-evidence');
      expect(privatePacket.academicPerformance).toBeUndefined();
      expect('academicPerformance' in privatePacket).toBe(false);

      const sharedPacket = packets.find((p) => p.workerSummary.id === workerSharedAcademic.id)!;
      expect(sharedPacket).toBeDefined();
      expect(sharedPacket.academicPerformance).toBeDefined();
      expect(sharedPacket.academicPerformance?.averageCompletionPercent).toBe(80);
      expect(sharedPacket.academicPerformance?.records).toHaveLength(1);
    });
  });

  describe('5. Idempotent Attempt Reconciliation, Work Lens & Status', () => {
    it('reconciles offline attempts idempotently by clientAttemptId and keeps Work Lens free of pass/fail verdicts', async () => {
      const app = createApp();
      const clientAttemptId = 'offline-attempt-uuid-9001';

      const first = await request(app)
        .post('/api/v1/kaushal/attempts/reconcile')
        .send({
          clientAttemptId,
          taskId: 'kaushal-elec-two-way-switch',
          accountId: 'worker-idem-1',
          deviceId: 'android-field-01',
        });

      expect(first.status).toBe(200);
      expect(first.body.success).toBe(true);
      expect(first.body.data.clientAttemptId).toBe(clientAttemptId);
      expect(first.body.data.deduplicated).toBe(false);

      const second = await request(app)
        .post('/api/v1/kaushal/attempts/reconcile')
        .send({
          clientAttemptId,
          taskId: 'kaushal-elec-two-way-switch',
          accountId: 'worker-idem-1',
          deviceId: 'android-field-01',
        });

      expect(second.status).toBe(200);
      expect(second.body.data.id).toBe(first.body.data.id);
      expect(second.body.data.deduplicated).toBe(true);
      expect(mockStore.attempts.size).toBe(1);

      const uploadRes = await request(app)
        .post(`/api/v1/kaushal/attempts/${first.body.data.id}/evidence/upload-url`)
        .send({
          stepId: 'step-1-safety-isolation',
          mediaType: 'PHOTO',
          mimeType: 'image/jpeg',
          sha256Hash: 'deadbeef1234',
        });
      expect(uploadRes.status).toBe(201);
      expect(uploadRes.body.data.uploadUrl).toContain('kaushal-evidence');

      const submitRes = await request(app)
        .post(`/api/v1/kaushal/attempts/${first.body.data.id}/submit`)
        .send({ workerNotes: 'Checked 0V before wiring' });
      expect(submitRes.status).toBe(200);
      expect(submitRes.body.data.job.jobType).toBe('AI_EVIDENCE_PRE_SCREEN');
      expect(
        submitRes.body.data.aiObservation.criterionSignals.every((s: any) => s.status === 'UNCLEAR')
      ).toBe(true);

      const workLensRes = await request(app)
        .post('/api/v1/kaushal/work-lens/guide')
        .send({
          taskId: 'kaushal-elec-two-way-switch',
          stepId: 'step-3-strapper-conductors',
          question: 'Which terminals connect between Switch 1 and Switch 2?',
        });
      expect(workLensRes.status).toBe(200);
      expect(workLensRes.body.data.canIssueVerdict).toBe(false);
      expect(workLensRes.body.data.safetyReminders.some((s: string) => /de-energised|0\s*v/i.test(s))).toBe(true);

      const statusRes = await request(app).get('/api/v1/kaushal/status');
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.featureId).toBe('KAUSHAL');
      expect(statusRes.body.data.pilotIssuer.issuer).toBe('GaonLab Kaushal Pilot');

      const catalogue = await featureCatalogueService.getCatalogue();
      expect(catalogue.features.some((f) => f.featureId === 'KAUSHAL')).toBe(true);
    });
  });
});
