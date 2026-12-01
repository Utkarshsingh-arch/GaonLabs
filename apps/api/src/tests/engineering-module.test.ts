import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

describe('Engineering Learning API Routes (/api/v1/engineering)', () => {
  const app = createApp();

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
      studentId: 'asha',
      status: 'xp_boost',
    });
    expect(bad.status).toBe(400);

    const postRes = await request(app).post('/api/v1/engineering/progress').send({
      studentId: 'asha@gaonlabs.demo',
      subjectId: 'c-programming',
      moduleId: 'c-mod-1-algorithms',
      lessonId: 'c-mod-1-lesson-1',
      status: 'completed',
    });
    expect(postRes.status).toBe(200);
    expect(postRes.body.data.status).toBe('completed');

    const getRes = await request(app).get(
      '/api/v1/engineering/progress/asha%40gaonlabs.demo'
    );
    expect(getRes.status).toBe(200);
    expect(getRes.body.count).toBe(1);
    expect(getRes.body.data[0].lessonId).toBe('c-mod-1-lesson-1');
  });
});
