const mongoose = require('mongoose');
const { today, workingDaysBetween } = require('../lib/dates');

const sprintSchema = new mongoose.Schema({
  name: { type: String, required: true },
  goal: { type: String, default: '' },
  /** The lead whose team this sprint belongs to. */
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  lastTaskNo: { type: Number, default: 0 },
}, { timestamps: true });

/** Expects `manager` to be populated. */
sprintSchema.methods.toView = function toView() {
  const now = today();
  const phase = now < this.startDate ? 'upcoming' : now > this.endDate ? 'finished' : 'active';
  const dayBefore = new Date(Date.parse(`${this.startDate}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const totalDays = workingDaysBetween(dayBefore, this.endDate);
  const daysUsed = phase === 'upcoming' ? 0 : phase === 'finished' ? totalDays : workingDaysBetween(dayBefore, now);
  return {
    id: this.id,
    name: this.name,
    goal: this.goal,
    manager: { id: this.manager.id, name: this.manager.name },
    startDate: this.startDate,
    endDate: this.endDate,
    phase,
    totalDays,
    daysUsed,
  };
};

module.exports = mongoose.model('Sprint', sprintSchema);
