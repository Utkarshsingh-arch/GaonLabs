import type {
  EngineeringBranchSummary,
  EngineeringProgressStatus,
  EngineeringSemesterSummary,
  EngineeringSubjectSummary,
  ProgressUpsertInput,
} from './engineering.contracts';

const BRANCHES: EngineeringBranchSummary[] = [
  {
    id: 'cse',
    code: 'CSE',
    name: 'Computer Science & Engineering',
    availability: 'active',
    semesterCount: 8,
    activeSemesters: ['semester-1'],
    description:
      'Foundations of computation, C programming, engineering mathematics, digital hardware logic, and systems architecture.',
  },
  {
    id: 'ece',
    code: 'ECE',
    name: 'Electronics & Communication Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description: 'Planned branch for semiconductor electronics, signals, embedded systems, and communications.',
  },
  {
    id: 'me',
    code: 'ME',
    name: 'Mechanical Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description: 'Planned branch for engineering mechanics, thermodynamics, fluids, and CAD/manufacturing.',
  },
  {
    id: 'ce',
    code: 'CE',
    name: 'Civil Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description: 'Planned branch for structural analysis, surveying, hydraulics, and rural infrastructure.',
  },
  {
    id: 'ee',
    code: 'EE',
    name: 'Electrical Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description: 'Planned branch for circuits, electrical machines, power electronics, and microgrids.',
  },
  {
    id: 'ise',
    code: 'ISE',
    name: 'Information Science & Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description: 'Planned branch for software systems, databases, security, and distributed information systems.',
  },
];

const CSE_SEMESTERS: EngineeringSemesterSummary[] = Array.from({ length: 8 }, (_, idx) => {
  const num = idx + 1;
  return {
    id: `semester-${num}`,
    branchId: 'cse',
    number: num,
    title: `Semester ${num}`,
    subtitle:
      num === 1
        ? 'Computing, Logic & Mathematical Foundations'
        : `Semester ${num} Engineering Curriculum Track`,
    availability: num === 1 ? 'active' : 'planned',
    subjectCountPlanned: num === 1 ? 4 : num <= 6 ? 4 : 3,
    activeSubjectIds:
      num === 1
        ? ['c-programming', 'mathematics', 'digital-logic', 'computer-fundamentals']
        : [],
  };
});

const CSE_SEM1_SUBJECTS: EngineeringSubjectSummary[] = [
  {
    id: 'c-programming',
    semesterId: 'semester-1',
    branchId: 'cse',
    code: 'CS101',
    title: 'C Programming Basics',
    moduleCount: 10,
    contentStatus: 'content_published',
  },
  {
    id: 'mathematics',
    semesterId: 'semester-1',
    branchId: 'cse',
    code: 'MA101',
    title: 'Engineering Mathematics',
    moduleCount: 8,
    contentStatus: 'content_published',
  },
  {
    id: 'digital-logic',
    semesterId: 'semester-1',
    branchId: 'cse',
    code: 'EC102',
    title: 'Digital Logic Design',
    moduleCount: 8,
    contentStatus: 'content_published',
  },
  {
    id: 'computer-fundamentals',
    semesterId: 'semester-1',
    branchId: 'cse',
    code: 'CS102',
    title: 'Computer Fundamentals',
    moduleCount: 8,
    contentStatus: 'content_published',
  },
];

// In-memory store backing resilient API progress reads/writes even when PostgreSQL is offline.
const inMemoryProgressStore = new Map<
  string,
  Map<
    string,
    {
      studentId: string;
      subjectId: string;
      moduleId: string;
      lessonId: string;
      status: EngineeringProgressStatus;
      updatedAt: string;
    }
  >
>();

export const engineeringService = {
  listBranches(): EngineeringBranchSummary[] {
    return BRANCHES;
  },

  listSemestersForBranch(branchId: string): EngineeringSemesterSummary[] | null {
    const branch = BRANCHES.find((b) => b.id === branchId);
    if (!branch) return null;
    if (branchId === 'cse') return CSE_SEMESTERS;
    return Array.from({ length: 8 }, (_, idx) => ({
      id: `semester-${idx + 1}`,
      branchId,
      number: idx + 1,
      title: `Semester ${idx + 1}`,
      subtitle: 'Curriculum structure planned',
      availability: 'planned',
      subjectCountPlanned: 4,
      activeSubjectIds: [],
    }));
  },

  listSubjectsForSemester(branchId: string, semesterId: string): EngineeringSubjectSummary[] {
    if (branchId === 'cse' && semesterId === 'semester-1') {
      return CSE_SEM1_SUBJECTS;
    }
    return [];
  },

  upsertStudentProgress(input: ProgressUpsertInput) {
    let studentMap = inMemoryProgressStore.get(input.studentId);
    if (!studentMap) {
      studentMap = new Map();
      inMemoryProgressStore.set(input.studentId, studentMap);
    }
    const record = {
      ...input,
      updatedAt: new Date().toISOString(),
    };
    studentMap.set(input.lessonId, record);
    return record;
  },

  getStudentProgress(studentId: string) {
    const studentMap = inMemoryProgressStore.get(studentId);
    return studentMap ? Array.from(studentMap.values()) : [];
  },
};
