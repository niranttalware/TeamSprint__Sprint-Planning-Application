const round = (n) => Math.round(n * 100) / 100;

/**
 * Totals for a list of tasks. Planned and actual hours count finished tasks only:
 * including open tasks would make every running sprint look faster than planned.
 */
function summarise(tasks) {
  const count = (test) => tasks.filter(test).length;
  const timing = (state) => count((task) => task.timing().state === state);
  const done = tasks.filter((task) => task.status === 'Done');
  const open = tasks.filter((task) => task.status !== 'Done');
  const plannedHours = round(done.reduce((sum, task) => sum + task.plannedHours, 0));
  const actualHours = round(done.reduce((sum, task) => sum + (task.actualHours || 0), 0));
  return {
    total: tasks.length,
    todo: count((task) => task.status === 'To Do'),
    inProgress: count((task) => task.status === 'In Progress'),
    done: done.length,
    onTime: timing('on-time'),
    late: timing('late'),
    overdue: timing('overdue'),
    plannedHours,
    actualHours,
    differencePercent: plannedHours ? Math.round(((actualHours - plannedHours) / plannedHours) * 100) : null,
    openPlannedHours: round(open.reduce((sum, task) => sum + task.plannedHours, 0)),
  };
}

function groupBy(tasks, key) {
  const groups = new Map();
  for (const task of tasks) {
    const item = task[key];
    if (!groups.has(item.id)) groups.set(item.id, { item, tasks: [] });
    groups.get(item.id).tasks.push(task);
  }
  return [...groups.values()];
}

module.exports = { summarise, groupBy };
