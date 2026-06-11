const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../testApp');

let mongoServer;
let tokenA, tokenB, userAId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
  // Create two users
  const resA = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'a@test.com', password: 'pass123' });
  tokenA = resA.body.token;
  userAId = resA.body.user.id;

  const resB = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'b@test.com', password: 'pass123' });
  tokenB = resB.body.token;
});

const makeJob = (token, overrides = {}) =>
  request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${token}`)
    .send({ company: 'Acme', role: 'Engineer', ...overrides });

describe('GET /api/jobs', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.status).toBe(401);
  });

  test('returns only jobs belonging to the authenticated user', async () => {
    await makeJob(tokenA, { company: 'AcmeA' });
    await makeJob(tokenB, { company: 'AcmeB' });
    const res = await request(app)
      .get('/api/jobs')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].company).toBe('AcmeA');
  });
});

describe('POST /api/jobs', () => {
  test('creates job and returns 201', async () => {
    const res = await makeJob(tokenA);
    expect(res.status).toBe(201);
    expect(res.body.company).toBe('Acme');
    expect(res.body.status).toBe('Applied');
  });

  test('returns 400 when company is missing', async () => {
    const res = await makeJob(tokenA, { company: '' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when role is missing', async () => {
    const res = await makeJob(tokenA, { role: '' });
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/jobs/:id', () => {
  test('updates job for owner', async () => {
    const job = (await makeJob(tokenA)).body;
    const res = await request(app)
      .put(`/api/jobs/${job._id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ company: 'Updated', role: 'Dev', status: 'Interview' });
    expect(res.status).toBe(200);
    expect(res.body.company).toBe('Updated');
    expect(res.body.status).toBe('Interview');
  });

  test('returns 403 when non-owner tries to update', async () => {
    const job = (await makeJob(tokenA)).body;
    const res = await request(app)
      .put(`/api/jobs/${job._id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ company: 'Hacked', role: 'Hacker' });
    expect(res.status).toBe(403);
  });

  test('returns 404 for invalid job ID', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/api/jobs/${fakeId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ company: 'X', role: 'Y' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/jobs/:id', () => {
  test('deletes job for owner', async () => {
    const job = (await makeJob(tokenA)).body;
    const res = await request(app)
      .delete(`/api/jobs/${job._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
  });

  test('returns 403 when non-owner tries to delete', async () => {
    const job = (await makeJob(tokenA)).body;
    const res = await request(app)
      .delete(`/api/jobs/${job._id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  test('returns 404 for invalid job ID', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/api/jobs/${fakeId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });
});
