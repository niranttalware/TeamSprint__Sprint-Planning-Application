const User = require('../models/user');
const Sprint = require('../models/sprint');

/**
 * Moves data from before teams existed: the first manager becomes the admin,
 * and developers and sprints without a team join the admin's. Does nothing afterwards.
 */
async function upgradeToTeams() {
  if (await User.exists({ role: 'admin' })) return;
  const first = await User.findOne({ role: 'manager', active: true }).sort({ createdAt: 1 });
  if (!first) return;
  const noTeam = { manager: null };
  const developers = await User.updateMany({ role: 'developer', ...noTeam }, { manager: first._id });
  const sprints = await Sprint.updateMany(noTeam, { manager: first._id });
  // Last, so an interrupted upgrade simply runs again.
  await User.updateOne({ _id: first._id }, { role: 'admin' });
  console.log(`${first.name} is now the admin, with ${developers.modifiedCount} developers and ${sprints.modifiedCount} sprints`);
}

module.exports = { upgradeToTeams };
