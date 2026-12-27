const express = require('express');
const Sprint = require('../models/sprint');
const Task = require('../models/task');
const check = require('../lib/validate');
const { isAdmin, ownTeam } = require('../lib/access');
const { route } = require('../lib/http');
const { summarise, groupBy } = require('../lib/summary');
const { requireManager } = require('../middleware/auth');

const router = express.Router();

router.get('/team', requireManager, route(async (req, res) => {
  const team = ownTeam(req.user);
  if (isAdmin(req.user) && req.query.manager) team.manager = check.id(req.query.manager, 'Team not found');
  if (req.query.sprint) team._id = check.id(req.query.sprint, 'Sprint not found');
  const filter = { sprint: { $in: await Sprint.distinct('_id', team) } };
  const tasks = await Task.find(filter).populate(['sprint', 'assignee']);
  res.json({
    totals: summarise(tasks),
    developers: groupBy(tasks, 'assignee')
      .map((group) => ({ id: group.item.id, name: group.item.name, ...summarise(group.tasks) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    overdueTasks: tasks
      .filter((task) => task.timing().state === 'overdue')
      .sort((a, b) => a.plannedEndDate.localeCompare(b.plannedEndDate))
      .map((task) => task.toView()),
  });
}));

router.get('/me', route(async (req, res) => {
  const tasks = await Task.find({ assignee: req.user._id }).populate('sprint');
  res.json({
    totals: summarise(tasks),
    sprints: groupBy(tasks, 'sprint')
      .sort((a, b) => b.item.startDate.localeCompare(a.item.startDate))
      .map((group) => ({ id: group.item.id, name: group.item.name, ...summarise(group.tasks) })),
  });
}));

module.exports = router;
