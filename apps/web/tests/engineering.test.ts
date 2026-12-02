import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  BUNDLED_COURSES,
  SUBJECT_COURSE_MAPPINGS,
  buildCourseViewerUrl,
  getCoursesForBranch,
  getMappingsForSubject,
} from '../src/features/engineering/data/courseMaterialsRegistry';
import { ENGINEERING_BRANCHES } from '../src/features/engineering/data/engineeringBranches';
import {
  ACADEMIC_FRAMEWORKS,
  ENGINEERING_INSTITUTIONS,
  filterInstitutions,
  getInstitutionStates,
} from '../src/features/engineering/data/engineeringInstitutions';
import { CSE_SEMESTERS } from '../src/features/engineering/data/cseSemesters';
import {
  CSE_SEMESTER_1_SUBJECTS,
  getAllCseSem1InteractiveLabs,
  getAllCseSem1Lessons,
  getCseSem1SubjectById,
} from '../src/features/engineering/data/cseSem1Registry';
import {
  analyzeTwoByTwoMatrix,
  computeLoopTrace,
  computeMemoryTrace,
  computePointerTrace,
  convertNumberRepresentations,
  evaluateLogicGate,
  evaluateMathCurve,
  generateTruthTable,
  inspectMemoryBytes,
  minimizeThreeVarKMap,
  stepFetchDecodeExecute,
} from '../src/features/engineering/engine/engineeringLabEngines';
import {
  cleanupAshaEngineeringArtifacts,
  deriveModuleProgressStatus,
  evaluateQuestionAnswer,
  loadEngineeringProgress,
} from '../src/features/engineering/services/engineeringStorage';
import {
  evaluatePracticeProgram,
  executeSimulatedCProgram,
} from '../src/features/engineering/engine/practiceCompilerEngine';
import {
  applyAcademicStreamChange,
  applyBranchChange,
  applyEducationLevelChange,
  applyUniversityChange,
  createInitialStudentRegistrationState,
  resolveRegistrationMetadata,
  validateStudentRegistration,
} from '../src/features/engineering/services/registrationFlow';
import {
  DEMO_PROFILES,
  getPortalRouteForProfile,
  isEngineeringStudentProfile,
} from '../src/services/demoAuth';

describe('Dynamic Registration, Institutions & Student Routing (Phases 1-2 & 7)', () => {
  it('lists VTU first, supports multi-state search, includes Other/Not Listed, and separates AICTE frameworks', () => {
    expect(ENGINEERING_INSTITUTIONS[0].id).toBe('vtu');
    expect(ENGINEERING_INSTITUTIONS[0].name).toContain('Visvesvaraya Technological University');
    expect(ENGINEERING_INSTITUTIONS.some((i) => i.id === 'other')).toBe(true);
    expect(getInstitutionStates()).toContain('Karnataka');
    expect(getInstitutionStates()).toContain('Tamil Nadu');

    const karnatakaMatches = filterInstitutions('vtu', 'Karnataka');
    expect(karnatakaMatches[0].id).toBe('vtu');
    expect(filterInstitutions('', 'Tamil Nadu').some((i) => i.id === 'anna-university')).toBe(true);
    expect(ACADEMIC_FRAMEWORKS.some((f) => f.id === 'aicte-aligned')).toBe(true);
    expect(ENGINEERING_INSTITUTIONS.some((i) => i.id.toLowerCase() === 'aicte')).toBe(false);
  });

  it('validates conditional registration flow and cascades dependent field resets', () => {
    // School default passes CBSE validation (TEST 1)
    let form = createInitialStudentRegistrationState();
    expect(form.educationLevel).toBe('school');
    expect(validateStudentRegistration(form)).toBeNull();

    // Switch to Undergraduate (TEST 2-4)
    form = applyEducationLevelChange(form, 'undergraduate');
    expect(validateStudentRegistration(form)).toMatch(/engineering/i);

    form = applyAcademicStreamChange(form, 'engineering');
    expect(validateStudentRegistration(form)).toMatch(/university/i);

    form = applyUniversityChange(form, 'vtu');
    expect(validateStudentRegistration(form)).toMatch(/branch/i);

    form = applyBranchChange(form, 'cse');
    expect(validateStudentRegistration(form)).toMatch(/semester/i);

    form = { ...form, currentSemester: 1, academicFramework: 'aicte-aligned' };
    expect(validateStudentRegistration(form)).toBeNull();

    const meta = resolveRegistrationMetadata(form);
    expect(meta.universityName).toContain('VTU');
    expect(meta.universityState).toBe('Karnataka');
    expect(meta.engineeringBranchName).toContain('Computer Science');
    expect(meta.academicFrameworkLabel).toContain('AICTE');

    // Cascading reset: changing branch resets currentSemester
    const changedBranch = applyBranchChange(form, 'ece');
    expect(changedBranch.currentSemester).toBe('');
    expect(validateStudentRegistration(changedBranch)).toMatch(/semester/i);

    // Other / Not Listed requires custom institution name
    const otherInst = applyUniversityChange(form, 'other');
    expect(validateStudentRegistration(otherInst)).toMatch(/enter the name/i);
  });

  it('routes School students (including Asha Rao) to /app/dashboard and Engineering students to /engineering', () => {
    expect(DEMO_PROFILES.asha.educationLevel).toBe('school');
    expect(DEMO_PROFILES.asha.boardId).toBe('CBSE');
    expect(DEMO_PROFILES.asha.grade).toBe(8);
    expect(isEngineeringStudentProfile(DEMO_PROFILES.asha)).toBe(false);
    expect(getPortalRouteForProfile(DEMO_PROFILES.asha)).toBe('/app/dashboard');

    const engProfile = {
      accountType: 'LEARNER' as const,
      name: 'Karthik N',
      email: 'karthik.vtu@example.com',
      educationLevel: 'undergraduate' as const,
      academicStream: 'engineering' as const,
      universityId: 'vtu',
      universityName: 'Visvesvaraya Technological University (VTU)',
      engineeringBranchId: 'cse',
      engineeringBranchName: 'Computer Science Engineering',
      currentSemester: 1,
      boardId: 'ENGINEERING',
      boardName: 'Visvesvaraya Technological University (VTU)',
      grade: 0,
      medium: 'en',
      mediumName: 'English',
      subjects: [],
    };
    expect(isEngineeringStudentProfile(engProfile)).toBe(true);
    expect(getPortalRouteForProfile(engProfile)).toBe('/engineering');
  });

  it('safely removes any accidental Asha engineering localStorage artifacts without affecting school fields', () => {
    const store = new Map<string, string>();
    store.set('gaonlabs:engineering:progress:v1:asha.cbse@gaonlab.demo', '{"lessonProgress":{}}');
    store.set('gaonlabs:engineering:progress:v1:learner-demo-asha', '{"lessonProgress":{}}');
    store.set('gaonlabs:engineering:progress:v1:eng.student@gaonlab.demo', '{"lessonProgress":{"l1":{}}}');

    (globalThis as any).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    };

    cleanupAshaEngineeringArtifacts();
    expect(store.has('gaonlabs:engineering:progress:v1:asha.cbse@gaonlab.demo')).toBe(false);
    expect(store.has('gaonlabs:engineering:progress:v1:learner-demo-asha')).toBe(false);
    expect(store.has('gaonlabs:engineering:progress:v1:eng.student@gaonlab.demo')).toBe(true);
    delete (globalThis as any).window;
  });

  it('verifies all bundled base coursebooks, chapters, and subject-mapped C/Python files exist in public/courses', () => {
    const publicRoot = path.resolve(__dirname, '../public');
    expect(BUNDLED_COURSES.length).toBe(5);

    for (const course of BUNDLED_COURSES) {
      const entryPath = path.join(publicRoot, course.basePath, course.entryFile);
      expect(fs.existsSync(entryPath), `Missing entry ${entryPath}`).toBe(true);

      for (const ch of course.chapters) {
        const chPath = path.join(publicRoot, course.basePath, ch.file);
        expect(fs.existsSync(chPath), `Missing chapter ${chPath}`).toBe(true);
      }
    }

    for (const [subjectId, items] of Object.entries(SUBJECT_COURSE_MAPPINGS)) {
      expect(getMappingsForSubject(subjectId).length).toBeGreaterThan(0);
      for (const item of items) {
        const course = BUNDLED_COURSES.find((c) => c.id === item.courseId)!;
        const resolved = path.join(publicRoot, course.basePath, item.file);
        expect(fs.existsSync(resolved), `Missing subject mapping ${resolved}`).toBe(true);
        expect(buildCourseViewerUrl(item.courseId, item.file)).toContain('/engineering/course-viewer');
      }
    }

    expect(getCoursesForBranch('ece').some((c) => c.id === 'embedded-c')).toBe(true);
    expect(getCoursesForBranch('ise').some((c) => c.id === 'learn-python')).toBe(true);
  });

  it('executes C practice code, evaluates stdin/test cases, and computes exact working percentages', () => {
    const loopCode = `#include <stdio.h>
int main(void) {
  int sum = 0;
  for (int i = 1; i <= 5; i++) sum += i;
  printf("Sum = %d\\n", sum);
  return 0;
}`;
    const simpleRun = executeSimulatedCProgram(loopCode);
    expect(simpleRun.ok).toBe(true);
    expect(simpleRun.stdout).toBe('Sum = 15');

    const ioCode = `#include <stdio.h>
int main(void) {
  int a = 0, b = 0;
  scanf("%d %d", &a, &b);
  printf("%d\\n", a + b);
  return 0;
}`;
    const gradedPartial = evaluatePracticeProgram(loopCode, '', [
      { id: '1', label: 'Exact match', stdin: '', expectedOutput: 'Sum = 15', explanation: '' },
      { id: '2', label: 'Different output', stdin: '', expectedOutput: 'Sum = 20', explanation: '' },
    ]);
    expect(gradedPartial.passedChecks).toBe(1);
    expect(gradedPartial.totalChecks).toBe(2);
    expect(gradedPartial.workingPercent).toBe(50);

    const gradedIo = evaluatePracticeProgram(ioCode, '4 6', [
      { id: '1', label: '4+6', stdin: '4 6', expectedOutput: '10', explanation: '' },
      { id: '2', label: '14+28', stdin: '14 28', expectedOutput: '42', explanation: '' },
    ]);
    expect(gradedIo.workingPercent).toBe(100);
    expect(gradedIo.passedChecks).toBe(2);

    const badSyntax = executeSimulatedCProgram('int main() { printf("hi");');
    expect(badSyntax.ok).toBe(false);
    expect(badSyntax.error).toMatch(/unbalanced braces/i);

    const missingSemi = executeSimulatedCProgram('int main(void) {\n  int x = 5\n  return 0;\n}');
    expect(missingSemi.ok).toBe(false);
    expect(missingSemi.error).toMatch(/Line \d+.*(expected|;)/i);

    const undeclaredVar = executeSimulatedCProgram('int main(void) {\n  printf("%d", nope);\n  return 0;\n}');
    expect(undeclaredVar.ok).toBe(false);
    expect(undeclaredVar.error).toMatch(/Line 2.*undeclared/i);

    const undefinedFn = executeSimulatedCProgram('int main(void) {\n  mysteryFn(1);\n  return 0;\n}');
    expect(undefinedFn.ok).toBe(false);
    expect(undefinedFn.error).toMatch(/Line 2.*undefined|not declared/i);

    const pointerAndMultiDecl = executeSimulatedCProgram(`#include <stdio.h>
int main(void) {
  int a = 3, b = 4;
  int x = a + b;
  int *p = &x;
  *p = 99;
  printf("%d %d", a + b, x);
  return 0;
}`);
    expect(pointerAndMultiDecl.ok).toBe(true);
    expect(pointerAndMultiDecl.stdout).toBe('7 99');

    const freeFormEval = evaluatePracticeProgram(
      '#include <stdio.h>\nint main(void) { printf("Dynamic OK"); return 0; }',
      '',
      []
    );
    expect(freeFormEval.ok).toBe(true);
    expect(freeFormEval.passedChecks).toBe(2);
    expect(freeFormEval.totalChecks).toBe(2);
    expect(freeFormEval.workingPercent).toBe(100);
  });
});

describe('Engineering Curriculum Architecture Integrity', () => {
  it('defines all 6 branches with CSE active and 5 planned branches', () => {
    expect(ENGINEERING_BRANCHES.map((b) => b.id)).toEqual([
      'cse',
      'ece',
      'me',
      'ce',
      'ee',
      'ise',
    ]);
    expect(ENGINEERING_BRANCHES.filter((b) => b.availability === 'active').length).toBe(1);
    expect(ENGINEERING_BRANCHES.filter((b) => b.availability === 'planned').length).toBe(5);
  });

  it('defines 8 CSE semesters with only Semester 1 active', () => {
    expect(CSE_SEMESTERS.length).toBe(8);
    expect(CSE_SEMESTERS[0].id).toBe('semester-1');
    expect(CSE_SEMESTERS[0].availability).toBe('active');
    for (let i = 1; i < 8; i++) {
      expect(CSE_SEMESTERS[i].availability).toBe('planned');
    }
  });

  it('includes all 4 CSE Semester 1 subjects and all 34 proposed modules', () => {
    expect(CSE_SEMESTER_1_SUBJECTS.length).toBe(4);
    expect(getCseSem1SubjectById('c-programming')?.modules.length).toBe(10);
    expect(getCseSem1SubjectById('mathematics')?.modules.length).toBe(8);
    expect(getCseSem1SubjectById('digital-logic')?.modules.length).toBe(8);
    expect(getCseSem1SubjectById('computer-fundamentals')?.modules.length).toBe(8);

    const totalModules = CSE_SEMESTER_1_SUBJECTS.reduce(
      (sum, subj) => sum + subj.modules.length,
      0
    );
    expect(totalModules).toBe(34);
    expect(getAllCseSem1Lessons().length).toBeGreaterThanOrEqual(34);
    expect(getAllCseSem1InteractiveLabs().length).toBeGreaterThanOrEqual(8);
  });

  it('attaches verified/institutional academic references cleanly across subjects', () => {
    for (const subj of CSE_SEMESTER_1_SUBJECTS) {
      expect(subj.references.length).toBeGreaterThan(0);
      for (const ref of subj.references) {
        expect(ref.sourceOrganisation.length).toBeGreaterThan(0);
        expect(ref.sourceUrl.startsWith('https://')).toBe(true);
      }
    }
  });
});

describe('Engineering Interactive Lab Engines', () => {
  it('evaluates logic gates and truth tables accurately', () => {
    expect(evaluateLogicGate('XOR', 1, 0)).toBe(1);
    expect(evaluateLogicGate('XOR', 1, 1)).toBe(0);
    expect(evaluateLogicGate('NAND', 1, 1)).toBe(0);
    expect(evaluateLogicGate('NAND', 0, 1)).toBe(1);
    const xnorTable = generateTruthTable('XNOR');
    expect(xnorTable.map((r) => r.out)).toEqual([1, 0, 0, 1]);
  });

  it('converts unsigned and 2s complement signed 8-bit numbers accurately', () => {
    const unsigned = convertNumberRepresentations(173, false);
    expect(unsigned.binary8).toBe('10101101');
    expect(unsigned.hex).toBe('AD');
    expect(unsigned.octal).toBe('255');

    const signed = convertNumberRepresentations(-25, true);
    expect(signed.binary8).toBe('11100111');
    expect(signed.hex).toBe('E7');
    expect(signed.signed8Value).toBe(-25);
  });

  it('minimises 3-variable Karnaugh Maps accurately', () => {
    const mask = (1 << 2) | (1 << 3) | (1 << 6) | (1 << 7);
    const res = minimizeThreeVarKMap(mask);
    expect(res.activeMinterms).toEqual([2, 3, 6, 7]);
    expect(res.simplifiedSop).toBe('B');
  });

  it('computes exact derivatives, integrals, matrix determinants and eigenvalues', () => {
    const curve = evaluateMathCurve('quadratic', 1, 0, 2, 3);
    expect(curve.fx0).toBe(4);
    expect(curve.slopeAtX0).toBe(4);
    expect(curve.definiteIntegral0ToXEnd).toBe(9);

    const mat = analyzeTwoByTwoMatrix(4, 1, 2, 3);
    expect(mat.determinant).toBe(10);
    expect(mat.trace).toBe(7);
    expect(mat.invertible).toBe(true);
    expect(mat.eigenvaluesDescription).toContain('5');
    expect(mat.eigenvaluesDescription).toContain('2');
  });

  it('traces UTF-8 bytes, CPU Fetch-Decode-Execute cycles, and C memory/loop/pointer models', () => {
    const bytes = inspectMemoryBytes('AB');
    expect(bytes.map((b) => b.hex)).toEqual(['41', '42']);

    const halted = stepFetchDecodeExecute(12);
    expect(halted.phase).toBe('HALTED');
    expect(halted.acc).toBe(42);
    expect(halted.memory['0x12']).toBe(42);

    const cMem = computeMemoryTrace(7, 2);
    expect(cMem.integerQuotient).toBe(3);
    expect(cMem.doubleQuotient).toBe(3.5);

    const loop = computeLoopTrace(5, true);
    expect(loop.finalSum).toBe(15);
    expect(loop.totalIterations).toBe(5);

    const ptr = computePointerTrace(42, 2);
    expect(ptr.pointedHex).toBe('0x1008');
    expect(ptr.dereferencedValue).toBe(62);
  });

  it('derives accurate progress statuses without fake gamification metrics', () => {
    const cSubj = getCseSem1SubjectById('c-programming')!;
    const mod1 = cSubj.modules[0];
    const empty = loadEngineeringProgress('test-student');
    expect(deriveModuleProgressStatus(mod1, empty)).toBe('not_started');

    const withCompletedLesson = {
      ...empty,
      lessonProgress: {
        [mod1.lessons[0].id]: {
          lessonId: mod1.lessons[0].id,
          moduleId: mod1.id,
          subjectId: cSubj.id,
          status: 'completed' as const,
          lastUpdatedAt: new Date().toISOString(),
        },
      },
    };
    expect(deriveModuleProgressStatus(mod1, withCompletedLesson)).toBe('assessment_pending');

    expect(
      evaluateQuestionAnswer(
        {
          id: 'q1',
          type: 'numeric',
          prompt: '2+2',
          numericAnswer: 4,
          numericTolerance: 0,
          explanation: '4',
          topicTag: 'arith',
        },
        '4'
      )
    ).toBe(true);
  });
});
