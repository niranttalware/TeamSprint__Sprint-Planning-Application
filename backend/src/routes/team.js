const express = require('express');
const User = require('../models/user');
const Sprint = require('../models/sprint');
const Task = require('../models/task');
const check = require('../lib/validate');
const { LEAD_ROLES, isAdmin, readLead } = require('../lib/access');
const { HttpError, route } = require('../lib/http');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

/** The admin reaches everyone; a manager reaches themselves and their own developers. */
const reachable = (user) => (isAdmin(user) ? {} : { $or: [{ _id: user._id }, { manager: user._id }] });

const findUser = async (req) => {
  const user = await User.findOne({ _id: check.id(req.params.id, 'Person not found'), ...reachable(req.user) });
  if (!user) throw new HttpError(404, 'Person not found');
  return user;
};

const countOpenTasks = (userId) => Task.countDocuments({ assignee: userId, status: { $ne: 'Done' } });

router.get('/', route(async (req, res) => {
  const [users, open] = await Promise.all([
    User.find(reachable(req.user)).sort({ active: -1, name: 1 }).populate('manager'),
    Task.aggregate([
      { $match: { status: { $ne: 'Done' } } },
      { $group: { _id: '$assignee', count: { $sum: 1 } } },
    ]),
  ]);
  const openTasks = new Map(open.map((row) => [String(row._id), row.count]));
  res.json(users.map((user) => ({
    ...user.toView(),
    manager: user.manager && { id: user.manager.id, name: user.manager.name },
    openTasks: openTasks.get(user.id) || 0,
  })));
}));

router.post('/', route(async (req, res) => {
  const role = check.oneOf(req.body, 'role', 'Role', ['manager', 'developer']);
  if (role === 'manager' && !isAdmin(req.user)) throw new HttpError(403, 'Only the admin can add managers');
  const values = {
    email: check.email(req.body),
    name: check.text(req.body, 'name', 'Name', { max: 80 }),
    role,
    manager: role === 'developer' ? (await readLead(req))._id : null,
    passwordHash: await User.hashPassword(check.password(req.body, 'password', 'Temporary password')),
    mustChangePassword: true,
  };
  try {
    res.status(201).json((await User.create(values)).toView());
  } catch (err) {
    if (err.code === 11000) check.fail('email', 'This email already has an account');
    throw err;
  }
}));

router.patch('/:id', route(async (req, res) => {
  const user = await findUser(req);
  if (req.body?.name !== undefined) user.name = check.text(req.body, 'name', 'Name', { max: 80 });
  if (req.body?.active !== undefined) {
    if (typeof req.body.active !== 'boolean') check.fail('active', 'Active must be true or false');
    if (user.id === req.user.id && !req.body.active) throw new HttpError(400, 'You cannot switch off your own account');
    if (user.active && !req.body.active) user.tokenVersion += 1;
    user.active = req.body.active;
  }
  await user.save();
  res.json(user.toView());
}));

router.post('/:id/reset-password', route(async (req, res) => {
  const user = await findUser(req);
  if (user.id === req.user.id) throw new HttpError(400, 'Use "Change password" for your own account');
  user.passwordHash = await User.hashPassword(check.password(req.body, 'password', 'Temporary password'));
  user.mustChangePassword = true;
  user.tokenVersion += 1;
  await user.save();
  res.json(user.toView());
}));

// Moves one developer. Their open tasks belong to the old team's sprints, so those must be settled first.
router.post('/:id/move', requireAdmin, route(async (req, res) => {
  const user = await findUser(req);
  if (user.role !== 'developer') throw new HttpError(400, 'Only developers can move to another manager');
  if (!req.body?.managerId) check.fail('managerId', 'Choose a manager');
  const lead = await readLead(req);
  const open = await countOpenTasks(user._id);
  if (open && !lead._id.equals(user.manager)) {
    check.fail('managerId', `${user.name} has ${open} open ${open === 1 ? 'task' : 'tasks'}. Finish or reassign ${open === 1 ? 'it' : 'them'} first.`);
  }
  user.manager = lead._id;
  await user.save();
  res.json(user.toView());
}));

// Moves a whole team, sprints included, for example when a manager leaves.
router.post('/:id/hand-over', requireAdmin, route(async (req, res) => {
  const from = await findUser(req);
  if (!LEAD_ROLES.includes(from.role)) throw new HttpError(400, 'Only a manager has a team to hand over');
  if (!req.body?.managerId) check.fail('managerId', 'Choose a manager');
  const to = await readLead(req);
  if (to.id === from.id) check.fail('managerId', 'Choose a different manager');
  const sprints = await Sprint.updateMany({ manager: from._id }, { manager: to._id });
  const developers = await User.updateMany({ manager: from._id }, { manager: to._id });
  res.json({ sprints: sprints.modifiedCount, developers: developers.modifiedCount });
}));

module.exports = router;
