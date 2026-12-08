/*
  Dates are 'YYYY-MM-DD' strings in the user's LOCAL calendar (never UTC), so a purchase
  made at 11pm in Tarlac is recorded on that day. Months are 'YYYY-MM'.
*/
const pad = (n) => String(n).padStart(2, '0')

export function toDateStr(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const todayStr = (now = new Date()) => toDateStr(now)

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function isValidDateStr(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false
  return toDateStr(parseDate(str)) === str // rejects 2026-02-31
}

export function addDays(str, n) {
  const d = parseDate(str)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

export const monthOf = (str) => str.slice(0, 7)

/** '2026-12' shifted by n months, e.g. n = -1 gives '2026-11'. */
export function shiftMonth(month, n) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** Inclusive start and end keys for range queries on date strings in one month. */
export function monthRange(month) {
  return [`${month}-00`, `${month}-99`]
}
