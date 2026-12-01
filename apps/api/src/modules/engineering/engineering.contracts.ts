import { z } from 'zod';

export type EngineeringAvailability = 'active' | 'planned';
export type EngineeringProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'assessment_pending';

export interface AcademicInstitutionSummary {
  id: string;
  name: string;
  shortName: string;
  state: string;
  institutionType: 'state_technical_university' | 'autonomous_or_deemed' | 'central_institute' | 'other';
  status: 'active' | 'extensible';
}

export interface EngineeringBranchSummary {
  id: string;
  code: string;
  name: string;
  availability: EngineeringAvailability;
  semesterCount: number;
  activeSemesters: string[];
  description: string;
}

export interface EngineeringSemesterSummary {
  id: string;
  branchId: string;
  number: number;
  title: string;
  subtitle: string;
  availability: EngineeringAvailability;
  subjectCountPlanned: number;
  activeSubjectIds: string[];
}

export interface EngineeringSubjectSummary {
  id: string;
  semesterId: string;
  branchId: string;
  code: string;
  title: string;
  moduleCount: number;
  contentStatus: string;
}

export const CreateInstitutionSchema = z.object({
  id: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().min(3).max(200),
  shortName: z.string().min(2).max(120),
  state: z.string().min(2).max(100),
  institutionType: z.enum([
    'state_technical_university',
    'autonomous_or_deemed',
    'central_institute',
    'other',
  ]),
});

export const StudentAcademicProfileUpsertSchema = z.object({
  accountId: z.string().min(1).max(150).optional(),
  email: z.string().email().max(180),
  studentName: z.string().min(1).max(160),
  educationLevel: z.enum(['school', 'undergraduate']),
  academicStream: z.enum(['engineering']).optional(),
  universityId: z.string().max(120).optional(),
  universityName: z.string().max(220).optional(),
  universityState: z.string().max(120).optional(),
  academicFramework: z.string().max(160).optional(),
  engineeringBranchId: z.string().max(80).optional(),
  engineeringBranchName: z.string().max(180).optional(),
  currentSemester: z.number().int().min(1).max(8).optional(),
  boardId: z.string().max(80).optional(),
  grade: z.number().int().min(0).max(12).optional(),
  medium: z.string().max(40).optional(),
});

export type StudentAcademicProfileUpsertInput = z.infer<typeof StudentAcademicProfileUpsertSchema>;

export const ProgressUpsertSchema = z.object({
  studentId: z.string().min(1).max(120),
  subjectId: z.string().min(1).max(120),
  moduleId: z.string().min(1).max(120),
  lessonId: z.string().min(1).max(120),
  status: z.enum(['not_started', 'in_progress', 'completed', 'assessment_pending']),
});

export type ProgressUpsertInput = z.infer<typeof ProgressUpsertSchema>;
