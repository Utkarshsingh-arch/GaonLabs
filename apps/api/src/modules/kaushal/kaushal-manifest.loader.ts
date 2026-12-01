import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { prisma } from '../../shared/database/prisma';
import { logger } from '../../shared/utils/logger';
import { KaushalTaskManifest } from './kaushal.contracts';

export const SupportedLanguageSchema = z.enum(['en', 'hi', 'kn']);

export const EvidenceMediaTypeSchema = z.enum(['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT']);

export const LocalizedTextMapSchema = z.object({
  en: z.string().min(1).optional(),
  hi: z.string().min(1).optional(),
  kn: z.string().min(1).optional(),
});

export const TaskStepDefinitionSchema = z.object({
  stepId: z.string().min(1),
  stepOrder: z.number().int().positive(),
  title: z.string().min(1),
  titleInLanguage: LocalizedTextMapSchema.optional(),
  instruction: z.string().min(1),
  instructionInLanguage: LocalizedTextMapSchema.optional(),
  requiredEvidenceType: EvidenceMediaTypeSchema,
  requiresChallengeCode: z.boolean(),
  safetyNotes: z.array(z.string().min(1)).optional(),
  maxDurationSec: z.number().int().positive().optional(),
});

export const RubricCriterionSchema = z.object({
  criterionId: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  weight: z.number().positive(),
  isCriticalSafetyCheck: z.boolean(),
  passingStandard: z.string().min(1),
  evidenceStepIds: z.array(z.string().min(1)).min(1),
});

export const RecommendedLearningModuleSchema = z.object({
  moduleCode: z.string().min(1),
  title: z.string().min(1),
  topicId: z.string().min(1).optional(),
});

export const KaushalTaskManifestSchema = z
  .object({
    id: z.string().min(1),
    taskCode: z.string().min(1),
    version: z.string().min(1),
    trade: z.string().min(1),
    tradeCode: z.string().min(1),
    tradeName: z.string().min(1).optional(),
    competencyId: z.string().min(1),
    skillCode: z.string().min(1),
    skillTitle: z.string().min(1).optional(),
    assessmentMode: z.enum(['PRACTICAL', 'ORAL', 'HYBRID']),
    title: z.string().min(1),
    titleInLanguage: LocalizedTextMapSchema.optional(),
    summary: z.string().min(1),
    estimatedDurationMin: z.number().int().positive(),
    supportedLanguages: z.array(SupportedLanguageSchema).min(1),
    offlineCapable: z.boolean(),
    requiredChallengePrompt: z.string().min(1),
    safetyRequirements: z.array(z.string().min(1)).min(1),
    recommendedLearningModules: z.array(RecommendedLearningModuleSchema).optional(),
    steps: z.array(TaskStepDefinitionSchema).min(1),
    rubricCriteria: z.array(RubricCriterionSchema).min(1),
    isActive: z.boolean(),
    publishedAt: z.string().optional(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .superRefine((manifest, ctx) => {
    const stepIds = new Set<string>();
    const stepOrders = new Set<number>();

    for (const step of manifest.steps) {
      if (stepIds.has(step.stepId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate stepId '${step.stepId}' in task manifest`,
          path: ['steps'],
        });
      }
      stepIds.add(step.stepId);

      if (stepOrders.has(step.stepOrder)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate stepOrder '${step.stepOrder}' in task manifest`,
          path: ['steps'],
        });
      }
      stepOrders.add(step.stepOrder);
    }

    for (const criterion of manifest.rubricCriteria) {
      for (const refStepId of criterion.evidenceStepIds) {
        if (!stepIds.has(refStepId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Rubric criterion '${criterion.criterionId}' references unknown stepId '${refStepId}'`,
            path: ['rubricCriteria'],
          });
        }
      }
    }
  });

/** Parses and Zod-validates a raw Kaushal Task Card manifest. */
export function parseKaushalTaskManifest(raw: unknown): KaushalTaskManifest {
  const validated = KaushalTaskManifestSchema.parse(raw);
  return {
    ...validated,
    steps: [...validated.steps].sort((a, b) => a.stepOrder - b.stepOrder),
  };
}

export class KaushalManifestLoader {
  private readonly baseDir: string;
  private cachedManifests: Map<string, KaushalTaskManifest> = new Map();

  constructor(customBaseDir?: string) {
    if (customBaseDir) {
      this.baseDir = customBaseDir;
    } else {
      const candidates = [
        path.resolve(process.cwd(), 'content/kaushal/tasks'),
        path.resolve(process.cwd(), '../../content/kaushal/tasks'),
        path.resolve(__dirname, '../../../../../content/kaushal/tasks'),
        path.resolve(__dirname, '../../../../content/kaushal/tasks'),
      ];
      this.baseDir = candidates.find((dir) => fs.existsSync(dir)) || candidates[0];
    }
  }

  /** Loads and Zod-validates all Kaushal Task Card JSON files from disk. */
  async loadAllManifests(forceReload = false): Promise<KaushalTaskManifest[]> {
    if (!forceReload && this.cachedManifests.size > 0) {
      return Array.from(this.cachedManifests.values());
    }

    if (!fs.existsSync(this.baseDir)) {
      logger.warn(`[KaushalManifestLoader] Task manifest directory not found: ${this.baseDir}`);
      return [];
    }

    const entries = fs.readdirSync(this.baseDir, { withFileTypes: true });
    const jsonFiles = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => path.join(this.baseDir, entry.name))
      .sort();

    const loaded = new Map<string, KaushalTaskManifest>();
    for (const filePath of jsonFiles) {
      const rawContent = fs.readFileSync(filePath, 'utf-8');
      const parsedJson: unknown = JSON.parse(rawContent);
      const manifest = parseKaushalTaskManifest(parsedJson);
      loaded.set(manifest.id, manifest);
    }

    this.cachedManifests = loaded;
    logger.info(`[KaushalManifestLoader] Loaded ${loaded.size} Kaushal task manifest(s)`);
    return Array.from(loaded.values());
  }

  /** Finds a task manifest by id, taskCode, competencyId, or skillCode. */
  async getManifestByIdOrCode(idOrCode: string): Promise<KaushalTaskManifest | null> {
    const manifests = await this.loadAllManifests();
    const target = idOrCode.trim().toLowerCase();
    return (
      manifests.find(
        (m) =>
          m.id.toLowerCase() === target ||
          m.taskCode.toLowerCase() === target ||
          m.competencyId.toLowerCase() === target ||
          m.skillCode.toLowerCase() === target
      ) ?? null
    );
  }

  /** Idempotently upserts loaded Task Card manifests into PostgreSQL. */
  async syncToDatabase(): Promise<number> {
    const manifests = await this.loadAllManifests();
    let synced = 0;

    for (const manifest of manifests) {
      await prisma.taskManifestVersion.upsert({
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
        update: {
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
      });
      synced += 1;
    }

    return synced;
  }
}

export const kaushalManifestLoader = new KaushalManifestLoader();
