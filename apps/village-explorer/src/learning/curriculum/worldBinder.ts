import {
  CurriculumPack,
  CurriculumPackConcept,
  EntityBinding,
  PackQuestion,
  getConceptChapterTitle,
} from './packSchema';
import { NcertCurriculumEntry, NcertSubject, SupportedGrade } from './ncertRegistry';
import {
  getAllMappingsForEntity,
  resolveCurriculumForConcept,
  resolveCurriculumForEntity,
} from './curriculumMapper';
import { Lang, Question, ZoneId } from '../types';

export type EntitySyllabusStatus = 'ACTIVE' | 'LOCKED' | 'OUT_OF_SYLLABUS' | 'COMPLETED';

export interface BoundEntityContext {
  entityKey: string;
  status: EntitySyllabusStatus;
  binding: EntityBinding | null;
  primaryConcept: CurriculumPackConcept | null;
  allConcepts: CurriculumPackConcept[];
  questions: PackQuestion[];
}

export function conceptToCurriculumEntry(
  concept: CurriculumPackConcept,
  lang: Lang = 'en'
): NcertCurriculumEntry {
  return {
    curriculumId: concept.legacyCurriculumId || concept.id,
    topic: concept.topic,
    grade: concept.grade as SupportedGrade,
    subject: concept.subject as NcertSubject,
    textbook: concept.textbook,
    chapterNumber: concept.chapterNumber,
    chapterTitle: getConceptChapterTitle(concept, lang),
    subtopic: concept.subtopic,
    learningObjective: concept.learningObjective,
    explanation: concept.explanation,
    activityType: concept.activityType,
    application: concept.application,
    source: {
      publisher: 'NCERT',
      edition: concept.source.edition,
      textbookCode: concept.source.textbookCode,
      url: concept.source.url,
    },
    mappingStatus: concept.mappingStatus,
    extensionNote: concept.extensionNote,
  };
}

export class WorldBinder {
  private readonly pack: CurriculumPack;
  private readonly conceptMap: Map<string, CurriculumPackConcept>;
  private readonly bindingMap: Map<string, EntityBinding>;
  private readonly completedConcepts: Set<string>;
  private readonly completedLabs: Set<string>;

  constructor(
    pack: CurriculumPack,
    options?: {
      completedConcepts?: Iterable<string>;
      completedLabs?: Iterable<string>;
    }
  ) {
    this.pack = pack;
    this.conceptMap = new Map(pack.concepts.map((c) => [c.id, c]));
    this.bindingMap = new Map(pack.entityBindings.map((b) => [b.entity, b]));
    this.completedConcepts = new Set(options?.completedConcepts ?? []);
    this.completedLabs = new Set(options?.completedLabs ?? []);
  }

  public getPack(): CurriculumPack {
    return this.pack;
  }

  public bindEntity(entityKey: string, studentGrade?: number): BoundEntityContext {
    const binding = this.bindingMap.get(entityKey) || null;
    if (!binding) {
      return {
        entityKey,
        status: 'OUT_OF_SYLLABUS',
        binding: null,
        primaryConcept: null,
        allConcepts: [],
        questions: [],
      };
    }

    const allConcepts = binding.concepts
      .map((cid) => this.conceptMap.get(cid))
      .filter((c): c is CurriculumPackConcept => Boolean(c));

    if (allConcepts.length === 0) {
      return {
        entityKey,
        status: 'OUT_OF_SYLLABUS',
        binding,
        primaryConcept: null,
        allConcepts: [],
        questions: [],
      };
    }

    const targetGrade = studentGrade ?? this.pack.grade;
    const exact = allConcepts.find((c) => c.grade === targetGrade);
    const lowerOrEqual = allConcepts
      .filter((c) => c.grade <= targetGrade)
      .sort((a, b) => b.grade - a.grade)[0];
    const lowest = [...allConcepts].sort((a, b) => a.grade - b.grade)[0];
    const primaryConcept = exact || lowerOrEqual || lowest;

    const isLocked = binding.lockedUntil.some((req) => !this.completedConcepts.has(req));
    const isCompleted =
      (binding.lab && this.completedLabs.has(binding.lab)) ||
      this.completedLabs.has(entityKey);

    const status: EntitySyllabusStatus = isLocked
      ? 'LOCKED'
      : isCompleted
      ? 'COMPLETED'
      : 'ACTIVE';

    const conceptSet = new Set(binding.concepts);
    const questions = this.pack.questions.filter(
      (q) => conceptSet.has(q.conceptId) || (binding.lab && q.zone === binding.lab)
    );

    return {
      entityKey,
      status,
      binding,
      primaryConcept,
      allConcepts,
      questions,
    };
  }

  public getQuestionsForZone(zoneId: ZoneId): Question[] {
    const zoneQuestions = this.pack.questions.filter((q) => q.zone === zoneId);
    if (zoneQuestions.length > 0) return zoneQuestions;

    const bound = this.bindEntity(zoneId);
    return bound.questions;
  }

  public getConceptById(conceptId: string): CurriculumPackConcept | null {
    return this.conceptMap.get(conceptId) || null;
  }

  public getFrameworkBadgeLabel(): string {
    return this.pack.framework === 'ktbs' ? 'KTBS' : 'NCERT';
  }
}

export function resolveBoundCurriculumEntry(
  entityKey: string,
  studentGrade: number,
  lang: Lang,
  worldBinder?: WorldBinder
): { entry: NcertCurriculumEntry | null; frameworkLabel: string; outOfSyllabus: boolean } {
  if (!worldBinder) {
    return {
      entry: resolveCurriculumForEntity(entityKey, studentGrade),
      frameworkLabel: 'NCERT',
      outOfSyllabus: false,
    };
  }
  const bound = worldBinder.bindEntity(entityKey, studentGrade);
  const frameworkLabel = worldBinder.getFrameworkBadgeLabel();
  if (bound.status === 'OUT_OF_SYLLABUS' || !bound.primaryConcept) {
    return { entry: null, frameworkLabel, outOfSyllabus: true };
  }
  return {
    entry: conceptToCurriculumEntry(bound.primaryConcept, lang),
    frameworkLabel,
    outOfSyllabus: false,
  };
}

export function resolveBoundAllEntries(
  entityKey: string,
  lang: Lang,
  worldBinder?: WorldBinder
): NcertCurriculumEntry[] {
  if (!worldBinder) {
    return getAllMappingsForEntity(entityKey);
  }
  const bound = worldBinder.bindEntity(entityKey);
  return bound.allConcepts.map((c) => conceptToCurriculumEntry(c, lang));
}

export function resolveBoundQuestionEntry(
  question: Question & { conceptId?: string },
  lang: Lang,
  worldBinder?: WorldBinder
): NcertCurriculumEntry | null {
  if (worldBinder && question.conceptId) {
    const c = worldBinder.getConceptById(question.conceptId);
    if (c) return conceptToCurriculumEntry(c, lang);
  }
  return resolveCurriculumForConcept(question.concept);
}

