import { z } from 'zod';

export const LangSchema = z.enum(['en', 'hi', 'kn']);
export const FrameworkSchema = z.enum(['ncert', 'ktbs']);
export const ZoneIdSchema = z.enum(['house', 'well', 'farm', 'tank', 'solar', 'soil']);

export const LocalizedStringRecordSchema = z.object({
  en: z.string().min(1),
  hi: z.string().min(1),
  kn: z.string().min(1),
});

export const CurriculumSourceSchema = z.object({
  publisher: z.string().min(1),
  edition: z.string().min(1),
  textbookCode: z.string().min(1),
  url: z.string().url(),
});

export const CurriculumPackConceptSchema = z.object({
  id: z.string().min(1),
  legacyCurriculumId: z.string().min(1).optional(),
  framework: FrameworkSchema,
  grade: z.number().int().min(6).max(12),
  subject: z.string().min(1),
  textbook: z.string().min(1),
  chapterNumber: z.number().int().min(1),
  chapterTitle: z.union([z.string().min(1), LocalizedStringRecordSchema]),
  topic: z.string().min(1),
  subtopic: z.string().min(1),
  learningObjective: z.string().min(1),
  explanation: z.string().min(1),
  activityType: z.enum([
    'Practical experiment',
    'Interactive simulation',
    'Observation & discovery',
    'Problem-solving challenge',
  ]),
  application: z.string().min(1),
  source: CurriculumSourceSchema,
  mappingStatus: z.enum(['verified', 'interdisciplinary_extension']),
  extensionNote: z.string().optional(),
  prereqs: z.array(z.string()).default([]),
  version: z.number().int().min(1).default(1),
});

export const EntityBindingSchema = z.object({
  entity: z.string().min(1),
  entityType: z.enum([
    'core_lab',
    'learning_house',
    'civic_center',
    'residential',
    'tree',
    'environment',
    'vehicle',
    'exploration_fact',
  ]),
  displayName: z.string().min(1),
  framework: FrameworkSchema,
  grade: z.number().int().min(6).max(12).optional(),
  lab: ZoneIdSchema.optional(),
  concepts: z.array(z.string().min(1)).min(1),
  lockedUntil: z.array(z.string()).default([]),
});

export const PackQuestionSchema = z.object({
  id: z.string().min(1),
  zone: ZoneIdSchema,
  grade: z.union([z.literal(6), z.literal(7), z.literal(8)]),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  type: z.enum(['mcq', 'fill_blank', 'numeric', 'scenario', 'open']),
  concept: z.string().min(1),
  conceptId: z.string().min(1),
  curriculumId: z.string().optional(),
  text: LocalizedStringRecordSchema,
  options: z
    .object({
      en: z.array(z.string()).length(4),
      hi: z.array(z.string()).length(4),
      kn: z.array(z.string()).length(4),
    })
    .optional(),
  correctIndex: z.number().int().min(0).max(3).optional(),
  blanks: z.array(z.object({ answer: z.array(z.string().min(1)).min(1) })).optional(),
  numeric: z
    .object({
      answer: z.number(),
      tolerance: z.number().min(0),
      unit: z.string().optional(),
    })
    .optional(),
  rubric: z
    .object({
      keyPoints: z.object({
        en: z.array(z.string()),
        hi: z.array(z.string()),
        kn: z.array(z.string()),
      }),
      commonMisconceptions: z
        .object({
          en: z.array(z.string()),
          hi: z.array(z.string()),
          kn: z.array(z.string()),
        })
        .optional(),
      modelAnswer: LocalizedStringRecordSchema,
    })
    .optional(),
  hints: z.object({
    en: z.array(z.string()).min(2),
    hi: z.array(z.string()).min(2),
    kn: z.array(z.string()).min(2),
  }),
  explanation: LocalizedStringRecordSchema,
});

export const AllowlistedEffectSchema = z.discriminatedUnion('effect', [
  z.object({
    effect: z.literal('setFlag'),
    flag: z.string().min(1),
    value: z.boolean(),
  }),
  z.object({
    effect: z.literal('setEntityState'),
    target: z.string().min(1),
    state: z.string().min(1),
  }),
  z.object({
    effect: z.literal('spawnEvent'),
    event: z.string().min(1),
  }),
]);

export const WorldRuleSchema = z.object({
  id: z.string().min(1),
  when: z.object({
    flag: z.string().min(1),
    equals: z.boolean(),
  }),
  then: z.array(AllowlistedEffectSchema).min(1),
});

export const QuestDefinitionSchema = z.object({
  id: z.string().min(1),
  giver: z.string().min(1),
  concept: z.string().min(1),
  lab: ZoneIdSchema,
  title: LocalizedStringRecordSchema,
  objective: LocalizedStringRecordSchema,
  goal: z.object({
    evaluator: z.enum(['solarOutput', 'tankSizing', 'farmYield']),
    target: z.record(z.number()),
  }),
  onSuccess: z.array(AllowlistedEffectSchema).min(1),
  onFail: z.array(AllowlistedEffectSchema).default([]),
});

export const CurriculumPackSchema = z.object({
  packId: z.string().min(1),
  framework: FrameworkSchema,
  grade: z.number().int().min(6).max(12),
  language: LangSchema,
  version: z.number().int().min(1),
  contentHash: z.string().min(16),
  generatedAt: z.string().min(1),
  concepts: z.array(CurriculumPackConceptSchema).min(1),
  entityBindings: z.array(EntityBindingSchema).min(1),
  questions: z.array(PackQuestionSchema),
  quests: z.array(QuestDefinitionSchema).default([]),
  worldRules: z.array(WorldRuleSchema).default([]),
});

export const ExtractedCurriculumCatalogSchema = z.object({
  version: z.number().int().min(1),
  contentHash: z.string().min(16),
  concepts: z.array(CurriculumPackConceptSchema).min(1),
  entityBindings: z.array(EntityBindingSchema).min(1),
  questions: z.array(PackQuestionSchema).min(1),
  zones: z.record(z.any()),
});

export type CurriculumFrameworkId = z.infer<typeof FrameworkSchema>;
export type CurriculumPackConcept = z.infer<typeof CurriculumPackConceptSchema>;
export type EntityBinding = z.infer<typeof EntityBindingSchema>;
export type PackQuestion = z.infer<typeof PackQuestionSchema>;
export type AllowlistedEffect = z.infer<typeof AllowlistedEffectSchema>;
export type WorldRule = z.infer<typeof WorldRuleSchema>;
export type QuestDefinition = z.infer<typeof QuestDefinitionSchema>;
export type CurriculumPack = z.infer<typeof CurriculumPackSchema>;
export type ExtractedCurriculumCatalog = z.infer<typeof ExtractedCurriculumCatalogSchema>;

export function getConceptChapterTitle(concept: CurriculumPackConcept, lang: 'en' | 'hi' | 'kn'): string {
  if (typeof concept.chapterTitle === 'string') return concept.chapterTitle;
  return concept.chapterTitle[lang] || concept.chapterTitle.en;
}
