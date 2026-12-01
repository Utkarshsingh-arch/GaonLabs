import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

describe('Engineering Learning API Routes (/api/v1/engineering)', () => {
  const app = createApp();

  it('lists extensible universities starting with VTU and supports state/query filtering', async () => {
    const res = await request(app).get('/api/v1/engineering/institutions');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data[0].id).toBe('vtu');
    expect(res.body.data.some((i: { id: string }) => i.id === 'other')).toBe(true);

    const karnataka = await request(app).get(
      '/api/v1/engineering/institutions?state=Karnataka'
    );
    expect(karnataka.status).toBe(200);
    expect(karnataka.body.data.some((i: { id: string }) => i.id === 'vtu')).toBe(true);

    const addInst = await request(app).post('/api/v1/engineering/institutions').send({
      id: 'nitk-surathkal',
      name: 'National Institute of Technology Karnataka (NITK)',
      shortName: 'NITK, Surathkal',
      state: 'Karnataka',
      institutionType: 'central_institute',
    });
    expect(addInst.status).toBe(201);
  });

  it('saves and retrieves undergraduate engineering profile and blocks overwriting Asha school account', async () => {
    const saveEng = await request(app).post('/api/v1/engineering/profiles').send({
      email: 'robin.eng@gaonlab.demo',
      studentName: 'Robin',
      educationLevel: 'undergraduate',
      academicStream: 'engineering',
      universityId: 'vtu',
      universityName: 'Visvesvaraya Technological University (VTU)',
      universityState: 'Karnataka',
      academicFramework: 'AICTE Model Curriculum Aligned',
      engineeringBranchId: 'cse',
      engineeringBranchName: 'Computer Science Engineering',
      currentSemester: 1,
    });
    expect(saveEng.status).toBe(200);
    expect(saveEng.body.data.universityId).toBe('vtu');
    expect(saveEng.body.data.academicFramework).toBe('AICTE Model Curriculum Aligned');
    expect(saveEng.body.data.engineeringBranchId).toBe('cse');
    expect(saveEng.body.data.currentSemester).toBe(1);

    const getEng = await request(app).get('/api/v1/engineering/profiles/robin.eng%40gaonlab.demo');
    expect(getEng.status).toBe(200);
    expect(getEng.body.data.educationLevel).toBe('undergraduate');

    const badAsha = await request(app).post('/api/v1/engineering/profiles').send({
      email: 'asha.cbse@gaonlab.demo',
      studentName: 'Asha Rao',
      educationLevel: 'undergraduate',
      academicStream: 'engineering',
      engineeringBranchId: 'cse',
      currentSemester: 1,
    });
    expect(badAsha.status).toBe(400);

    const cleanupRes = await request(app).post('/api/v1/engineering/cleanup/asha');
    expect(cleanupRes.status).toBe(200);
    expect(cleanupRes.body.data.restoredProfile.educationLevel).toBe('school');
    expect(cleanupRes.body.data.restoredProfile.boardId).toBe('CBSE');
    expect(cleanupRes.body.data.restoredProfile.grade).toBe(8);
  });

  it('lists 6 engineering branches with only CSE active', async () => {
    const res = await request(app).get('/api/v1/engineering/branches');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(6);

    const cse = res.body.data.find((b: { id: string }) => b.id === 'cse');
    expect(cse).toBeDefined();
    expect(cse.availability).toBe('active');
    expect(cse.activeSemesters).toContain('semester-1');

    const planned = res.body.data.filter(
      (b: { availability: string }) => b.availability === 'planned'
    );
    expect(planned.length).toBe(5);
  });

  it('lists 8 semesters for CSE with semester-1 active and 2..8 planned', async () => {
    const res = await request(app).get('/api/v1/engineering/branches/cse/semesters');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(8);
    expect(res.body.data[0].id).toBe('semester-1');
    expect(res.body.data[0].availability).toBe('active');
    for (let i = 1; i < 8; i++) {
      expect(res.body.data[i].availability).toBe('planned');
      expect(res.body.data[i].activeSubjectIds).toEqual([]);
    }
  });

  it('returns 404 for unknown branch semester lookup', async () => {
    const res = await request(app).get('/api/v1/engineering/branches/aerospace/semesters');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('lists the 4 CSE Semester 1 subjects with exact module counts', async () => {
    const res = await request(app).get(
      '/api/v1/engineering/branches/cse/semesters/semester-1/subjects'
    );
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(4);
    const byId = Object.fromEntries(
      res.body.data.map((s: { id: string; moduleCount: number }) => [s.id, s.moduleCount])
    );
    expect(byId['c-programming']).toBe(10);
    expect(byId['mathematics']).toBe(8);
    expect(byId['digital-logic']).toBe(8);
    expect(byId['computer-fundamentals']).toBe(8);
  });

  it('validates and persists real student lesson progress without XP', async () => {
    const bad = await request(app).post('/api/v1/engineering/progress').send({
      studentId: 'student.eng',
      status: 'xp_boost',
    });
    expect(bad.status).toBe(400);

    const postRes = await request(app).post('/api/v1/engineering/progress').send({
      studentId: 'student.eng@gaonlab.demo',
      subjectId: 'c-programming',
      moduleId: 'c-mod-1-algorithms',
      lessonId: 'c-mod-1-lesson-1',
      status: 'completed',
    });
    expect(postRes.status).toBe(200);
    expect(postRes.body.data.status).toBe('completed');

    const getRes = await request(app).get(
      '/api/v1/engineering/progress/student.eng%40gaonlab.demo'
    );
    expect(getRes.status).toBe(200);
    expect(getRes.body.count).toBe(1);
    expect(getRes.body.data[0].lessonId).toBe('c-mod-1-lesson-1');
  });
});
