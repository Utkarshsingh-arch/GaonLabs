import { ENGINEERING_BRANCHES } from '../data/engineeringBranches';
import { ACADEMIC_FRAMEWORKS, getInstitutionById } from '../data/engineeringInstitutions';
import type { AcademicStream, EducationLevel } from '../../../types';

export interface StudentRegistrationFormState {
  educationLevel: EducationLevel;
  // School fields
  boardId: string;
  grade: number;
  medium: string;
  // Undergraduate fields
  academicStream: AcademicStream | '';
  universityId: string;
  customUniversityName: string;
  academicFramework: string;
  engineeringBranchId: string;
  currentSemester: number | '';
}

export function createInitialStudentRegistrationState(): StudentRegistrationFormState {
  return {
    educationLevel: 'school',
    boardId: 'CBSE',
    grade: 8,
    medium: 'en',
    academicStream: '',
    universityId: '',
    customUniversityName: '',
    academicFramework: '',
    engineeringBranchId: '',
    currentSemester: '',
  };
}

export function applyEducationLevelChange(
  state: StudentRegistrationFormState,
  educationLevel: EducationLevel
): StudentRegistrationFormState {
  if (educationLevel === state.educationLevel) return state;
  if (educationLevel === 'school') {
    return {
      ...state,
      educationLevel: 'school',
      academicStream: '',
      universityId: '',
      customUniversityName: '',
      academicFramework: '',
      engineeringBranchId: '',
      currentSemester: '',
    };
  }
  return {
    ...state,
    educationLevel: 'undergraduate',
    academicStream: '',
    universityId: '',
    customUniversityName: '',
    academicFramework: '',
    engineeringBranchId: '',
    currentSemester: '',
  };
}

export function applyAcademicStreamChange(
  state: StudentRegistrationFormState,
  stream: AcademicStream | ''
): StudentRegistrationFormState {
  return {
    ...state,
    academicStream: stream,
    universityId: '',
    customUniversityName: '',
    academicFramework: '',
    engineeringBranchId: '',
    currentSemester: '',
  };
}

export function applyUniversityChange(
  state: StudentRegistrationFormState,
  universityId: string
): StudentRegistrationFormState {
  return {
    ...state,
    universityId,
    customUniversityName: universityId === 'other' ? state.customUniversityName : '',
    engineeringBranchId: '',
    currentSemester: '',
  };
}

export function applyBranchChange(
  state: StudentRegistrationFormState,
  engineeringBranchId: string
): StudentRegistrationFormState {
  return {
    ...state,
    engineeringBranchId,
    currentSemester: '',
  };
}

export function validateStudentRegistration(
  state: StudentRegistrationFormState
): string | null {
  if (state.educationLevel === 'school') {
    if (!state.boardId) return 'Please select your School Education Board.';
    if (!state.grade || state.grade < 1 || state.grade > 12) {
      return 'Please select your valid Class / Grade.';
    }
    if (!state.medium) return 'Please select a Medium of Instruction.';
    return null;
  }

  if (state.academicStream !== 'engineering') {
    return 'Please select Engineering as your academic stream.';
  }

  if (!state.universityId) {
    return 'Please select your University or Academic Authority.';
  }

  if (state.universityId === 'other' && !state.customUniversityName.trim()) {
    return 'Please enter the name of your university or institution.';
  }

  if (!state.engineeringBranchId) {
    return 'Please select your Engineering Branch.';
  }

  if (
    typeof state.currentSemester !== 'number' ||
    state.currentSemester < 1 ||
    state.currentSemester > 8
  ) {
    return 'Please select your Current Semester (Semester 1–8).';
  }

  return null;
}

export function resolveRegistrationMetadata(state: StudentRegistrationFormState) {
  const inst = getInstitutionById(state.universityId);
  const universityName =
    state.universityId === 'other'
      ? state.customUniversityName.trim()
      : inst?.name || state.universityId;
  const branch = ENGINEERING_BRANCHES.find((b) => b.id === state.engineeringBranchId);
  const framework = ACADEMIC_FRAMEWORKS.find((f) => f.id === state.academicFramework);

  return {
    universityName,
    universityState: inst?.state,
    engineeringBranchName: branch?.name || state.engineeringBranchId,
    academicFrameworkLabel: framework?.name || state.academicFramework || undefined,
  };
}
