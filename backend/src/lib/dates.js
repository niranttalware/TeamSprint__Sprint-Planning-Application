// Dates are plain "YYYY-MM-DD" text, so they never shift with time zones and sort correctly.
const HOURS_PER_DAY = 6;
const DAY_MS = 24 * 60 * 60 * 1000;

const toDate = (text) => new Date(`${text}T00:00:00Z`);
const toText = (date) => date.toISOString().slice(0, 10);
const isWeekend = (date) => date.getUTCDay() === 0 || date.getUTCDay() === 6;

function isValidDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = toDate(text);
  return !Number.isNaN(date.getTime()) && toText(date) === text;
}

/** Today on the server's own calendar. */
function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Six working hours make one day; Saturdays and Sundays are skipped. */
function plannedEndDate(startDate, hours) {
  let date = toDate(startDate);
  while (isWeekend(date)) date = new Date(date.getTime() + DAY_MS);
  let daysLeft = Math.max(1, Math.ceil(hours / HOURS_PER_DAY)) - 1;
  while (daysLeft > 0) {
    date = new Date(date.getTime() + DAY_MS);
    if (!isWeekend(date)) daysLeft -= 1;
  }
  return toText(date);
}

/** Working days after `from`, up to and including `to`. */
function workingDaysBetween(from, to) {
  let count = 0;
  const end = toDate(to).getTime();
  for (let t = toDate(from).getTime() + DAY_MS; t <= end; t += DAY_MS) {
    if (!isWeekend(new Date(t))) count += 1;
  }
  return count;
}

module.exports = { HOURS_PER_DAY, isValidDate, today, plannedEndDate, workingDaysBetween };
