import { z } from 'zod';

export type EngineeringAvailability = 'active' | 'planned';
export type EngineeringProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'assessment_pending';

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

export const ProgressUpsertSchema = z.object({
  studentId: z.string().min(1).max(120),
  subjectId: z.string().min(1).max(120),
  moduleId: z.string().min(1).max(120),
  lessonId: z.string().min(1).max(120),
  status: z.enum(['not_started', 'in_progress', 'completed', 'assessment_pending']),
});

export type ProgressUpsertInput = z.infer<typeof ProgressUpsertSchema>;
