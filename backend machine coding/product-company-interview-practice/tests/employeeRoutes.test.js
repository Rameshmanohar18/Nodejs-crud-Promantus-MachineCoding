import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createEmployeeRouter } from '../src/api/employeeCrud.js';

const secret = 'test-secret-for-employee-routes';
let rows;
let app;
let token;

class FakeQuery {
  constructor(items) { this.items = items; this.offset = 0; this.maximum = Infinity; }
  sort() { return this; }
  skip(value) { this.offset = value; return this; }
  limit(value) { this.maximum = value; return this; }
  then(resolve, reject) { return Promise.resolve(this.items.slice(this.offset, this.offset + this.maximum)).then(resolve, reject); }
}

const Employee = {
  async create(value) { const row = { ...value, _id: `id-${rows.length + 1}`, deletedAt: null }; rows.push(row); return row; },
  find(filter) { return new FakeQuery(rows.filter((row) => matches(row, filter))); },
  async countDocuments(filter) { return rows.filter((row) => matches(row, filter)).length; },
  async findOne(filter) { return rows.find((row) => matches(row, filter)) ?? null; },
  async findOneAndUpdate(filter, update) {
    const row = rows.find((candidate) => matches(candidate, filter));
    if (row) Object.assign(row, update.$set);
    return row ?? null;
  },
};

function matches(row, filter) {
  if (filter._id && row._id !== filter._id) return false;
  if (filter.deletedAt === null && row.deletedAt !== null) return false;
  if (filter.department && row.department !== filter.department) return false;
  if (filter.$or && !filter.$or.some((clause) => Object.keys(clause).some((key) => new RegExp(clause[key].$regex, 'i').test(row[key])))) return false;
  return true;
}

beforeEach(() => {
  rows = [];
  app = express(); app.use(express.json());
  app.use('/api/employees', createEmployeeRouter(Employee, { jwtSecret: secret }));
  app.use((error, _req, res, _next) => res.status(error.status || 500).json({ error: { message: error.message } }));
  token = jwt.sign({ sub: 'candidate-1', role: 'user' }, secret);
});

test('protected create returns 401 without a bearer token', async () => {
  const response = await request(app).post('/api/employees').send({ name: 'Alex Doe', email: 'alex@example.com', department: 'Platform' });
  assert.equal(response.status, 401);
});

test('rejects invalid employee fields', async () => {
  const response = await request(app).post('/api/employees').set('Authorization', `Bearer ${token}`).send({ name: 'A', email: 'bad', department: '' });
  assert.equal(response.status, 400);
});

test('creates a valid employee and retrieves it', async () => {
  const created = await request(app).post('/api/employees').set('Authorization', `Bearer ${token}`).send({ name: 'Alex Doe', email: 'alex@example.com', department: 'Platform' });
  assert.equal(created.status, 201);
  const fetched = await request(app).get(`/api/employees/${created.body.data._id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.data.email, 'alex@example.com');
});

test('soft-deleted employees disappear from active lists', async () => {
  const created = await request(app).post('/api/employees').set('Authorization', `Bearer ${token}`).send({ name: 'Sam Lee', email: 'sam@example.com', department: 'Data' });
  const deleted = await request(app).delete(`/api/employees/${created.body.data._id}`).set('Authorization', `Bearer ${token}`);
  assert.equal(deleted.status, 204);
  const listed = await request(app).get('/api/employees');
  assert.equal(listed.body.pagination.total, 0);
});

test('returns bounded pagination metadata', async () => {
  rows = [1, 2, 3].map((id) => ({ _id: String(id), name: `Person ${id}`, email: `p${id}@example.com`, department: 'Ops', deletedAt: null }));
  const response = await request(app).get('/api/employees?page=2&limit=2');
  assert.equal(response.body.data.length, 1);
  assert.deepEqual(response.body.pagination, { page: 2, limit: 2, total: 3, pages: 2 });
});
