export type ProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'assessment_pending';

export type AvailabilityStatus = 'active' | 'planned';

export type ContentStatus =
  | 'structure_created'
  | 'content_published'
  | 'lab_implemented'
  | 'planned';

export type VerificationStatus =
  | 'verified'
  | 'pending_verification'
  | 'institutional_reference';

export interface AcademicReference {
  id: string;
  sourceOrganisation: 'AICTE' | 'NPTEL' | 'SWAYAM' | 'MIT OCW' | 'Standard Textbook' | string;
  sourceTitle: string;
  authorOrInstitution: string;
  sourceUrl: string;
  editionOrYear: string;
  learningOutcome: string;
  verificationStatus: VerificationStatus;
}

export interface LearningResource {
  id: string;
  title: string;
  resourceType: 'video_lecture' | 'reference_note' | 'worked_sheet' | 'syllabus_guide';
  provider: string;
  url: string;
  durationOrLength?: string;
  notes: string;
  verificationStatus: VerificationStatus;
}

export type LabEngineType =
  | 'c_memory_trace'
  | 'c_loop_stepper'
  | 'c_pointer_visualizer'
  | 'math_function_plotter'
  | 'math_matrix_lab'
  | 'digital_logic_gates'
  | 'digital_number_converter'
  | 'digital_kmap_explorer'
  | 'computer_fetch_cycle'
  | 'computer_binary_memory';

export interface InteractiveLabConfig {
  id: string;
  title: string;
  summary: string;
  subjectId: string;
  engineType: LabEngineType;
  implementationStatus: 'interactive_ready' | 'planned';
  objectives: string[];
  defaultParams: Record<string, string | number | boolean>;
  guidedPrompt: string;
}

export type CodingLanguage = 'c' | 'cpp' | 'python' | 'java' | 'javascript';

export interface CodingTestCase {
  id: string;
  label: string;
  stdin: string;
  expectedOutput: string;
  explanation: string;
}

export interface CodingExercise {
  id: string;
  title: string;
  language: CodingLanguage;
  supportedLanguages: CodingLanguage[];
  problemStatement: string;
  starterCode: string;
  sampleInput: string;
  sampleOutput: string;
  constraints: string[];
  hints: string[];
  testCases: CodingTestCase[];
  executionStatus: 'local_preview_planned_remote';
}

export type AssessmentQuestionType =
  | 'mcq'
  | 'multi_select'
  | 'fill_blank'
  | 'numeric'
  | 'output_prediction'
  | 'debugging';

export interface AssessmentQuestion {
  id: string;
  type: AssessmentQuestionType;
  prompt: string;
  codeSnippet?: string;
  options?: { id: string; text: string }[];
  correctOptionIds?: string[];
  acceptedTextAnswers?: string[];
  numericAnswer?: number;
  numericTolerance?: number;
  unit?: string;
  explanation: string;
  topicTag: string;
}

export interface Assessment {
  id: string;
  title: string;
  kind: 'module_quiz' | 'semester_diagnostic';
  passingThresholdPercent: number;
  questions: AssessmentQuestion[];
}

export interface Assignment {
  id: string;
  title: string;
  brief: string;
  deliverables: string[];
  rubricCriteria: string[];
  submissionType: 'problem_set' | 'c_program' | 'circuit_design' | 'architecture_note';
}

export interface WorkedExample {
  title: string;
  problem: string;
  steps: string[];
  result: string;
}

export interface DiagramSpec {
  type:
    | 'algorithm_flow'
    | 'c_compilation_pipeline'
    | 'memory_layout'
    | 'calculus_slope'
    | 'matrix_transform'
    | 'logic_gate_circuit'
    | 'number_conversion_ladder'
    | 'von_neumann_architecture'
    | 'cpu_cycle';
  caption: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  subjectId: string;
  order: number;
  title: string;
  estimatedMinutes: number;
  contentStatus: ContentStatus;
  conceptExplanation: string[];
  stepByStepWalkthrough: string[];
  diagram?: DiagramSpec;
  mathematicalNotation?: string[];
  codeExample?: {
    language: CodingLanguage;
    filename: string;
    code: string;
    walkthrough: string;
  };
  workedExample?: WorkedExample;
  interactiveLabId?: string;
  codingExercise?: CodingExercise;
  practiceCheck: {
    question: string;
    hint: string;
    answer: string;
  };
  knowledgeCheck: AssessmentQuestion;
  academicReferences: AcademicReference[];
}

export interface Module {
  id: string;
  subjectId: string;
  order: number;
  title: string;
  overview: string;
  contentStatus: ContentStatus;
  learningObjectives: string[];
  keyConcepts: string[];
  lessons: Lesson[];
  interactiveLabs: InteractiveLabConfig[];
  assignments: Assignment[];
  assessment?: Assessment;
  resources: LearningResource[];
}

export interface Subject {
  id: 'c-programming' | 'mathematics' | 'digital-logic' | 'computer-fundamentals';
  semesterId: string;
  branchId: string;
  code: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  contentStatus: ContentStatus;
  estimatedHours: number;
  accentColor: string;
  prerequisites: string[];
  learningOutcomes: string[];
  modules: Module[];
  references: AcademicReference[];
}

export interface Semester {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  availability: AvailabilityStatus;
  focusAreas: string[];
  subjectCountPlanned: number;
  activeSubjectIds: string[];
  plannedTopicPreview: string[];
}

export interface EngineeringBranch {
  id: 'cse' | 'ece' | 'me' | 'ce' | 'ee' | 'ise';
  code: string;
  name: string;
  shortName: string;
  availability: AvailabilityStatus;
  description: string;
  coreFocusAreas: string[];
  semesterCount: number;
  activeSemesters: string[];
  curriculumNote: string;
}

export interface StudentLessonProgress {
  lessonId: string;
  moduleId: string;
  subjectId: string;
  status: ProgressStatus;
  knowledgeCheckAnsweredCorrectly?: boolean;
  practiceCheckRevealed?: boolean;
  lastUpdatedAt: string;
}

export interface StudentAssessmentAttempt {
  assessmentId: string;
  subjectId: string;
  moduleId: string;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  answersByQuestionId: Record<string, string | string[]>;
  submittedAt: string;
}

export interface StudentAssignmentSubmission {
  assignmentId: string;
  subjectId: string;
  moduleId: string;
  notes: string;
  codeDraft?: string;
  status: 'saved_draft' | 'marked_complete';
  updatedAt: string;
}

export interface StudentEngineeringProgressState {
  studentId: string;
  lessonProgress: Record<string, StudentLessonProgress>;
  assessmentAttempts: Record<string, StudentAssessmentAttempt>;
  assignmentSubmissions: Record<string, StudentAssignmentSubmission>;
  codingDrafts: Record<string, { code: string; language: CodingLanguage; updatedAt: string }>;
  lastVisitedPath?: string;
  updatedAt: string;
}
