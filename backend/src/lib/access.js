const User = require('../models/user');
const check = require('./validate');

// A team belongs to its lead: a manager, or the admin when they run a team themselves.
const LEAD_ROLES = ['admin', 'manager'];

const isAdmin = (user) => user.role === 'admin';

/** Limits a query on developers or sprints to the user's own team. The admin sees every team. */
const ownTeam = (user) => (isAdmin(user) ? {} : { manager: user._id });

/** Whose team something new goes to. Only the admin can choose; managers always get their own. */
async function readLead(req) {
  if (!isAdmin(req.user) || !req.body?.managerId) return req.user;
  const lead = await User.findById(check.id(req.body.managerId, 'Choose a manager', 'managerId'));
  if (!lead || !LEAD_ROLES.includes(lead.role)) check.fail('managerId', 'Choose a manager');
  if (!lead.active) check.fail('managerId', `${lead.name}'s account is switched off`);
  return lead;
}

module.exports = { LEAD_ROLES, isAdmin, ownTeam, readLead };
