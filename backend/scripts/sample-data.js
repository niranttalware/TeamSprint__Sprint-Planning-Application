// Fills an empty database with a demo team, two finished sprints and a running one.
// It refuses to run once the app holds any data, so it can never mix with real work.
const mongoose = require('mongoose');
const config = require('../src/config');
const User = require('../src/models/user');
const Sprint = require('../src/models/sprint');
const Task = require('../src/models/task');
const { plannedEndDate, today } = require('../src/lib/dates');

const PASSWORD = 'sample-pass-1';
const PEOPLE = [
  ['Anita', 'admin'], ['Maya', 'manager'], ['Rahul', 'developer'], ['Asha', 'developer'], ['Vikram', 'developer'],
];

const shift = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
const mondayOf = (date) => shift(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
/** `days` working days after a date. */
const workingDaysAfter = (date, days) => plannedEndDate(date, (days + 1) * 6);

// Each task: title, developer, start (working days into the sprint), planned hours, status,
// actual hours, working days finished after the plan (negative means early).
const SPRINTS = [
  {
    name: 'Sprint 1: Accounts', goal: 'Customers can register and log in', weeksBack: 4,
    tasks: [
      ['Registration page', 'Rahul', 0, 12, 'Done', 15, 1],
      ['Login page', 'Rahul', 3, 12, 'Done', 14, 0],
      ['Password reset email', 'Asha', 0, 18, 'Done', 16, 0],
      ['Profile page', 'Asha', 4, 12, 'Done', 11, -1],
      ['User database', 'Vikram', 0, 24, 'Done', 33, 2],
      ['Access rules', 'Vikram', 6, 12, 'Done', 14, 1],
    ],
  },
  {
    name: 'Sprint 2: Catalogue', goal: 'Customers can find a product', weeksBack: 2,
    tasks: [
      ['Product list', 'Rahul', 0, 18, 'Done', 20, 0],
      ['Search box', 'Rahul', 4, 18, 'Done', 24, 1],
      ['Product page', 'Asha', 0, 24, 'Done', 22, 0],
      ['Image upload', 'Asha', 5, 12, 'Done', 12, 0],
      ['Filter by price', 'Vikram', 0, 18, 'Done', 22, 1],
      ['Stock count', 'Vikram', 5, 12, 'Done', 13, 0],
    ],
  },
  {
    name: 'Sprint 3: Checkout', goal: 'Customers can pay for an order', weeksBack: 0,
    tasks: [
      ['Shopping cart', 'Rahul', 0, 12, 'Done', 13, 0],
      ['Delivery address form', 'Rahul', 2, 12, 'In Progress', 9, null],
      ['Order history', 'Rahul', 6, 12, 'To Do', null, null],
      ['Payment form', 'Asha', 0, 18, 'Done', 17, 0],
      ['Discount codes', 'Asha', 4, 18, 'In Progress', 6, null],
      ['Email receipts', 'Asha', 7, 12, 'To Do', null, null],
      ['Order database', 'Vikram', 0, 12, 'Done', 17, 1],
      ['Tax calculation', 'Vikram', 2, 6, 'To Do', null, null],
      ['Refunds', 'Vikram', 6, 18, 'To Do', null, null],
    ],
  },
];

async function run() {
  await mongoose.connect(config.mongoUrl, { serverSelectionTimeoutMS: 8000 });
  const counts = await Promise.all([User, Sprint, Task].map((model) => model.countDocuments()));
  if (counts.some(Boolean)) {
    console.log('The app already has data, so nothing was added.');
    process.exitCode = 1;
    return;
  }

  const passwordHash = await User.hashPassword(PASSWORD);
  const maya = new mongoose.Types.ObjectId();
  const users = await User.create(PEOPLE.map(([name, role]) => ({
    ...(name === 'Maya' && { _id: maya }),
    name, role, email: `${name.toLowerCase()}@example.com`, passwordHash, manager: role === 'developer' ? maya : null,
  })));
  const byName = Object.fromEntries(users.map((user) => [user.name, user._id]));

  // The running sprint always has at least one full working week behind it.
  const current = mondayOf(shift(today(), -5));
  for (const { name, goal, weeksBack, tasks } of SPRINTS) {
    const startDate = shift(current, -7 * weeksBack);
    const sprint = await Sprint.create({ name, goal, manager: maya, startDate, endDate: shift(startDate, 11), lastTaskNo: tasks.length });
    await Task.create(tasks.map(([title, person, startsAfter, plannedHours, status, actualHours, daysOff], index) => {
      const start = workingDaysAfter(startDate, startsAfter);
      const plannedDays = Math.ceil(plannedHours / 6);
      return {
        taskNo: index + 1, title, sprint: sprint._id, assignee: byName[person], status, plannedHours, actualHours,
        startDate: start,
        plannedEndDate: plannedEndDate(start, plannedHours),
        completedOn: status === 'Done' ? workingDaysAfter(start, plannedDays - 1 + daysOff) : null,
      };
    }));
  }

  console.log(`Sample data added. Everyone's password is ${PASSWORD}`);
  for (const [name, role] of PEOPLE) console.log(`  ${role.padEnd(10)} ${name.toLowerCase()}@example.com`);
}

run()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
