const express = require('express');
const Sprint = require('../models/sprint');
const Task = require('../models/task');
const check = require('../lib/validate');
const { ownTeam, readLead } = require('../lib/access');
const { HttpError, route } = require('../lib/http');

const router = express.Router();

/** Another team's sprint looks like it does not exist. */
const findSprint = async (req) => {
  const sprint = await Sprint.findOne({ _id: check.id(req.params.id, 'Sprint not found'), ...ownTeam(req.user) }).populate('manager');
  if (!sprint) throw new HttpError(404, 'Sprint not found');
  return sprint;
};

function readSprint(body) {
  const values = {
    name: check.text(body, 'name', 'Sprint name', { max: 80 }),
    goal: check.text(body, 'goal', 'Goal', { max: 300, required: false }),
    startDate: check.date(body, 'startDate', 'Start date'),
    endDate: check.date(body, 'endDate', 'End date'),
  };
  if (values.endDate <= values.startDate) check.fail('endDate', 'End date must be after the start date');
  if (Date.parse(values.endDate) - Date.parse(values.startDate) > 366 * 86400000) {
    check.fail('endDate', 'A sprint can be at most one year long');
  }
  return values;
}

router.get('/', route(async (req, res) => {
  const [sprints, counts] = await Promise.all([
    Sprint.find(ownTeam(req.user)).sort({ startDate: -1, _id: -1 }).populate('manager'),
    Task.aggregate([{
      $group: { _id: '$sprint', tasks: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } } },
    }]),
  ]);
  const bySprint = new Map(counts.map((row) => [String(row._id), row]));
  res.json(sprints.map((sprint) => {
    const { tasks = 0, done = 0 } = bySprint.get(sprint.id) || {};
    return { ...sprint.toView(), tasks, done };
  }));
}));

router.post('/', route(async (req, res) => {
  const values = readSprint(req.body);
  const sprint = await Sprint.create({ ...values, manager: (await readLead(req))._id });
  res.status(201).json((await sprint.populate('manager')).toView());
}));

router.get('/:id', route(async (req, res) => {
  res.json((await findSprint(req)).toView());
}));

router.put('/:id', route(async (req, res) => {
  const sprint = await findSprint(req);
  const values = readSprint(req.body);
  const outside = await Task.countDocuments({
    sprint: sprint._id,
    $or: [{ startDate: { $lt: values.startDate } }, { startDate: { $gt: values.endDate } }],
  });
  if (outside) {
    check.fail('startDate', `${outside} ${outside === 1 ? 'task starts' : 'tasks start'} outside these dates. Move ${outside === 1 ? 'it' : 'them'} first.`);
  }
  sprint.set(values);
  await sprint.save();
  res.json(sprint.toView());
}));

// The sprint's tasks go with it, so no task is left without a sprint.
router.delete('/:id', route(async (req, res) => {
  const sprint = await findSprint(req);
  await Task.deleteMany({ sprint: sprint._id });
  await sprint.deleteOne();
  res.status(204).end();
}));

module.exports = router;
