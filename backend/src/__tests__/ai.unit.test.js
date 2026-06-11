const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../testApp');

let mongoServer;
let token;
const LONG_TEXT = 'a'.repeat(10001);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'aiunit@test.com', password: 'password123' });
  token = res.body.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('POST /api/ai/resume-analysis', () => {
  test('returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/ai/resume-analysis')
      .send({ resumeText: 'some resume' });
    expect(res.status).toBe(401);
  });

  test('returns 400 on empty resumeText', async () => {
    const res = await request(app)
      .post('/api/ai/resume-analysis')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: '' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test('returns 400 on whitespace-only resumeText', async () => {
    const res = await request(app)
      .post('/api/ai/resume-analysis')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: '   ' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when resumeText exceeds 10,000 chars', async () => {
    const res = await request(app)
      .post('/api/ai/resume-analysis')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: LONG_TEXT });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/10,000/);
  });
});

describe('POST /api/ai/job-match', () => {
  test('returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/ai/job-match')
      .send({ resumeText: 'resume', jobDescription: 'job' });
    expect(res.status).toBe(401);
  });

  test('returns 400 on empty resumeText', async () => {
    const res = await request(app)
      .post('/api/ai/job-match')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: '', jobDescription: 'job description' });
    expect(res.status).toBe(400);
  });

  test('returns 400 on empty jobDescription', async () => {
    const res = await request(app)
      .post('/api/ai/job-match')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: 'resume text', jobDescription: '' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when resumeText exceeds 10,000 chars', async () => {
    const res = await request(app)
      .post('/api/ai/job-match')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: LONG_TEXT, jobDescription: 'job description' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when jobDescription exceeds 10,000 chars', async () => {
    const res = await request(app)
      .post('/api/ai/job-match')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: 'resume text', jobDescription: LONG_TEXT });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/ai/job-summary', () => {
  test('returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/ai/job-summary')
      .send({ jobDescription: 'some job' });
    expect(res.status).toBe(401);
  });

  test('returns 400 on empty jobDescription', async () => {
    const res = await request(app)
      .post('/api/ai/job-summary')
      .set('Authorization', `Bearer ${token}`)
      .send({ jobDescription: '' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test('returns 400 on whitespace-only jobDescription', async () => {
    const res = await request(app)
      .post('/api/ai/job-summary')
      .set('Authorization', `Bearer ${token}`)
      .send({ jobDescription: '   ' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when jobDescription exceeds 10,000 chars', async () => {
    const res = await request(app)
      .post('/api/ai/job-summary')
      .set('Authorization', `Bearer ${token}`)
      .send({ jobDescription: LONG_TEXT });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/10,000/);
  });
});
