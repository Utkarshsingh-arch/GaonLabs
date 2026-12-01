import { Router, Request, Response } from 'express';
import { ProgressUpsertSchema } from './engineering.contracts';
import { engineeringService } from './engineering.service';

export const engineeringRouter = Router();

/**
 * GET /api/v1/engineering/branches
 * Lists supported engineering branches with honest active vs planned availability.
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
 * Lists all 8 semesters for a given engineering branch.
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
 * Lists subjects for an active semester (empty for planned semesters).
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
 * Retrieves recorded progress entries for a student.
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
 * Records/updates real student lesson progress (no XP or gamification points).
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
