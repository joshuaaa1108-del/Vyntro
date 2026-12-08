/*
  The on-screen keypad edits the amount as a plain string ("1234.5"), then parseAmount()
  turns it into centavos. Rules: digits, one dot, at most two decimals, at most nine digits
  before the dot, and no stray leading zeros.
*/
export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']
const MAX_WHOLE_DIGITS = 9

export function applyKey(value, key) {
  if (key === 'back') return value.slice(0, -1)
  if (key === '.') {
    if (value.includes('.')) return value
    return (value === '' ? '0' : value) + '.'
  }
  if (!/^\d$/.test(key)) return value

  const dot = value.indexOf('.')
  if (dot !== -1) return value.length - dot - 1 >= 2 ? value : value + key
  if (value === '0') return key // "0" then "5" becomes "5", "0" then "0" stays "0"
  return value.length >= MAX_WHOLE_DIGITS ? value : value + key
}

/** What to show while typing, with thousands separators: "1234.5" -> "1,234.5". */
export function displayAmount(value, language = 'en') {
  if (!value) return '0'
  const [whole, frac] = value.split('.')
  const grouped = Number(whole || '0').toLocaleString(language === 'fil' ? 'fil-PH' : 'en-PH')
  return frac === undefined ? grouped : `${grouped}.${frac}`
}
