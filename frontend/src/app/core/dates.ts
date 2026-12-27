// Dates travel as plain "YYYY-MM-DD" text, the same format <input type="date"> uses.
const HOURS_PER_DAY = 6;

export function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Preview only: the backend applies the same rule in backend/src/lib/dates.js when saving. */
export function plannedEndDate(startDate: string, hours: number | null): string | null {
  const date = new Date(`${startDate}T00:00:00Z`);
  if (!startDate || Number.isNaN(date.getTime()) || !hours || hours <= 0 || hours > 1000) return null;
  const nextWorkingDay = () => {
    while (date.getUTCDay() === 0 || date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() + 1);
  };
  nextWorkingDay();
  for (let left = Math.ceil(hours / HOURS_PER_DAY) - 1; left > 0; left--) {
    date.setUTCDate(date.getUTCDate() + 1);
    nextWorkingDay();
  }
  return date.toISOString().slice(0, 10);
}
