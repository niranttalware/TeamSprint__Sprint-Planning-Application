const crypto = require('node:crypto');
const { after, before } = require('node:test');

/** Starts the API on a free port with its own throwaway database, removed afterwards. */
function startApi() {
  const dbName = `Team_Sprint_test_${crypto.randomBytes(4).toString('hex')}`;
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  const mongoose = require('mongoose');
  const app = require('../src/app');
  let server;

  before(async () => {
    await mongoose.connect(`mongodb://localhost:27017/${dbName}`, { serverSelectionTimeoutMS: 5000 });
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
    server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  });
  after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    server?.close();
  });

  return async function call(method, path, { token, body } = {}) {
    const res = await fetch(`http://localhost:${server.address().port}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    const data = await res.text();
    return { status: res.status, body: data ? JSON.parse(data) : null };
  };
}

/** Adds someone and takes them past the first password change. */
async function addPerson(call, token, name, role, managerId) {
  const email = `${name.toLowerCase()}@test.com`;
  const added = await call('POST', '/team', { token, body: { name, email, role, managerId, password: 'temporary-1' } });
  const login = await call('POST', '/auth/login', { body: { email, password: 'temporary-1' } });
  const changed = await call('POST', '/auth/password', {
    token: login.body.token, body: { currentPassword: 'temporary-1', newPassword: `${role}-pass` },
  });
  return { id: added.body.id, email, token: changed.body.token };
}

/** Creates the admin, one manager and that manager's developers. */
async function createTeam(call, names) {
  const setup = await call('POST', '/auth/setup', { body: { name: 'Anita', email: 'anita@test.com', password: 'admin-pass' } });
  const admin = setup.body.token;
  const manager = (await addPerson(call, admin, 'Maya', 'manager')).token;
  const developers = {};
  for (const name of names) developers[name] = await addPerson(call, manager, name, 'developer');
  return { admin, manager, developers };
}

const shift = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

module.exports = { startApi, addPerson, createTeam, shift };
