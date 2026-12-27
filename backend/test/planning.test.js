const test = require('node:test');
const assert = require('node:assert/strict');
const { startApi, createTeam, shift } = require('./helpers');
const { plannedEndDate } = require('../src/lib/dates');

const call = startApi();
let manager, rahul, asha, sprint;
const as = (token) => (method, path, body) => call(method, path, { token, body });
const newTask = (values) => as(manager)('POST', '/tasks', {
  sprintId: sprint.id, title: 'Task', assigneeId: rahul.id, plannedHours: 6, startDate: shift(-20), ...values,
});

test('setup', async () => {
  const team = await createTeam(call, ['Rahul', 'Asha']);
  manager = team.manager;
  rahul = team.developers.Rahul;
  asha = team.developers.Asha;
  sprint = (await as(manager)('POST', '/sprints', { name: 'Sprint 1', startDate: shift(-20), endDate: shift(5) })).body;
  assert.equal(sprint.phase, 'active');
});

test('sprints need an end date after the start date', async () => {
  const res = await as(manager)('POST', '/sprints', { name: 'Bad', startDate: shift(3), endDate: shift(3) });
  assert.equal(res.status, 400);
  assert.equal(res.body.field, 'endDate');
});

test('tasks get their own numbers and a planned end date', async () => {
  const made = await Promise.all([newTask({ title: 'A', plannedHours: 12 }), newTask({ title: 'B' }), newTask({ title: 'C' })]);
  assert.deepEqual(made.map((res) => res.status), [201, 201, 201]);
  assert.deepEqual(made.map((res) => res.body.taskNo).sort(), [1, 2, 3]);
  assert.equal(made[0].body.plannedEndDate, plannedEndDate(shift(-20), 12));
  assert.equal(made[0].body.timing.state, 'overdue');
});

test('bad task details are refused, naming the field', async () => {
  const managerId = (await as(manager)('GET', '/auth/me')).body.id;
  const cases = [
    [{ title: ' ' }, 'title'], [{ plannedHours: 0 }, 'plannedHours'], [{ plannedHours: '6' }, 'plannedHours'],
    [{ startDate: shift(30) }, 'startDate'], [{ assigneeId: managerId }, 'assigneeId'], [{ assigneeId: 'nope' }, 'assigneeId'],
  ];
  for (const [values, field] of cases) {
    const res = await newTask(values);
    assert.equal(res.status, 400, field);
    assert.equal(res.body.field, field);
  }
});

test('finishing needs hours, and reopening clears the finish date', async () => {
  const [task] = (await as(rahul.token)('GET', '/tasks')).body;
  const progress = (body) => as(rahul.token)('PATCH', `/tasks/${task.id}/progress`, body);
  assert.equal((await progress({ status: 'Done' })).body.field, 'actualHours');
  const done = (await progress({ status: 'Done', actualHours: 15 })).body;
  assert.equal(done.timing.state, 'late');
  assert.ok(done.timing.daysLate > 0);
  const reopened = (await progress({ status: 'In Progress', actualHours: 15 })).body;
  assert.equal(reopened.completedOn, null);
});

test('reports compare hours on finished tasks only', async () => {
  const tasks = (await as(manager)('GET', `/tasks?sprint=${sprint.id}`)).body;
  const a = tasks.find((task) => task.title === 'A');
  const b = tasks.find((task) => task.title === 'B');
  const edit = (task, values) => as(manager)('PUT', `/tasks/${task.id}`, {
    title: task.title, assigneeId: task.assignee.id, plannedHours: task.plannedHours, startDate: task.startDate, ...values,
  });
  assert.equal((await edit(a, { status: 'Done', actualHours: 15, completedOn: a.plannedEndDate })).body.timing.state, 'on-time');
  assert.equal((await edit(b, { status: 'In Progress', actualHours: 40 })).status, 200);
  assert.equal((await edit(a, { status: 'Done', actualHours: 15, completedOn: shift(2) })).body.field, 'completedOn');

  const report = (await as(manager)('GET', `/reports/team?sprint=${sprint.id}`)).body;
  assert.equal(report.totals.total, 3);
  assert.equal(report.totals.done, 1);
  assert.equal(report.totals.onTime, 1);
  assert.equal(report.totals.overdue, 2);
  assert.equal(report.totals.plannedHours, 12);
  assert.equal(report.totals.actualHours, 15);
  assert.equal(report.totals.differencePercent, 25);
  assert.deepEqual(report.developers.map((d) => d.name), ['Rahul']);
  assert.equal((await as(rahul.token)('GET', '/reports/me')).body.totals.actualHours, 15);
  assert.equal((await as(asha.token)('GET', '/reports/me')).body.totals.total, 0);
});

test('sprint dates cannot leave existing tasks outside', async () => {
  const res = await as(manager)('PUT', `/sprints/${sprint.id}`, { name: 'Sprint 1', startDate: shift(-2), endDate: shift(5) });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /3 tasks start outside/);
});

test('deleting a sprint removes its tasks', async () => {
  assert.equal((await as(manager)('DELETE', `/sprints/${sprint.id}`)).status, 204);
  assert.equal((await as(manager)('GET', '/tasks')).body.length, 0);
  assert.equal((await as(rahul.token)('GET', '/tasks')).body.length, 0);
});
