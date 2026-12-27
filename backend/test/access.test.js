const test = require('node:test');
const assert = require('node:assert/strict');
const { startApi, createTeam, shift } = require('./helpers');

const call = startApi();
let team;

test('the first account becomes the admin and setup then closes', async () => {
  assert.equal((await call('GET', '/auth/setup')).body.needsSetup, true);
  team = await createTeam(call, ['Rahul', 'Asha']);
  assert.equal((await call('GET', '/auth/setup')).body.needsSetup, false);
  const second = await call('POST', '/auth/setup', { body: { name: 'X', email: 'x@test.com', password: 'whatever-1' } });
  assert.equal(second.status, 403);
});

test('nothing works without a valid login', async () => {
  for (const path of ['/team', '/sprints', '/tasks', '/reports/team', '/reports/me', '/auth/me']) {
    assert.equal((await call('GET', path)).status, 401, path);
    assert.equal((await call('GET', path, { token: 'made-up' })).status, 401, path);
  }
});

test('developers cannot use manager features', async () => {
  const { token, id } = team.developers.Rahul;
  const attempts = [
    ['GET', '/team'], ['POST', '/team'], ['PATCH', `/team/${id}`], ['POST', `/team/${id}/reset-password`],
    ['GET', '/sprints'], ['POST', '/sprints'], ['POST', '/tasks'], ['GET', '/reports/team'],
  ];
  for (const [method, path] of attempts) {
    const body = method === 'GET' ? undefined : { role: 'manager' };
    assert.equal((await call(method, path, { token, body })).status, 403, `${method} ${path}`);
  }
});

test('developers see and update only their own tasks', async () => {
  const { Rahul, Asha } = team.developers;
  const sprint = await call('POST', '/sprints', { token: team.manager, body: { name: 'S', startDate: shift(-3), endDate: shift(10) } });
  const task = await call('POST', '/tasks', {
    token: team.manager,
    body: { sprintId: sprint.body.id, title: 'Login page', assigneeId: Rahul.id, plannedHours: 6, startDate: shift(0) },
  });
  const path = `/tasks/${task.body.id}`;
  assert.equal((await call('GET', '/tasks', { token: Rahul.token })).body.length, 1);
  assert.equal((await call('GET', '/tasks', { token: Asha.token })).body.length, 0);
  const progress = { status: 'In Progress', actualHours: 2 };
  assert.equal((await call('PATCH', `${path}/progress`, { token: Asha.token, body: progress })).status, 404);
  assert.equal((await call('PATCH', `${path}/progress`, { token: Rahul.token, body: progress })).status, 200);
  assert.equal((await call('PUT', path, { token: Rahul.token, body: { plannedHours: 99 } })).status, 403);
  assert.equal((await call('DELETE', path, { token: Rahul.token })).status, 403);
});

test('a developer cannot change the plan or finish date through a progress update', async () => {
  const { Rahul } = team.developers;
  const [task] = (await call('GET', '/tasks', { token: Rahul.token })).body;
  const res = await call('PATCH', `/tasks/${task.id}/progress`, {
    token: Rahul.token,
    body: { status: 'Done', actualHours: 7, plannedHours: 50, completedOn: '2020-01-01', title: 'Hacked' },
  });
  assert.equal(res.body.plannedHours, 6);
  assert.equal(res.body.title, 'Login page');
  assert.equal(res.body.completedOn, shift(0));
});

test('a temporary password must be replaced before anything else', async () => {
  await call('POST', '/team', { token: team.manager, body: { name: 'New', email: 'new@test.com', role: 'developer', password: 'temporary-1' } });
  const login = await call('POST', '/auth/login', { body: { email: 'NEW@test.com ', password: 'temporary-1' } });
  assert.equal(login.body.user.mustChangePassword, true);
  const blocked = await call('GET', '/tasks', { token: login.body.token });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.code, 'PASSWORD_CHANGE_REQUIRED');
});

test('switching off an account or resetting its password ends existing logins', async () => {
  const { Asha, Rahul } = team.developers;
  await call('PATCH', `/team/${Asha.id}`, { token: team.manager, body: { active: false } });
  assert.equal((await call('GET', '/tasks', { token: Asha.token })).status, 401);
  assert.equal((await call('POST', '/auth/login', { body: { email: Asha.email, password: 'developer-pass' } })).status, 403);
  await call('POST', `/team/${Rahul.id}/reset-password`, { token: team.manager, body: { password: 'temporary-2' } });
  assert.equal((await call('GET', '/tasks', { token: Rahul.token })).status, 401);
});

test('managers cannot switch themselves off', async () => {
  const me = (await call('GET', '/auth/me', { token: team.manager })).body;
  assert.equal((await call('PATCH', `/team/${me.id}`, { token: team.manager, body: { active: false } })).status, 400);
});

test('passwords never leave the API and query objects are refused', async () => {
  const list = await call('GET', '/team', { token: team.manager });
  assert.doesNotMatch(JSON.stringify(list.body), /passwordHash|\$2[aby]\$/);
  const injected = await call('POST', '/auth/login', { body: { email: { $ne: null }, password: { $ne: null } } });
  assert.equal(injected.status, 400);
});
