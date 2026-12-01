import type { Lesson, Module, Subject } from '../types/engineering';
import { C_PROGRAMMING_SUBJECT } from './subjects/cProgramming';
import { ENG_MATHEMATICS_SUBJECT } from './subjects/engMathematics';
import { DIGITAL_LOGIC_SUBJECT } from './subjects/digitalLogic';
import { COMPUTER_FUNDAMENTALS_SUBJECT } from './subjects/computerFundamentals';

export const CSE_SEMESTER_1_SUBJECTS: Subject[] = [
  C_PROGRAMMING_SUBJECT,
  ENG_MATHEMATICS_SUBJECT,
  DIGITAL_LOGIC_SUBJECT,
  COMPUTER_FUNDAMENTALS_SUBJECT,
];

export function getCseSem1SubjectById(subjectId: string): Subject | undefined {
  return CSE_SEMESTER_1_SUBJECTS.find((s) => s.id === subjectId);
}

export function getCseSem1ModuleById(
  subjectId: string,
  moduleId: string
): { subject: Subject; module: Module } | undefined {
  const subject = getCseSem1SubjectById(subjectId);
  if (!subject) return undefined;
  const mod = subject.modules.find((m) => m.id === moduleId);
  if (!mod) return undefined;
  return { subject, module: mod };
}

export function getCseSem1LessonById(
  subjectId: string,
  moduleId: string,
  lessonId: string
): { subject: Subject; module: Module; lesson: Lesson } | undefined {
  const found = getCseSem1ModuleById(subjectId, moduleId);
  if (!found) return undefined;
  const lesson = found.module.lessons.find((l) => l.id === lessonId);
  if (!lesson) return undefined;
  return { ...found, lesson };
}

export function getAllCseSem1Lessons(): Lesson[] {
  return CSE_SEMESTER_1_SUBJECTS.flatMap((s) => s.modules.flatMap((m) => m.lessons));
}

export function getAllCseSem1InteractiveLabs() {
  return CSE_SEMESTER_1_SUBJECTS.flatMap((s) =>
    s.modules.flatMap((m) =>
      m.interactiveLabs.map((lab) => ({
        ...lab,
        moduleId: m.id,
        moduleTitle: m.title,
        subjectTitle: s.title,
      }))
    )
  );
}
