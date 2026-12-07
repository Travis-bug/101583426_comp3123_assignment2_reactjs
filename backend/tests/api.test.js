process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-automated-suite';
process.env.AUTH_RATE_LIMIT_MAX = '25';
process.env.AUTH_RATE_LIMIT_WINDOW_MS = '60000';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../app');
const User = require('../models/User');
const Employee = require('../models/Employee');
const { UPLOADS_DIR } = require('../utils/fileHelper');

// In-memory store backing Mongoose model methods for fast, isolated HTTP tests.
const userStore = [];
const employeeStore = [];

function makeUserDoc(raw) {
  const doc = new User(raw);
  doc.isNew = false;
  doc.toJSON = function toJSON() {
    return {
      _id: this._id.toString(),
      username: this.username,
      email: this.email,
      created_at: this.created_at,
      updated_at: this.updated_at,
    };
  };
  return doc;
}

function makeEmployeeDoc(raw) {
  const doc = new Employee(raw);
  doc.isNew = false;
  doc.save = async function save() {
    const idx = employeeStore.findIndex((item) => item._id.toString() === this._id.toString());
    this.updated_at = new Date();
    const plain = {
      _id: this._id,
      first_name: this.first_name,
      last_name: this.last_name,
      email: this.email,
      position: this.position,
      salary: this.salary,
      date_of_joining: this.date_of_joining,
      department: this.department,
      profile_picture: this.profile_picture,
      user: this.user,
      created_at: this.created_at || new Date(),
      updated_at: this.updated_at,
    };
    if (idx >= 0) {
      employeeStore[idx] = plain;
    } else {
      employeeStore.push(plain);
    }
    return makeEmployeeDoc(plain);
  };
  doc.deleteOne = async function deleteOne() {
    const idx = employeeStore.findIndex((item) => item._id.toString() === this._id.toString());
    if (idx >= 0) {
      employeeStore.splice(idx, 1);
    }
    return { deletedCount: 1 };
  };
  doc.toJSON = function toJSON() {
    return {
      _id: this._id.toString(),
      first_name: this.first_name,
      last_name: this.last_name,
      email: this.email,
      position: this.position,
      salary: this.salary,
      date_of_joining: this.date_of_joining,
      department: this.department,
      profile_picture: this.profile_picture,
      user: this.user.toString(),
      created_at: this.created_at,
      updated_at: this.updated_at,
    };
  };
  return doc;
}

function matchesRegexFilter(value, matcher) {
  if (matcher && typeof matcher === 'object' && matcher.$regex !== undefined) {
    const re = new RegExp(matcher.$regex, matcher.$options || '');
    return re.test(String(value || ''));
  }
  return value === matcher;
}

function matchesEmployeeFilter(item, filter) {
  if (filter.user && item.user.toString() !== filter.user.toString()) {
    return false;
  }
  if (filter.department && !matchesRegexFilter(item.department, filter.department)) {
    return false;
  }
  if (filter.position && !matchesRegexFilter(item.position, filter.position)) {
    return false;
  }
  if (filter.$or) {
    const anyMatch = filter.$or.some((clause) => {
      const [key, matcher] = Object.entries(clause)[0];
      return matchesRegexFilter(item[key], matcher);
    });
    if (!anyMatch) return false;
  }
  return true;
}

// Wire Mongoose model static methods to the in-memory store.
User.findOne = function findOne(query) {
  const match = userStore.find((u) => {
    if (query.$or) {
      return query.$or.some((cond) =>
        Object.entries(cond).every(([k, v]) => u[k] === v)
      );
    }
    return Object.entries(query).every(([k, v]) => u[k] === v);
  });
  const result = match ? makeUserDoc(match) : null;
  return {
    select: async () => result,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
};

User.findById = function findById(id) {
  const match = userStore.find((u) => u._id.toString() === String(id));
  const result = match ? makeUserDoc(match) : null;
  return {
    select: async () => result,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
};

User.create = async function create(data) {
  const doc = new User(data);
  await doc.validate();
  await new Promise((resolve, reject) => {
    // Run the pre-save bcrypt hashing hook
    User.schema.s.hooks.execPre('save', doc, [], (err) => (err ? reject(err) : resolve()));
  });
  const now = new Date();
  const stored = {
    _id: doc._id,
    username: doc.username,
    email: doc.email,
    password: doc.password,
    created_at: now,
    updated_at: now,
  };
  userStore.push(stored);
  return makeUserDoc(stored);
};

Employee.find = function find(filter = {}) {
  const results = employeeStore
    .filter((item) => matchesEmployeeFilter(item, filter))
    .map(makeEmployeeDoc);
  return {
    sort: async () => [...results].reverse(),
    then: (resolve, reject) => Promise.resolve(results).then(resolve, reject),
  };
};

Employee.findById = async function findById(id) {
  const match = employeeStore.find((e) => e._id.toString() === String(id));
  return match ? makeEmployeeDoc(match) : null;
};

Employee.create = async function create(data) {
  const dup = employeeStore.find(
    (e) => e.user.toString() === data.user.toString() && e.email === data.email.toLowerCase().trim()
  );
  if (dup) {
    const err = new Error('Duplicate key');
    err.code = 11000;
    err.keyPattern = { user: 1, email: 1 };
    throw err;
  }
  const doc = new Employee(data);
  await doc.validate();
  const now = new Date();
  const stored = {
    _id: doc._id,
    first_name: doc.first_name,
    last_name: doc.last_name,
    email: doc.email,
    position: doc.position,
    salary: doc.salary,
    date_of_joining: doc.date_of_joining,
    department: doc.department,
    profile_picture: doc.profile_picture,
    user: doc.user,
    created_at: now,
    updated_at: now,
  };
  employeeStore.push(stored);
  return makeEmployeeDoc(stored);
};

function clearUploadedTestFiles() {
  if (!fs.existsSync(UPLOADS_DIR)) return;
  for (const file of fs.readdirSync(UPLOADS_DIR)) {
    if (file !== '.gitkeep') {
      fs.unlinkSync(path.join(UPLOADS_DIR, file));
    }
  }
}

describe('COMP 3123 Assignment 1 & 2 Backend API', () => {
  beforeEach(() => {
    userStore.length = 0;
    employeeStore.length = 0;
    clearUploadedTestFiles();
  });

  it('exposes security headers via Helmet and returns health status', async () => {
    const res = await request(app).get('/health');
    // In unit tests without live MongoDB connection, readyState is 0 -> 503 degraded
    assert.ok([200, 503].includes(res.status));
    assert.equal(res.headers['cross-origin-resource-policy'], 'cross-origin');
    assert.ok(res.headers['x-content-type-options']);
    assert.ok(res.body.timestamp);
    assert.ok(res.body.database);
  });

  it('registers users with hashed passwords, prevents duplicates (409), and logs in via username or email', async () => {
    const signupRes = await request(app)
      .post('/api/v1/user/signup')
      .send({
        username: 'alice_dev',
        email: 'alice@example.com',
        password: 'Password123',
      });

    assert.equal(signupRes.status, 201);
    assert.equal(signupRes.body.user.username, 'alice_dev');
    assert.equal(signupRes.body.user.password, undefined);
    assert.notEqual(userStore[0].password, 'Password123');

    const dupRes = await request(app)
      .post('/api/v1/user/signup')
      .send({
        username: 'alice_dev',
        email: 'alice2@example.com',
        password: 'Password123',
      });
    assert.equal(dupRes.status, 409);

    const loginEmail = await request(app)
      .post('/api/v1/user/login')
      .send({ email: 'alice@example.com', password: 'Password123' });
    assert.equal(loginEmail.status, 200);
    assert.ok(loginEmail.body.token);

    const loginUsername = await request(app)
      .post('/api/v1/user/login')
      .send({ username: 'alice_dev', password: 'Password123' });
    assert.equal(loginUsername.status, 200);
    assert.ok(loginUsername.body.token);

    const badLogin = await request(app)
      .post('/api/v1/user/login')
      .send({ email: 'alice@example.com', password: 'WrongPassword1' });
    assert.equal(badLogin.status, 401);
  });

  it('enforces strict per-user ownership across CRUD and search, returning 403 for cross-user access', async () => {
    await request(app).post('/api/v1/user/signup').send({
      username: 'user_a',
      email: 'a@example.com',
      password: 'Password123',
    });
    await request(app).post('/api/v1/user/signup').send({
      username: 'user_b',
      email: 'b@example.com',
      password: 'Password123',
    });

    const loginA = await request(app).post('/api/v1/user/login').send({
      email: 'a@example.com',
      password: 'Password123',
    });
    const loginB = await request(app).post('/api/v1/user/login').send({
      email: 'b@example.com',
      password: 'Password123',
    });
    assert.equal(loginA.status, 200);
    assert.equal(loginB.status, 200);
    const tokenA = loginA.body.token;
    const tokenB = loginB.body.token;

    // Unauthenticated access must fail with 401
    const unauth = await request(app).get('/api/v1/emp/employees');
    assert.equal(unauth.status, 401);

    // User A creates an employee (supplying a spoofed user ID must be ignored)
    const createA = await request(app)
      .post('/api/v1/emp/employees')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        first_name: 'Jane',
        last_name: 'Doe',
        email: 'jane@corp.com',
        position: 'Backend Engineer',
        salary: 95000,
        date_of_joining: '2025-02-15',
        department: 'Engineering',
        user: new mongoose.Types.ObjectId().toString(),
      });

    assert.equal(createA.status, 201);
    const empAId = createA.body.employee._id;
    assert.equal(createA.body.employee.user, userStore[0]._id.toString());

    // User B creates an employee
    const createB = await request(app)
      .post('/api/v1/emp/employees')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        first_name: 'Bob',
        last_name: 'Smith',
        email: 'bob@corp.com',
        position: 'Product Designer',
        salary: 88000,
        date_of_joining: '2025-03-01',
        department: 'Design',
      });
    assert.equal(createB.status, 201);
    const empBId = createB.body.employee._id;

    // User A list & search only return User A's employees
    const listA = await request(app)
      .get('/api/v1/emp/employees')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(listA.status, 200);
    assert.equal(listA.body.length, 1);
    assert.equal(listA.body[0]._id, empAId);

    const searchA = await request(app)
      .get('/api/v1/emp/employees/search?q=Bob')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(searchA.status, 200);
    assert.equal(searchA.body.length, 0);

    const searchMatchA = await request(app)
      .get('/api/v1/emp/employees/search?department=Eng')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(searchMatchA.status, 200);
    assert.equal(searchMatchA.body.length, 1);

    // User A cannot GET, PUT, or DELETE User B's employee -> 403 Forbidden
    const crossGet = await request(app)
      .get(`/api/v1/emp/employees/${empBId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(crossGet.status, 403);

    const crossPut = await request(app)
      .put(`/api/v1/emp/employees/${empBId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ salary: 120000 });
    assert.equal(crossPut.status, 403);

    const crossDelete = await request(app)
      .delete(`/api/v1/emp/employees?eid=${empBId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(crossDelete.status, 403);

    // Invalid ObjectId -> 400; missing employee -> 404
    const badId = await request(app)
      .get('/api/v1/emp/employees/not-an-object-id')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(badId.status, 400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFound = await request(app)
      .get(`/api/v1/emp/employees/${missingId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(notFound.status, 404);

    // User A updates and deletes their own employee
    const updateA = await request(app)
      .put(`/api/v1/emp/employees/${empAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ salary: 105000 });
    assert.equal(updateA.status, 200);
    assert.equal(updateA.body.employee.salary, 105000);

    const deleteA = await request(app)
      .delete(`/api/v1/emp/employees?eid=${empAId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(deleteA.status, 204);
  });

  it('handles multipart profile picture uploads, rejects bad file types, and cleans up files on delete', async () => {
    await request(app).post('/api/v1/user/signup').send({
      username: 'uploader',
      email: 'upload@example.com',
      password: 'Password123',
    });
    const login = await request(app).post('/api/v1/user/login').send({
      email: 'upload@example.com',
      password: 'Password123',
    });
    assert.equal(login.status, 200);
    const token = login.body.token;

    // 1x1 valid PNG buffer
    const tinyPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );

    const badUpload = await request(app)
      .post('/api/v1/emp/employees')
      .set('Authorization', `Bearer ${token}`)
      .field('first_name', 'Bad')
      .field('last_name', 'File')
      .field('email', 'badfile@corp.com')
      .field('position', 'QA')
      .field('salary', '70000')
      .field('date_of_joining', '2025-01-10')
      .field('department', 'QA')
      .attach('profile_picture', Buffer.from('not-an-image'), {
        filename: 'script.txt',
        contentType: 'text/plain',
      });
    assert.equal(badUpload.status, 400);

    const goodUpload = await request(app)
      .post('/api/v1/emp/employees')
      .set('Authorization', `Bearer ${token}`)
      .field('first_name', 'Clara')
      .field('last_name', 'Oswald')
      .field('email', 'clara@corp.com')
      .field('position', 'Staff Engineer')
      .field('salary', '135000')
      .field('date_of_joining', '2025-01-10')
      .field('department', 'Engineering')
      .attach('profile_picture', tinyPng, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });

    assert.equal(goodUpload.status, 201);
    const picPath = goodUpload.body.employee.profile_picture;
    assert.match(picPath, /^\/uploads\/emp-.*\.png$/);

    const diskPath = path.join(UPLOADS_DIR, path.basename(picPath));
    assert.equal(fs.existsSync(diskPath), true);

    const delRes = await request(app)
      .delete(`/api/v1/emp/employees?eid=${goodUpload.body.employee._id}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delRes.status, 204);
    assert.equal(fs.existsSync(diskPath), false);
  });

  it('enforces rate limiting (429 Too Many Requests) on auth endpoints', async () => {
    // Hit login until AUTH_RATE_LIMIT_MAX (25) is exceeded
    let lastStatus = 0;
    let lastBody = null;
    for (let i = 0; i < 26; i += 1) {
      const res = await request(app)
        .post('/api/v1/user/login')
        .send({ email: 'missing@example.com', password: 'Password123' });
      lastStatus = res.status;
      lastBody = res.body;
    }

    assert.equal(lastStatus, 429);
    assert.equal(lastBody.status, 'error');
    assert.ok(lastBody.retryAfter > 0);
  });
});
