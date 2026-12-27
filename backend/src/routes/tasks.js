const express = require('express');
const Sprint = require('../models/sprint');
const Task = require('../models/task');
const User = require('../models/user');
const check = require('../lib/validate');
const { isAdmin, ownTeam } = require('../lib/access');
const { HttpError, route } = require('../lib/http');
const { plannedEndDate, today } = require('../lib/dates');
const { requireManager } = require('../middleware/auth');

const router = express.Router();
const RELATED = ['sprint', 'assignee'];

/** Developers reach their own tasks and managers their team's; any other looks like it does not exist. */
async function findTask(req) {
  const filter = { _id: check.id(req.params.id, 'Task not found') };
  if (req.user.role === 'developer') filter.assignee = req.user._id;
  const task = await Task.findOne(filter).populate(RELATED);
  const otherTeam = task && req.user.role === 'manager' && !task.sprint.manager.equals(req.user._id);
  if (!task || otherTeam) throw new HttpError(404, 'Task not found');
  return task;
}

async function readPlan(body, sprint, currentAssigneeId) {
  const assigneeId = check.id(body?.assigneeId, 'Choose a developer', 'assigneeId');
  const assignee = await User.findById(assigneeId);
  if (!assignee || assignee.role !== 'developer') check.fail('assigneeId', 'Choose a developer');
  if (!sprint.manager.equals(assignee.manager) && assignee.id !== currentAssigneeId) {
    check.fail('assigneeId', `${assignee.name} is not in this sprint's team`);
  }
  if (!assignee.active && assignee.id !== currentAssigneeId) {
    check.fail('assigneeId', `${assignee.name}'s account is switched off`);
  }
  const startDate = check.date(body, 'startDate', 'Start date');
  if (startDate < sprint.startDate || startDate > sprint.endDate) {
    check.fail('startDate', 'Start date must be inside the sprint');
  }
  const plannedHours = check.hours(body, 'plannedHours', 'Planned hours');
  return {
    title: check.text(body, 'title', 'Title'),
    description: check.text(body, 'description', 'Description', { max: 2000, required: false }),
    assignee: assignee._id,
    startDate,
    plannedHours,
    plannedEndDate: plannedEndDate(startDate, plannedHours),
  };
}

function readProgress(body, task, { canSetDate }) {
  const status = check.oneOf(body, 'status', 'Status', Task.STATUSES);
  const actualHours = check.hours(body, 'actualHours', 'Actual hours', { required: false, min: 0 });
  if (status !== 'Done') return { status, actualHours, completedOn: null };

  if (!actualHours) check.fail('actualHours', 'Enter the actual hours before marking the task done');
  let completedOn = task.completedOn || today();
  if (canSetDate && body.completedOn) {
    completedOn = check.date(body, 'completedOn', 'Finish date');
    if (completedOn > today()) check.fail('completedOn', 'Finish date cannot be in the future');
  }
  return { status, actualHours, completedOn };
}

router.get('/', route(async (req, res) => {
  const filter = {};
  if (req.query.sprint) filter.sprint = check.id(req.query.sprint, 'Sprint not found');
  if (req.user.role === 'developer') filter.assignee = req.user._id;
  else if (!isAdmin(req.user)) {
    const sprints = await Sprint.distinct('_id', ownTeam(req.user));
    filter.$and = [{ sprint: { $in: sprints } }];
  }
  const tasks = await Task.find(filter).sort({ startDate: 1, taskNo: 1 }).populate(RELATED);
  res.json(tasks.map((task) => task.toView()));
}));

router.post('/', requireManager, route(async (req, res) => {
  const sprint = await Sprint.findOne({ _id: check.id(req.body?.sprintId, 'Sprint not found'), ...ownTeam(req.user) });
  if (!sprint) throw new HttpError(404, 'Sprint not found');
  const plan = await readPlan(req.body, sprint);
  // Counting on the sprint itself gives each task its own number, even for simultaneous requests.
  const { lastTaskNo } = await Sprint.findByIdAndUpdate(sprint._id, { $inc: { lastTaskNo: 1 } }, { returnDocument: 'after' });
  const task = await Task.create({ ...plan, sprint: sprint._id, taskNo: lastTaskNo });
  res.status(201).json((await task.populate(RELATED)).toView());
}));

router.put('/:id', requireManager, route(async (req, res) => {
  const task = await findTask(req);
  const plan = await readPlan(req.body, task.sprint, task.assignee.id);
  task.set({ ...plan, ...readProgress(req.body, task, { canSetDate: true }) });
  await task.save();
  res.json((await task.populate(RELATED)).toView());
}));

router.patch('/:id/progress', route(async (req, res) => {
  const task = await findTask(req);
  task.set(readProgress(req.body, task, { canSetDate: false }));
  await task.save();
  res.json(task.toView());
}));

router.delete('/:id', requireManager, route(async (req, res) => {
  await (await findTask(req)).deleteOne();
  res.status(204).end();
}));

module.exports = router;
