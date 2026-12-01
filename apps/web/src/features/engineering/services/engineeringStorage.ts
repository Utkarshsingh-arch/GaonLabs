import type {
  Assessment,
  AssessmentQuestion,
  CodingLanguage,
  Module,
  ProgressStatus,
  StudentAssessmentAttempt,
  StudentAssignmentSubmission,
  StudentEngineeringProgressState,
  StudentLessonProgress,
  Subject,
} from '../types/engineering';

const STORAGE_PREFIX = 'gaonlabs:engineering:progress:v1:';
const API_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string> }).env?.VITE_API_URL) ||
  'http://localhost:4000';

function createEmptyState(studentId: string): StudentEngineeringProgressState {
  return {
    studentId,
    lessonProgress: {},
    assessmentAttempts: {},
    assignmentSubmissions: {},
    codingDrafts: {},
    updatedAt: new Date().toISOString(),
  };
}

function getStorageKey(studentId: string): string {
  return `${STORAGE_PREFIX}${studentId}`;
}

export function loadEngineeringProgress(studentId: string): StudentEngineeringProgressState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyState(studentId);
  }
  try {
    const raw = window.localStorage.getItem(getStorageKey(studentId));
    if (!raw) return createEmptyState(studentId);
    const parsed = JSON.parse(raw) as Partial<StudentEngineeringProgressState>;
    return {
      studentId,
      lessonProgress: parsed.lessonProgress || {},
      assessmentAttempts: parsed.assessmentAttempts || {},
      assignmentSubmissions: parsed.assignmentSubmissions || {},
      codingDrafts: parsed.codingDrafts || {},
      lastVisitedPath: parsed.lastVisitedPath,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return createEmptyState(studentId);
  }
}

/**
 * Targeted cleanup for Asha Rao's school account (Phase 7):
 * Safely removes any erroneously created engineering progress keys associated
 * with Asha's school identifiers without modifying her school session or school data.
 */
export function cleanupAshaEngineeringArtifacts(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const erroneousIdentifiers = ['asha.cbse@gaonlab.demo', 'learner-demo-asha'];
  try {
    for (const id of erroneousIdentifiers) {
      window.localStorage.removeItem(getStorageKey(id));
    }
  } catch {
    // Ignore storage access errors cleanly
  }
}

export function saveEngineeringProgress(
  state: StudentEngineeringProgressState
): StudentEngineeringProgressState {
  const next: StudentEngineeringProgressState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(getStorageKey(state.studentId), JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('gaonlabs:engineering-progress-updated', { detail: next }));
    } catch {
      // Ignore quota errors cleanly
    }
  }

  return next;
}

export function recordLessonVisit(
  studentId: string,
  subjectId: string,
  moduleId: string,
  lessonId: string,
  path: string
): StudentEngineeringProgressState {
  const current = loadEngineeringProgress(studentId);
  const existing = current.lessonProgress[lessonId];
  const updatedLesson: StudentLessonProgress = existing
    ? {
        ...existing,
        status: existing.status === 'not_started' ? 'in_progress' : existing.status,
        lastUpdatedAt: new Date().toISOString(),
      }
    : {
        lessonId,
        moduleId,
        subjectId,
        status: 'in_progress',
        lastUpdatedAt: new Date().toISOString(),
      };

  const next = saveEngineeringProgress({
    ...current,
    lastVisitedPath: path,
    lessonProgress: {
      ...current.lessonProgress,
      [lessonId]: updatedLesson,
    },
  });

  syncProgressEventToApi({
    studentId,
    subjectId,
    moduleId,
    lessonId,
    status: updatedLesson.status,
  });

  return next;
}

export function updateLessonStatus(
  studentId: string,
  subjectId: string,
  moduleId: string,
  lessonId: string,
  status: ProgressStatus,
  extras?: {
    knowledgeCheckAnsweredCorrectly?: boolean;
    practiceCheckRevealed?: boolean;
  }
): StudentEngineeringProgressState {
  const current = loadEngineeringProgress(studentId);
  const prev = current.lessonProgress[lessonId];
  const nextLesson: StudentLessonProgress = {
    lessonId,
    moduleId,
    subjectId,
    status,
    knowledgeCheckAnsweredCorrectly:
      extras?.knowledgeCheckAnsweredCorrectly ?? prev?.knowledgeCheckAnsweredCorrectly,
    practiceCheckRevealed: extras?.practiceCheckRevealed ?? prev?.practiceCheckRevealed,
    lastUpdatedAt: new Date().toISOString(),
  };

  const next = saveEngineeringProgress({
    ...current,
    lessonProgress: {
      ...current.lessonProgress,
      [lessonId]: nextLesson,
    },
  });

  syncProgressEventToApi({
    studentId,
    subjectId,
    moduleId,
    lessonId,
    status,
  });

  return next;
}

export function evaluateQuestionAnswer(
  question: AssessmentQuestion,
  rawAnswer: string | string[] | undefined
): boolean {
  if (rawAnswer === undefined) return false;

  if (question.type === 'numeric' && question.numericAnswer !== undefined) {
    const num = Number(Array.isArray(rawAnswer) ? rawAnswer[0] : rawAnswer);
    if (Number.isNaN(num)) return false;
    const tol = question.numericTolerance ?? 0;
    return Math.abs(num - question.numericAnswer) <= tol;
  }

  if (question.type === 'fill_blank' && question.acceptedTextAnswers) {
    const val = (Array.isArray(rawAnswer) ? rawAnswer[0] : rawAnswer).trim().toLowerCase();
    return question.acceptedTextAnswers.some((acc) => acc.trim().toLowerCase() === val);
  }

  const correctIds = (question.correctOptionIds || []).slice().sort();
  if (correctIds.length === 0) return false;

  const selectedIds = (Array.isArray(rawAnswer) ? rawAnswer : [rawAnswer])
    .filter(Boolean)
    .slice()
    .sort();

  return (
    selectedIds.length === correctIds.length &&
    selectedIds.every((val, idx) => val === correctIds[idx])
  );
}

export function submitModuleAssessment(
  studentId: string,
  subjectId: string,
  moduleId: string,
  assessment: Assessment,
  answersByQuestionId: Record<string, string | string[]>
): { state: StudentEngineeringProgressState; attempt: StudentAssessmentAttempt } {
  let correctCount = 0;
  for (const question of assessment.questions) {
    if (evaluateQuestionAnswer(question, answersByQuestionId[question.id])) {
      correctCount += 1;
    }
  }
  const totalQuestions = assessment.questions.length;
  const percentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const passed = percentage >= assessment.passingThresholdPercent;

  const attempt: StudentAssessmentAttempt = {
    assessmentId: assessment.id,
    subjectId,
    moduleId,
    correctCount,
    totalQuestions,
    percentage,
    passed,
    answersByQuestionId,
    submittedAt: new Date().toISOString(),
  };

  const current = loadEngineeringProgress(studentId);
  const state = saveEngineeringProgress({
    ...current,
    assessmentAttempts: {
      ...current.assessmentAttempts,
      [assessment.id]: attempt,
    },
  });

  return { state, attempt };
}

export function saveAssignmentDraft(
  studentId: string,
  subjectId: string,
  moduleId: string,
  assignmentId: string,
  notes: string,
  status: 'saved_draft' | 'marked_complete'
): StudentEngineeringProgressState {
  const current = loadEngineeringProgress(studentId);
  const entry: StudentAssignmentSubmission = {
    assignmentId,
    subjectId,
    moduleId,
    notes,
    status,
    updatedAt: new Date().toISOString(),
  };
  return saveEngineeringProgress({
    ...current,
    assignmentSubmissions: {
      ...current.assignmentSubmissions,
      [assignmentId]: entry,
    },
  });
}

export function saveCodingDraft(
  studentId: string,
  exerciseId: string,
  code: string,
  language: CodingLanguage
): StudentEngineeringProgressState {
  const current = loadEngineeringProgress(studentId);
  return saveEngineeringProgress({
    ...current,
    codingDrafts: {
      ...current.codingDrafts,
      [exerciseId]: {
        code,
        language,
        updatedAt: new Date().toISOString(),
      },
    },
  });
}

export function deriveModuleProgressStatus(
  mod: Module,
  progress: StudentEngineeringProgressState
): ProgressStatus {
  const lessons = mod.lessons;
  if (lessons.length === 0) return 'not_started';

  let completedLessons = 0;
  let startedLessons = 0;

  for (const lesson of lessons) {
    const rec = progress.lessonProgress[lesson.id];
    if (rec?.status === 'completed') completedLessons += 1;
    if (rec && rec.status !== 'not_started') startedLessons += 1;
  }

  if (completedLessons === lessons.length) {
    if (mod.assessment) {
      const attempt = progress.assessmentAttempts[mod.assessment.id];
      if (!attempt || !attempt.passed) {
        return 'assessment_pending';
      }
    }
    return 'completed';
  }

  if (startedLessons > 0) return 'in_progress';
  return 'not_started';
}

export function deriveSubjectSummary(
  subject: Subject,
  progress: StudentEngineeringProgressState
): {
  status: ProgressStatus;
  completedLessons: number;
  totalLessons: number;
  completedModules: number;
  totalModules: number;
} {
  let completedLessons = 0;
  let totalLessons = 0;
  let completedModules = 0;
  let startedAnything = false;

  for (const mod of subject.modules) {
    const modStatus = deriveModuleProgressStatus(mod, progress);
    if (modStatus === 'completed') completedModules += 1;
    if (modStatus !== 'not_started') startedAnything = true;

    for (const lesson of mod.lessons) {
      totalLessons += 1;
      if (progress.lessonProgress[lesson.id]?.status === 'completed') {
        completedLessons += 1;
      }
    }
  }

  const totalModules = subject.modules.length;
  let status: ProgressStatus = 'not_started';
  if (totalModules > 0 && completedModules === totalModules) {
    status = 'completed';
  } else if (startedAnything || completedLessons > 0) {
    status = 'in_progress';
  }

  return {
    status,
    completedLessons,
    totalLessons,
    completedModules,
    totalModules,
  };
}

async function syncProgressEventToApi(payload: {
  studentId: string;
  subjectId: string;
  moduleId: string;
  lessonId: string;
  status: ProgressStatus;
}): Promise<void> {
  if (typeof fetch === 'undefined') return;
  try {
    await fetch(`${API_BASE}/api/v1/engineering/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Offline-first: silently ignore when backend API is offline
  }
}
