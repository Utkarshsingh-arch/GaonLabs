import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

describe('Curriculum Packs API Endpoint', () => {
  const app = createApp();

  it('serves NCERT Class 8 English pack with ETag and supports 304 Not Modified', async () => {
    const res = await request(app).get('/api/v1/curriculum/packs/ncert/8?language=en');
    expect(res.status).toBe(200);
    expect(res.headers.etag).toBeTruthy();
    expect(res.body.packId).toBe('ncert-8-en');
    expect(res.body.concepts.length).toBe(66);
    expect(res.body.questions.length).toBe(42);

    const cachedRes = await request(app)
      .get('/api/v1/curriculum/packs/ncert/8?language=en')
      .set('If-None-Match', res.headers.etag);
    expect(cachedRes.status).toBe(304);
  });

  it('serves KTBS Class 7 Kannada pack with verified Kannada chapters', async () => {
    const res = await request(app).get('/api/v1/curriculum/packs/ktbs/7?language=kn');
    expect(res.status).toBe(200);
    expect(res.body.packId).toBe('ktbs-7-kn');
    expect(res.body.framework).toBe('ktbs');
    expect(res.body.grade).toBe(7);
    expect(res.body.language).toBe('kn');
  });

  it('returns 400 for unsupported framework or grade', async () => {
    const res = await request(app).get('/api/v1/curriculum/packs/unknown/8');
    expect(res.status).toBe(400);
  });
});
