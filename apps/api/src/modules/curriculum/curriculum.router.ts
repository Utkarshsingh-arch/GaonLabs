import fs from 'fs';
import path from 'path';
import { Router, Request, Response, NextFunction } from 'express';
import { curriculumService } from './curriculum.service';
import { CurriculumStatus } from '@gaonlab/shared-types';

export const curriculumRouter = Router();

const PACKS_DIR = path.resolve(__dirname, '../../../../village-explorer/public/curriculum/packs');

/**
 * GET /api/v1/curriculum/packs/:framework/:grade?language=en
 * Serves versioned, hashed curriculum packs for Village Builder with ETag caching.
 */
curriculumRouter.get('/packs/:framework/:grade', (req: Request, res: Response) => {
  const framework = req.params.framework.toLowerCase();
  const grade = parseInt(req.params.grade, 10);
  const language = ((req.query.language as string) || 'en').toLowerCase();

  if (!['ncert', 'ktbs'].includes(framework) || !Number.isFinite(grade) || grade < 6 || grade > 12) {
    res.status(400).json({ success: false, error: 'Unsupported framework or grade' });
    return;
  }

  const candidates = [
    path.join(PACKS_DIR, `${framework}-${grade}-${language}.json`),
    path.join(PACKS_DIR, `${framework}-${grade}-en.json`),
  ];

  const packFile = candidates.find((p) => fs.existsSync(p));
  if (!packFile) {
    res.status(404).json({ success: false, error: `Curriculum pack not found for ${framework}/${grade} (${language})` });
    return;
  }

  try {
    const raw = fs.readFileSync(packFile, 'utf-8');
    const pack = JSON.parse(raw);
    const etag = `"${pack.contentHash}"`;

    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).json(pack);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to read curriculum pack' });
  }
});

/**
 * GET /api/v1/curriculum/boards
 * List all registered Education Boards (e.g. CBSE, KARNATAKA_STATE_BOARD).
 */
curriculumRouter.get('/boards', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const boards = await curriculumService.getBoards();
    res.status(200).json({
      success: true,
      data: boards,
      count: boards.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/boards/:boardId/grades
 * List all available grades for a specific education board.
 */
curriculumRouter.get('/boards/:boardId/grades', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { boardId } = req.params;
    const grades = await curriculumService.getGradesForBoard(boardId);
    res.status(200).json({
      success: true,
      boardId,
      data: grades,
      count: grades.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/grades/:gradeId/subjects
 * List all available subjects for a specific grade/level (e.g. GRADE_6, GRADE_7, GRADE_8).
 * Optional query parameter: ?boardId=CBSE
 */
curriculumRouter.get('/grades/:gradeId/subjects', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { gradeId } = req.params;
    const boardId = req.query.boardId as string | undefined;
    const subjects = await curriculumService.getSubjectsForGrade(gradeId, boardId);
    res.status(200).json({
      success: true,
      gradeId,
      boardId: boardId || null,
      data: subjects,
      count: subjects.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/catalogue
 * Query the curriculum catalogue with optional filters:
 * ?boardId=CBSE&grade=6&levelId=GRADE_6&subjectId=SCIENCE&academicYear=2026-2027&medium=en&status=VERIFIED
 */
curriculumRouter.get('/catalogue', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter = {
      boardId: req.query.boardId as string | undefined,
      grade: req.query.grade ? parseInt(req.query.grade as string, 10) : undefined,
      levelId: req.query.levelId as string | undefined,
      subjectId: req.query.subjectId as string | undefined,
      academicYear: req.query.academicYear as string | undefined,
      medium: req.query.medium as string | undefined,
      status: req.query.status as CurriculumStatus | undefined,
    };

    const catalogue = await curriculumService.getCatalogue(filter);
    res.status(200).json({
      success: true,
      filter,
      data: catalogue,
      count: catalogue.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/publishers
 * List all registered textbook publishers (e.g. NCERT_PUB, KTBS).
 */
curriculumRouter.get('/publishers', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const publishers = await curriculumService.getPublishers();
    res.status(200).json({
      success: true,
      data: publishers,
      count: publishers.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/publishers/:publisherId/textbooks
 * List textbooks published by a specific publisher (e.g. NCERT_PUB, KTBS).
 */
curriculumRouter.get('/publishers/:publisherId/textbooks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { publisherId } = req.params;
    const filter = {
      publisherId,
      grade: req.query.grade ? parseInt(req.query.grade as string, 10) : undefined,
      levelId: req.query.levelId as string | undefined,
      subjectId: req.query.subjectId as string | undefined,
      medium: req.query.medium as string | undefined,
      status: req.query.status as CurriculumStatus | undefined,
    };
    const textbooks = await curriculumService.getTextbooks(filter);
    res.status(200).json({
      success: true,
      publisherId,
      filter,
      data: textbooks,
      count: textbooks.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/national-catalogue
 * Query the NCERT National Reference Catalogue directly (independent of board adoption).
 */
curriculumRouter.get('/national-catalogue', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter = {
      grade: req.query.grade ? parseInt(req.query.grade as string, 10) : undefined,
      levelId: req.query.levelId as string | undefined,
      subjectId: req.query.subjectId as string | undefined,
      medium: req.query.medium as string | undefined,
      status: req.query.status as CurriculumStatus | undefined,
    };
    const catalogue = await curriculumService.getNationalCatalogue(filter);
    res.status(200).json({
      success: true,
      authority: 'NCERT',
      filter,
      data: catalogue,
      count: catalogue.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/textbooks
 * List all textbooks across publishers with optional filtering.
 */
curriculumRouter.get('/textbooks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter = {
      publisherId: req.query.publisherId as string | undefined,
      grade: req.query.grade ? parseInt(req.query.grade as string, 10) : undefined,
      levelId: req.query.levelId as string | undefined,
      subjectId: req.query.subjectId as string | undefined,
      medium: req.query.medium as string | undefined,
      status: req.query.status as CurriculumStatus | undefined,
    };
    const textbooks = await curriculumService.getTextbooks(filter);
    res.status(200).json({
      success: true,
      filter,
      data: textbooks,
      count: textbooks.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/textbooks/:textbookId
 * Retrieve detailed textbook information including publisher and available editions.
 */
curriculumRouter.get('/textbooks/:textbookId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { textbookId } = req.params;
    const textbook = await curriculumService.getTextbookById(textbookId);
    res.status(200).json({
      success: true,
      data: textbook,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/editions/:editionId/chapters
 * Retrieve the chapter list and learning outcomes for a specific textbook edition.
 */
curriculumRouter.get('/editions/:editionId/chapters', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { editionId } = req.params;
    const chapters = await curriculumService.getChaptersByEditionId(editionId);
    res.status(200).json({
      success: true,
      editionId,
      data: chapters,
      count: chapters.length,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/curriculum/resolve/:learnerId
 * Resolve complete active curriculum tree for a specific enrolled student.
 */
curriculumRouter.get('/resolve/:learnerId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { learnerId } = req.params;
    const resolved = await curriculumService.resolveStudentCurriculum(learnerId);
    res.status(200).json({
      success: true,
      data: resolved,
    });
  } catch (err) {
    next(err);
  }
});
