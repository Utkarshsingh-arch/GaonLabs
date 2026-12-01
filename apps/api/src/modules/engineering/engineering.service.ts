import type {
  AcademicInstitutionSummary,
  EngineeringBranchSummary,
  EngineeringProgressStatus,
  EngineeringSemesterSummary,
  EngineeringSubjectSummary,
  ProgressUpsertInput,
  StudentAcademicProfileUpsertInput,
} from './engineering.contracts';

const INSTITUTIONS: AcademicInstitutionSummary[] = [
  {
    id: 'vtu',
    name: 'Visvesvaraya Technological University (VTU)',
    shortName: 'VTU, Belagavi',
    state: 'Karnataka',
    institutionType: 'state_technical_university',
    status: 'active',
  },
  {
    id: 'anna-university',
    name: 'Anna University',
    shortName: 'Anna University, Chennai',
    state: 'Tamil Nadu',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'sppu-pune',
    name: 'Savitribai Phule Pune University (SPPU)',
    shortName: 'SPPU, Pune',
    state: 'Maharashtra',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'mumbai-university',
    name: 'University of Mumbai',
    shortName: 'Mumbai University',
    state: 'Maharashtra',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'jntuh',
    name: 'Jawaharlal Nehru Technological University Hyderabad (JNTUH)',
    shortName: 'JNTUH, Hyderabad',
    state: 'Telangana',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'jntuk',
    name: 'Jawaharlal Nehru Technological University Kakinada (JNTUK)',
    shortName: 'JNTUK, Kakinada',
    state: 'Andhra Pradesh',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'ktu-kerala',
    name: 'APJ Abdul Kalam Technological University (KTU)',
    shortName: 'KTU, Thiruvananthapuram',
    state: 'Kerala',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'aktu',
    name: 'Dr. A.P.J. Abdul Kalam Technical University (AKTU)',
    shortName: 'AKTU, Lucknow',
    state: 'Uttar Pradesh',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'gtu',
    name: 'Gujarat Technological University (GTU)',
    shortName: 'GTU, Ahmedabad',
    state: 'Gujarat',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'rgpv',
    name: 'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV)',
    shortName: 'RGPV, Bhopal',
    state: 'Madhya Pradesh',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'makaut',
    name: 'Maulana Abul Kalam Azad University of Technology (MAKAUT)',
    shortName: 'MAKAUT, Kolkata',
    state: 'West Bengal',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'rtu-kota',
    name: 'Rajasthan Technical University (RTU)',
    shortName: 'RTU, Kota',
    state: 'Rajasthan',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'bput',
    name: 'Biju Patnaik University of Technology (BPUT)',
    shortName: 'BPUT, Rourkela',
    state: 'Odisha',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'ipu-delhi',
    name: 'Guru Gobind Singh Indraprastha University (GGSIPU)',
    shortName: 'GGSIPU, New Delhi',
    state: 'Delhi',
    institutionType: 'state_technical_university',
    status: 'extensible',
  },
  {
    id: 'autonomous-deemed',
    name: 'Autonomous / Deemed Engineering Institute (India)',
    shortName: 'Autonomous / Deemed University',
    state: 'All India',
    institutionType: 'autonomous_or_deemed',
    status: 'extensible',
  },
  {
    id: 'other',
    name: 'Other / Not Listed Institution',
    shortName: 'Other / Not Listed',
    state: 'All States',
    institutionType: 'other',
    status: 'extensible',
  },
];

const BRANCHES: EngineeringBranchSummary[] = [
  {
    id: 'cse',
    code: 'CSE',
    name: 'Computer Science Engineering',
    availability: 'active',
    semesterCount: 8,
    activeSemesters: ['semester-1'],
    description:
      'Foundations of computation, C programming, engineering mathematics, digital hardware logic, and systems architecture.',
  },
  {
    id: 'ece',
    code: 'ECE',
    name: 'Electronics and Communication Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description:
      'Planned branch for semiconductor electronics, signals, embedded systems, and communications.',
  },
  {
    id: 'me',
    code: 'ME',
    name: 'Mechanical Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description:
      'Planned branch for engineering mechanics, thermodynamics, fluids, and CAD/manufacturing.',
  },
  {
    id: 'ce',
    code: 'CE',
    name: 'Civil Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description:
      'Planned branch for structural analysis, surveying, hydraulics, and rural infrastructure.',
  },
  {
    id: 'ee',
    code: 'EE',
    name: 'Electrical Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description:
      'Planned branch for circuits, electrical machines, power electronics, and microgrids.',
  },
  {
    id: 'ise',
    code: 'ISE',
    name: 'Information Science and Engineering',
    availability: 'planned',
    semesterCount: 8,
    activeSemesters: [],
    description:
      'Planned branch for software systems, databases, security, and distributed information systems.',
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

const inMemoryProfileStore = new Map<
  string,
  StudentAcademicProfileUpsertInput & { updatedAt: string }
>([
  [
    'asha.cbse@gaonlab.demo',
    {
      accountId: 'learner-demo-asha',
      email: 'asha.cbse@gaonlab.demo',
      studentName: 'Asha Rao',
      educationLevel: 'school',
      boardId: 'CBSE',
      grade: 8,
      medium: 'en',
      updatedAt: new Date().toISOString(),
    },
  ],
]);

export const engineeringService = {
  listInstitutions(filters?: { state?: string; q?: string }): AcademicInstitutionSummary[] {
    const q = filters?.q?.trim().toLowerCase() || '';
    const state = filters?.state?.trim() || '';
    return INSTITUTIONS.filter((inst) => {
      if (state && state !== 'All States' && inst.id !== 'other' && inst.state !== state) {
        return false;
      }
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        inst.shortName.toLowerCase().includes(q) ||
        inst.state.toLowerCase().includes(q)
      );
    });
  },

  addInstitution(
    input: Omit<AcademicInstitutionSummary, 'status'>
  ): AcademicInstitutionSummary {
    const existing = INSTITUTIONS.find((i) => i.id === input.id);
    if (existing) return existing;
    const added: AcademicInstitutionSummary = { ...input, status: 'extensible' };
    INSTITUTIONS.splice(INSTITUTIONS.length - 1, 0, added);
    return added;
  },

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

  upsertStudentAcademicProfile(input: StudentAcademicProfileUpsertInput) {
    const key = input.email.trim().toLowerCase();
    // Phase 7 safeguard: never push engineering fields onto Asha's school profile
    if (key === 'asha.cbse@gaonlab.demo' && input.educationLevel === 'undergraduate') {
      throw new Error('Cannot assign undergraduate engineering profile to Asha Rao school account');
    }

    const sanitized: StudentAcademicProfileUpsertInput & { updatedAt: string } =
      input.educationLevel === 'school'
        ? {
            accountId: input.accountId,
            email: key,
            studentName: input.studentName,
            educationLevel: 'school',
            boardId: input.boardId || 'CBSE',
            grade: input.grade ?? 8,
            medium: input.medium || 'en',
            updatedAt: new Date().toISOString(),
          }
        : {
            ...input,
            email: key,
            updatedAt: new Date().toISOString(),
          };

    inMemoryProfileStore.set(key, sanitized);
    return sanitized;
  },

  getStudentAcademicProfile(email: string) {
    return inMemoryProfileStore.get(email.trim().toLowerCase()) || null;
  },

  cleanupAshaRaoEngineeringData() {
    let removedProgressRecords = 0;
    for (const id of ['asha.cbse@gaonlab.demo', 'learner-demo-asha']) {
      const existing = inMemoryProgressStore.get(id);
      if (existing) {
        removedProgressRecords += existing.size;
        inMemoryProgressStore.delete(id);
      }
    }

    const restoredAsha = {
      accountId: 'learner-demo-asha',
      email: 'asha.cbse@gaonlab.demo',
      studentName: 'Asha Rao',
      educationLevel: 'school' as const,
      boardId: 'CBSE',
      grade: 8,
      medium: 'en',
      updatedAt: new Date().toISOString(),
    };
    inMemoryProfileStore.set('asha.cbse@gaonlab.demo', restoredAsha);

    return {
      removedProgressRecords,
      restoredProfile: restoredAsha,
    };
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
