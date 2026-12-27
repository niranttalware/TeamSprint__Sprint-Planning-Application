const mongoose = require('mongoose');
const { today, workingDaysBetween } = require('../lib/dates');

const STATUSES = ['To Do', 'In Progress', 'Done'];

const taskSchema = new mongoose.Schema({
  taskNo: { type: Number, required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  sprint: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint', required: true },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: STATUSES, default: 'To Do' },
  plannedHours: { type: Number, required: true },
  actualHours: { type: Number, default: null },
  startDate: { type: String, required: true },
  plannedEndDate: { type: String, required: true },
  completedOn: { type: String, default: null },
}, { timestamps: true });

taskSchema.index({ sprint: 1, taskNo: 1 }, { unique: true });

/** Compares dates only: a finished task is on time or late, an open one on track or overdue. */
taskSchema.methods.timing = function timing() {
  const done = this.status === 'Done';
  const measuredOn = done ? this.completedOn : today();
  if (measuredOn <= this.plannedEndDate) return { state: done ? 'on-time' : 'on-track', daysLate: 0 };
  return {
    state: done ? 'late' : 'overdue',
    daysLate: Math.max(1, workingDaysBetween(this.plannedEndDate, measuredOn)),
  };
};

/** Expects `sprint` and `assignee` to be populated. */
taskSchema.methods.toView = function toView() {
  return {
    id: this.id,
    taskNo: this.taskNo,
    title: this.title,
    description: this.description,
    status: this.status,
    plannedHours: this.plannedHours,
    actualHours: this.actualHours,
    startDate: this.startDate,
    plannedEndDate: this.plannedEndDate,
    completedOn: this.completedOn,
    timing: this.timing(),
    sprint: { id: this.sprint.id, name: this.sprint.name, endDate: this.sprint.endDate },
    assignee: { id: this.assignee.id, name: this.assignee.name, active: this.assignee.active },
  };
};

module.exports = mongoose.model('Task', taskSchema);
module.exports.STATUSES = STATUSES;
