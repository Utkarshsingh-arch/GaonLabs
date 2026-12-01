import { Router, Request, Response } from 'express';
import {
  CreateInstitutionSchema,
  ProgressUpsertSchema,
  StudentAcademicProfileUpsertSchema,
} from './engineering.contracts';
import { engineeringService } from './engineering.service';

export const engineeringRouter = Router();

/**
 * GET /api/v1/engineering/institutions
 * Lists extensible universities & academic authorities across Indian states.
 */
engineeringRouter.get('/institutions', (req: Request, res: Response) => {
  const state = typeof req.query.state === 'string' ? req.query.state : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const institutions = engineeringService.listInstitutions({ state, q });
  res.json({
    success: true,
    data: institutions,
    count: institutions.length,
  });
});

/**
 * POST /api/v1/engineering/institutions
 * Extensible administrator hook to register an institution into the catalogue.
 */
engineeringRouter.post('/institutions', (req: Request, res: Response) => {
  const parsed = CreateInstitutionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: 'Invalid institution payload',
      details: parsed.error.flatten(),
    });
    return;
  }
  const inst = engineeringService.addInstitution(parsed.data);
  res.status(201).json({
    success: true,
    data: inst,
  });
});

/**
 * GET /api/v1/engineering/profiles/:email
 * Retrieves saved student education/academic routing profile.
 */
engineeringRouter.get('/profiles/:email', (req: Request, res: Response) => {
  const profile = engineeringService.getStudentAcademicProfile(req.params.email);
  if (!profile) {
    res.status(404).json({
      success: false,
      error: 'Academic profile not found',
    });
    return;
  }
  res.json({
    success: true,
    data: profile,
  });
});

/**
 * POST /api/v1/engineering/profiles
 * Saves or updates an authenticated student's education pathway profile.
 */
engineeringRouter.post('/profiles', (req: Request, res: Response) => {
  const parsed = StudentAcademicProfileUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: 'Invalid academic profile payload',
      details: parsed.error.flatten(),
    });
    return;
  }
  try {
    const profile = engineeringService.upsertStudentAcademicProfile(parsed.data);
    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      error: err?.message || 'Unable to save academic profile',
    });
  }
});

/**
 * POST /api/v1/engineering/cleanup/asha
 * Phase 7 targeted safe cleanup restoring Asha Rao's School / CBSE / Class 8 record
 * and removing erroneous engineering associations without affecting school records.
 */
engineeringRouter.post('/cleanup/asha', (_req: Request, res: Response) => {
  const result = engineeringService.cleanupAshaRaoEngineeringData();
  res.json({
    success: true,
    data: result,
  });
});

/**
 * GET /api/v1/engineering/branches
 */
engineeringRouter.get('/branches', (_req: Request, res: Response) => {
  const branches = engineeringService.listBranches();
  res.json({
    success: true,
    data: branches,
    count: branches.length,
  });
});

/**
 * GET /api/v1/engineering/branches/:branchId/semesters
 */
engineeringRouter.get('/branches/:branchId/semesters', (req: Request, res: Response) => {
  const semesters = engineeringService.listSemestersForBranch(req.params.branchId);
  if (!semesters) {
    res.status(404).json({
      success: false,
      error: `Unknown engineering branch: ${req.params.branchId}`,
    });
    return;
  }
  res.json({
    success: true,
    data: semesters,
    count: semesters.length,
  });
});

/**
 * GET /api/v1/engineering/branches/:branchId/semesters/:semesterId/subjects
 */
engineeringRouter.get(
  '/branches/:branchId/semesters/:semesterId/subjects',
  (req: Request, res: Response) => {
    const subjects = engineeringService.listSubjectsForSemester(
      req.params.branchId,
      req.params.semesterId
    );
    res.json({
      success: true,
      data: subjects,
      count: subjects.length,
    });
  }
);

/**
 * GET /api/v1/engineering/progress/:studentId
 */
engineeringRouter.get('/progress/:studentId', (req: Request, res: Response) => {
  const records = engineeringService.getStudentProgress(req.params.studentId);
  res.json({
    success: true,
    data: records,
    count: records.length,
  });
});

/**
 * POST /api/v1/engineering/progress
 */
engineeringRouter.post('/progress', (req: Request, res: Response) => {
  const parsed = ProgressUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: 'Invalid progress payload',
      details: parsed.error.flatten(),
    });
    return;
  }
  const record = engineeringService.upsertStudentProgress(parsed.data);
  res.status(200).json({
    success: true,
    data: record,
  });
});
