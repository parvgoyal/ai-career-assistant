// Feature: job-application-tracker
// Property 4: Jobs are always scoped to their owner
// Property 5: Job creation associates job with authenticated user
// Property 6: Missing required fields on job creation are rejected
// Property 7: Status defaults to "Applied" when omitted
// Property 8: Edit preserves job ownership
// Property 9: Delete then lookup returns nothing

const fc = require('fast-check');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../testApp');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

// Helper: create a user and return their token + id
const createUser = async (email, password = 'password123') => {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email, password });
  return { token: res.body.token, userId: res.body.user.id };
};

// Helper: create a job for a user
const createJob = async (token, company, role) => {
  const res = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${token}`)
    .send({ company, role });
  return res.body;
};

// ── Property 5: Job creation associates job with authenticated user ──────────
describe('Property 5: Job creation scoped to owner', () => {
  test('created job userId equals authenticated user id', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          company: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          role: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        }),
        async ({ company, role }) => {
          const { token, userId } = await createUser(`user_${Date.now()}_${Math.random()}@test.com`);
          const res = await request(app)
            .post('/api/jobs')
            .set('Authorization', `Bearer ${token}`)
            .send({ company, role });
          expect(res.status).toBe(201);
          expect(res.body.userId).toBe(userId);
        }
      ),
      { numRuns: 10 }
    );
  });
});

// ── Property 7: Status defaults to "Applied" when omitted ───────────────────
describe('Property 7: Status defaults to Applied when omitted', () => {
  test('job created without status field defaults to Applied', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          company: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          role: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        }),
        async ({ company, role }) => {
          const { token } = await createUser(`user_${Date.now()}_${Math.random()}@test.com`);
          const res = await request(app)
            .post('/api/jobs')
            .set('Authorization', `Bearer ${token}`)
            .send({ company, role });
          expect(res.status).toBe(201);
          expect(res.body.status).toBe('Applied');
        }
      ),
      { numRuns: 10 }
    );
  });
});

// ── Property 6: Missing required fields rejected ─────────────────────────────
describe('Property 6: Missing required fields on job creation are rejected', () => {
  test('omitting company returns 400', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        async (role) => {
          const { token } = await createUser(`user_${Date.now()}_${Math.random()}@test.com`);
          const res = await request(app)
            .post('/api/jobs')
            .set('Authorization', `Bearer ${token}`)
            .send({ role });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 10 }
    );
  });

  test('omitting role returns 400', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        async (company) => {
          const { token } = await createUser(`user_${Date.now()}_${Math.random()}@test.com`);
          const res = await request(app)
            .post('/api/jobs')
            .set('Authorization', `Bearer ${token}`)
            .send({ company });
          expect(res.status).toBe(400);
        }
      ),
      { numRuns: 10 }
    );
  });
});

// ── Property 8: Edit preserves job ownership ─────────────────────────────────
describe('Property 8: Edit preserves job ownership', () => {
  test('userId unchanged after update', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          company: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          role: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          newRole: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        }),
        async ({ company, role, newRole }) => {
          const { token, userId } = await createUser(`user_${Date.now()}_${Math.random()}@test.com`);
          const job = await createJob(token, company, role);
          const res = await request(app)
            .put(`/api/jobs/${job._id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({ company, role: newRole });
          expect(res.status).toBe(200);
          expect(res.body.userId).toBe(userId);
        }
      ),
      { numRuns: 10 }
    );
  });
});

// ── Property 9: Delete then lookup returns nothing ───────────────────────────
describe('Property 9: Delete then lookup returns nothing', () => {
  test('after deletion, job no longer appears in list', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          company: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          role: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        }),
        async ({ company, role }) => {
          const { token } = await createUser(`user_${Date.now()}_${Math.random()}@test.com`);
          const job = await createJob(token, company, role);
          await request(app)
            .delete(`/api/jobs/${job._id}`)
            .set('Authorization', `Bearer ${token}`);
          const listRes = await request(app)
            .get('/api/jobs')
            .set('Authorization', `Bearer ${token}`);
          const ids = listRes.body.map(j => j._id);
          expect(ids).not.toContain(job._id);
        }
      ),
      { numRuns: 10 }
    );
  });
});

// ── Property 4: Jobs scoped to owner ─────────────────────────────────────────
describe('Property 4: Jobs are always scoped to their owner', () => {
  test('user A cannot see user B jobs', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          company: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          role: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        }),
        async ({ company, role }) => {
          const rand = `${Date.now()}_${Math.random()}`;
          const userA = await createUser(`usera_${rand}@test.com`);
          const userB = await createUser(`userb_${rand}@test.com`);
          // Create job for user B
          await createJob(userB.token, company, role);
          // User A fetches their jobs
          const res = await request(app)
            .get('/api/jobs')
            .set('Authorization', `Bearer ${userA.token}`);
          expect(res.status).toBe(200);
          // None of user A's results should belong to user B
          res.body.forEach(j => {
            expect(j.userId).toBe(userA.userId);
          });
        }
      ),
      { numRuns: 10 }
    );
  });
});
