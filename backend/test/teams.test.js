const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { startApi, addPerson, createTeam, shift } = require('./helpers');

const call = startApi();
const as = (token) => (method, path, body) => call(method, path, { token, body });
let admin, maya, kiran, rahul, vikram, sprint, task;
const names = (res) => res.body.map((item) => item.name).sort();
const plan = (sprintId, assigneeId) => ({ sprintId, assigneeId, title: 'T', plannedHours: 6, startDate: shift(0) });
const dates = { startDate: shift(-3), endDate: shift(9) };

test('two teams are set up', async () => {
  const team = await createTeam(call, ['Rahul']);
  admin = as(team.admin); maya = as(team.manager); rahul = team.developers.Rahul;
  const second = await addPerson(call, team.admin, 'Kiran', 'manager');
  kiran = Object.assign(as(second.token), { id: second.id });
  vikram = await addPerson(call, second.token, 'Vikram', 'developer');
  sprint = (await maya('POST', '/sprints', { name: 'Maya sprint', ...dates })).body;
  await kiran('POST', '/sprints', { name: 'Kiran sprint', ...dates });
  task = (await maya('POST', '/tasks', plan(sprint.id, rahul.id))).body;
  assert.equal(task.assignee.name, 'Rahul');
});

test('managers see only their own team; the admin sees all', async () => {
  assert.deepEqual(names(await maya('GET', '/team')), ['Maya', 'Rahul']);
  assert.deepEqual(names(await kiran('GET', '/team')), ['Kiran', 'Vikram']);
  assert.deepEqual(names(await kiran('GET', '/sprints')), ['Kiran sprint']);
  assert.equal((await kiran('GET', '/tasks')).body.length, 0);
  assert.equal((await kiran('GET', `/tasks?sprint=${sprint.id}`)).body.length, 0);
  assert.equal((await kiran('GET', '/reports/team')).body.totals.total, 0);
  assert.equal((await kiran('GET', `/reports/team?sprint=${sprint.id}`)).body.totals.total, 0);
  assert.equal((await admin('GET', '/team')).body.length, 5);
  assert.equal((await admin('GET', '/sprints')).body.length, 2);
  assert.equal((await admin('GET', '/reports/team')).body.totals.total, 1);
  assert.equal((await admin('GET', `/reports/team?manager=${kiran.id}`)).body.totals.total, 0);
});

test('a manager cannot ask for another team\'s report', async () => {
  const mayaId = (await maya('GET', '/auth/me')).body.id;
  assert.equal((await kiran('GET', `/reports/team?manager=${mayaId}`)).body.totals.total, 0);
});

test('a manager cannot touch anything of another team', async () => {
  const own = (await kiran('GET', '/sprints')).body[0];
  const attempts = [
    ['GET', `/sprints/${sprint.id}`], ['PUT', `/sprints/${sprint.id}`, { name: 'X', ...dates }], ['DELETE', `/sprints/${sprint.id}`],
    ['POST', '/tasks', plan(sprint.id, vikram.id)], ['PUT', `/tasks/${task.id}`, plan(sprint.id, vikram.id)], ['DELETE', `/tasks/${task.id}`],
    ['PATCH', `/tasks/${task.id}/progress`, { status: 'Done', actualHours: 1 }],
    ['PATCH', `/team/${rahul.id}`, { active: false }], ['POST', `/team/${rahul.id}/reset-password`, { password: 'whatever-1' }],
  ];
  for (const [method, path, body] of attempts) assert.equal((await kiran(method, path, body)).status, 404, `${method} ${path}`);
  assert.equal((await kiran('POST', '/tasks', plan(own.id, rahul.id))).body.field, 'assigneeId');
});

test('managers cannot add managers, reach the admin or use admin actions', async () => {
  const adminId = (await admin('GET', '/auth/me')).body.id;
  const person = { name: 'X', email: 'x@test.com', password: 'temporary-1' };
  assert.equal((await maya('POST', '/team', { ...person, role: 'manager' })).status, 403);
  assert.equal((await maya('POST', '/team', { ...person, role: 'admin' })).status, 400);
  assert.equal((await admin('POST', '/team', { ...person, role: 'admin' })).status, 400);
  assert.equal((await maya('POST', `/team/${adminId}/reset-password`, { password: 'whatever-1' })).status, 404);
  assert.equal((await maya('PATCH', `/team/${kiran.id}`, { active: false })).status, 404);
  assert.equal((await maya('POST', `/team/${rahul.id}/move`, { managerId: kiran.id })).status, 403);
  assert.equal((await maya('POST', `/team/${kiran.id}/hand-over`, { managerId: kiran.id })).status, 403);
});

test('a manager\'s request to use another team is ignored', async () => {
  const made = await maya('POST', '/sprints', { name: 'Mine', ...dates, managerId: kiran.id });
  assert.equal(made.body.manager.name, 'Maya');
  await maya('DELETE', `/sprints/${made.body.id}`);
});

test('the admin moves a developer once their tasks are settled', async () => {
  const move = () => admin('POST', `/team/${rahul.id}/move`, { managerId: kiran.id });
  assert.match((await move()).body.message, /1 open task/);
  await as(rahul.token)('PATCH', `/tasks/${task.id}/progress`, { status: 'Done', actualHours: 5 });
  assert.equal((await move()).status, 200);
  assert.deepEqual(names(await kiran('GET', '/team')), ['Kiran', 'Rahul', 'Vikram']);
  assert.equal((await maya('GET', '/reports/team')).body.totals.done, 1);
});

test('handing over moves the sprints and developers', async () => {
  const mayaId = (await maya('GET', '/auth/me')).body.id;
  const res = await admin('POST', `/team/${kiran.id}/hand-over`, { managerId: mayaId });
  assert.deepEqual(res.body, { sprints: 1, developers: 2 });
  assert.equal((await kiran('GET', '/sprints')).body.length, 0);
  assert.equal((await maya('GET', '/sprints')).body.length, 2);
});

test('data from before teams existed is upgraded once', async () => {
  const { upgradeToTeams } = require('../src/lib/upgrade');
  const users = mongoose.connection.collection('users');
  const sprints = mongoose.connection.collection('sprints');
  await users.updateMany({ role: 'admin' }, { $set: { role: 'manager' } });
  await users.updateMany({}, { $unset: { manager: 1 } });
  await sprints.updateMany({}, { $unset: { manager: 1 } });
  await upgradeToTeams();
  await upgradeToTeams();
  const admins = await users.find({ role: 'admin' }).toArray();
  assert.deepEqual(admins.map((user) => user.name), ['Anita']);
  assert.equal(await users.countDocuments({ role: 'developer', manager: admins[0]._id }), 2);
  assert.equal(await sprints.countDocuments({ manager: admins[0]._id }), 2);
});
