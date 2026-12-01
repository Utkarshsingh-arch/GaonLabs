import { describe, it, expect } from 'vitest';
import { ENGINEERING_BRANCHES } from '../src/features/engineering/data/engineeringBranches';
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
  deriveModuleProgressStatus,
  evaluateQuestionAnswer,
  loadEngineeringProgress,
} from '../src/features/engineering/services/engineeringStorage';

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
