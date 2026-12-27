const test = require('node:test');
const assert = require('node:assert/strict');
const { plannedEndDate, workingDaysBetween, isValidDate } = require('../src/lib/dates');

// 2026-01-05 is a Monday.
test('six hours or less finish on the start day', () => {
  assert.equal(plannedEndDate('2026-01-05', 1), '2026-01-05');
  assert.equal(plannedEndDate('2026-01-05', 6), '2026-01-05');
});

test('every further six hours add a working day', () => {
  assert.equal(plannedEndDate('2026-01-05', 6.5), '2026-01-06');
  assert.equal(plannedEndDate('2026-01-05', 12), '2026-01-06');
  assert.equal(plannedEndDate('2026-01-05', 30), '2026-01-09');
});

test('weekends are skipped', () => {
  assert.equal(plannedEndDate('2026-01-09', 12), '2026-01-12');
  assert.equal(plannedEndDate('2026-01-10', 6), '2026-01-12');
  assert.equal(plannedEndDate('2026-01-05', 36), '2026-01-12');
});

test('late days count working days only', () => {
  assert.equal(workingDaysBetween('2026-01-09', '2026-01-12'), 1);
  assert.equal(workingDaysBetween('2026-01-05', '2026-01-08'), 3);
  assert.equal(workingDaysBetween('2026-01-09', '2026-01-11'), 0);
});

test('impossible dates are rejected', () => {
  assert.equal(isValidDate('2026-02-30'), false);
  assert.equal(isValidDate('05/01/2026'), false);
  assert.equal(isValidDate({ $gt: '' }), false);
  assert.equal(isValidDate('2028-02-29'), true);
});
