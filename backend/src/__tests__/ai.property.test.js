// Feature: job-application-tracker
// Property 14: AI routes reject empty input without calling OpenAI

const fc = require('fast-check');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../testApp');

let mongoServer;
let token;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'aitest@test.com', password: 'password123' });
  token = res.body.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

const MAX = 10000;

// ── Property 14: AI routes reject empty or over-length input ─────────────────
describe('Property 14: AI routes reject empty/over-length input', () => {
  // resume-analysis: empty resumeText
  test('resume-analysis rejects empty or whitespace-only resumeText', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { maxLength: 50 }),
        async (whitespace) => {
          const res = await request(app)
            .post('/api/ai/resume-analysis')
            .set('Authorization', `Bearer ${token}`)
            .send({ resumeText: whitespace });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 20 }
    );
  });

  // resume-analysis: over-length resumeText
  test('resume-analysis rejects resumeText over 10,000 chars', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: MAX + 1, max: MAX + 500 }).map(len => 'a'.repeat(len)),
        async (longText) => {
          const res = await request(app)
            .post('/api/ai/resume-analysis')
            .set('Authorization', `Bearer ${token}`)
            .send({ resumeText: longText });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 10 }
    );
  });

  // job-match: empty fields
  test('job-match rejects when resumeText or jobDescription is empty', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          resumeText: fc.oneof(
            fc.constant(''),
            fc.stringOf(fc.constantFrom(' ', '\t'), { maxLength: 20 }),
            fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0)
          ),
          jobDescription: fc.oneof(
            fc.constant(''),
            fc.stringOf(fc.constantFrom(' ', '\t'), { maxLength: 20 }),
            fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0)
          ),
        }).filter(({ resumeText, jobDescription }) =>
          resumeText.trim().length === 0 || jobDescription.trim().length === 0
        ),
        async ({ resumeText, jobDescription }) => {
          const res = await request(app)
            .post('/api/ai/job-match')
            .set('Authorization', `Bearer ${token}`)
            .send({ resumeText, jobDescription });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 20 }
    );
  });

  // job-match: over-length fields
  test('job-match rejects when any field exceeds 10,000 chars', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: MAX + 1, max: MAX + 500 }).map(len => 'a'.repeat(len)),
        async (longText) => {
          const res = await request(app)
            .post('/api/ai/job-match')
            .set('Authorization', `Bearer ${token}`)
            .send({ resumeText: longText, jobDescription: 'valid description' });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 10 }
    );
  });

  // job-summary: empty jobDescription
  test('job-summary rejects empty or whitespace-only jobDescription', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { maxLength: 50 }),
        async (whitespace) => {
          const res = await request(app)
            .post('/api/ai/job-summary')
            .set('Authorization', `Bearer ${token}`)
            .send({ jobDescription: whitespace });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 20 }
    );
  });

  // job-summary: over-length
  test('job-summary rejects jobDescription over 10,000 chars', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: MAX + 1, max: MAX + 500 }).map(len => 'a'.repeat(len)),
        async (longText) => {
          const res = await request(app)
            .post('/api/ai/job-summary')
            .set('Authorization', `Bearer ${token}`)
            .send({ jobDescription: longText });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 10 }
    );
  });
});
