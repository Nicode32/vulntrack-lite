const { describe, it, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { Finding } = require('../src/models/Finding');

// Run with: npm test  (uses Node's built-in test runner, no extra tools needed)
// These tests run against a throwaway MongoDB that lives in memory,
// so they never touch the real Atlas database.
let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterEach(async () => {
  await Finding.deleteMany({}); // every test starts with an empty collection
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const valid = {
  title: 'SQL injection in login form',
  severity: 'High',
  affectedAsset: 'auth-service',
  description: 'Login form does not check input',
};

describe('GET /api/health', () => {
  it('says the server is alive', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });
});

describe('POST /api/findings', () => {
  it('creates a finding, defaults status to Open, and saves it in the database', async () => {
    const res = await request(app).post('/api/findings').send(valid);

    assert.equal(res.status, 201);
    for (const [key, value] of Object.entries(valid)) assert.equal(res.body[key], value);
    assert.equal(res.body.status, 'Open');
    assert.ok(res.body._id);
    assert.ok(res.body.createdAt);

    const inDb = await Finding.findById(res.body._id);
    assert.equal(inDb.title, valid.title);
  });

  it('trims spaces from text fields', async () => {
    const res = await request(app).post('/api/findings')
      .send({ ...valid, title: '   XSS in search   ', affectedAsset: '  web  ' });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, 'XSS in search');
    assert.equal(res.body.affectedAsset, 'web');
  });

  it('rejects missing required fields with a list of errors', async () => {
    const res = await request(app).post('/api/findings').send({ title: '', severity: 'Huge' });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Validation failed');
    const fields = res.body.errors.map((e) => e.field);
    assert.deepEqual([...new Set(fields)].sort(), ['affectedAsset', 'severity', 'title']);
    assert.equal(await Finding.countDocuments(), 0);
  });

  it('rejects a title longer than 120 characters', async () => {
    const res = await request(app).post('/api/findings').send({ ...valid, title: 'a'.repeat(121) });
    assert.equal(res.status, 400);
    assert.equal(res.body.errors[0].field, 'title');
  });

  it('ignores fields the client is not allowed to set', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const res = await request(app).post('/api/findings')
      .send({ ...valid, _id: fakeId, createdAt: '2000-01-01', isAdmin: true });

    assert.equal(res.status, 201);
    assert.notEqual(res.body._id, fakeId);
    assert.ok(!res.body.createdAt.includes('2000'));
    assert.equal(res.body.isAdmin, undefined);
  });

  it('returns 400 for a body that is not valid JSON', async () => {
    const res = await request(app).post('/api/findings')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken');
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Request body is not valid JSON');
  });

  it('returns 413 when the request body is too large', async () => {
    const res = await request(app).post('/api/findings')
      .set('Content-Type', 'application/json')
      .send({ description: 'x'.repeat(200_000) });
    assert.equal(res.status, 413);
  });
});

describe('GET /api/findings', () => {
  beforeEach(async () => {
    // create one at a time so createdAt order is predictable
    await Finding.create({ title: 'Old XSS', severity: 'Low', affectedAsset: 'blog', status: 'Fixed' });
    await Finding.create({ title: 'Open S3 bucket', severity: 'Critical', affectedAsset: 'storage' });
    await Finding.create({ title: 'Weak TLS', severity: 'High', affectedAsset: 'Login-Gateway' });
  });

  it('lists all findings, newest first', async () => {
    const res = await request(app).get('/api/findings');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map((f) => f.title), ['Weak TLS', 'Open S3 bucket', 'Old XSS']);
  });

  it('filters by severity and status', async () => {
    const bySeverity = await request(app).get('/api/findings?severity=Critical');
    assert.deepEqual(bySeverity.body.map((f) => f.title), ['Open S3 bucket']);

    const byStatus = await request(app).get('/api/findings?status=Fixed');
    assert.deepEqual(byStatus.body.map((f) => f.title), ['Old XSS']);
  });

  it('searches title and asset, ignoring upper/lower case', async () => {
    const byTitle = await request(app).get('/api/findings?search=s3');
    assert.deepEqual(byTitle.body.map((f) => f.title), ['Open S3 bucket']);

    const byAsset = await request(app).get('/api/findings?search=login');
    assert.deepEqual(byAsset.body.map((f) => f.title), ['Weak TLS']);
  });

  it('treats regex symbols in a search as plain text instead of crashing', async () => {
    const res = await request(app).get('/api/findings?search=' + encodeURIComponent('a(b.*'));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
  });

  it('rejects an unknown filter value', async () => {
    const res = await request(app).get('/api/findings?severity=Huge');
    assert.equal(res.status, 400);
    assert.equal(res.body.errors[0].field, 'severity');
  });
});

describe('GET /api/findings/summary', () => {
  it('counts open and fixed findings, and open ones by severity', async () => {
    await Finding.create([
      { title: 'a', severity: 'High', affectedAsset: 'x' },
      { title: 'b', severity: 'High', affectedAsset: 'x' },
      { title: 'c', severity: 'Critical', affectedAsset: 'x' },
      { title: 'd', severity: 'Low', affectedAsset: 'x', status: 'Fixed' },
    ]);

    const res = await request(app).get('/api/findings/summary');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      total: 4,
      open: 3,
      fixed: 1,
      openBySeverity: { Low: 0, Medium: 0, High: 2, Critical: 1 },
    });
  });

  it('returns zeros when there are no findings', async () => {
    const res = await request(app).get('/api/findings/summary');
    assert.equal(res.body.total, 0);
    assert.deepEqual(res.body.openBySeverity, { Low: 0, Medium: 0, High: 0, Critical: 0 });
  });
});

describe('GET / PUT / DELETE /api/findings/:id', () => {
  let id;
  beforeEach(async () => {
    id = (await Finding.create(valid))._id.toString();
  });

  it('gets one finding by id', async () => {
    const res = await request(app).get(`/api/findings/${id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.title, valid.title);
  });

  it('returns 404 for an id that does not exist', async () => {
    const missing = new mongoose.Types.ObjectId().toString();
    for (const method of ['get', 'put', 'delete']) {
      const res = await request(app)[method](`/api/findings/${missing}`).send({ status: 'Fixed' });
      assert.equal(res.status, 404);
    }
  });

  it('returns 400 for a badly formed id', async () => {
    const res = await request(app).get('/api/findings/not-an-id');
    assert.equal(res.status, 400);
    assert.equal(res.body.errors[0].message, 'Invalid finding id');
  });

  it('updates only the fields that were sent', async () => {
    const res = await request(app).put(`/api/findings/${id}`).send({ status: 'Fixed' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'Fixed');
    assert.equal(res.body.title, valid.title); // unchanged

    const inDb = await Finding.findById(id);
    assert.equal(inDb.status, 'Fixed');
  });

  it('rejects an invalid update and leaves the finding unchanged', async () => {
    const res = await request(app).put(`/api/findings/${id}`).send({ title: '   ', status: 'Gone' });
    assert.equal(res.status, 400);

    const inDb = await Finding.findById(id);
    assert.equal(inDb.title, valid.title);
    assert.equal(inDb.status, 'Open');
  });

  it('rejects a description longer than 2000 characters and leaves the finding unchanged', async () => {
    const res = await request(app).put(`/api/findings/${id}`).send({ description: 'a'.repeat(2001) });
    assert.equal(res.status, 400);

    const inDb = await Finding.findById(id);
    assert.equal(inDb.description, valid.description);
  });

  it('deletes a finding', async () => {
    const res = await request(app).delete(`/api/findings/${id}`);
    assert.equal(res.status, 200);
    assert.equal(await Finding.findById(id), null);
  });
});

describe('unknown routes', () => {
  it('returns a JSON 404', async () => {
    const res = await request(app).get('/api/banana');
    assert.equal(res.status, 404);
    assert.equal(res.body.message, 'Route not found: GET /api/banana');
  });
});
