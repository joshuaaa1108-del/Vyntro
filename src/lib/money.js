export const CURRENCIES = [
  { code: 'PHP', label: 'Philippine peso (₱)' },
  { code: 'USD', label: 'US dollar ($)' },
  { code: 'SGD', label: 'Singapore dollar (S$)' },
  { code: 'HKD', label: 'Hong Kong dollar (HK$)' },
  { code: 'AED', label: 'UAE dirham (AED)' },
  { code: 'SAR', label: 'Saudi riyal (SAR)' },
  { code: 'JPY', label: 'Japanese yen (¥)' },
  { code: 'EUR', label: 'Euro (€)' },
]

// Currencies without centavo-style subunits.
const NO_DECIMALS = new Set(['JPY'])

/** Format integer centavos as money, e.g. 123456 -> "₱1,234.56". */
export function formatMoney(centavos, currency = 'PHP', language = 'en') {
  // Amounts are always stored x100, even for yen, so the same input and storage rules apply.
  const decimals = NO_DECIMALS.has(currency) ? 0 : 2
  return new Intl.NumberFormat(language === 'fil' ? 'fil-PH' : 'en-PH', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(centavos / 100)
}

/** Just the currency symbol, e.g. "₱". */
export function currencySymbol(currency = 'PHP', language = 'en') {
  const parts = new Intl.NumberFormat(language === 'fil' ? 'fil-PH' : 'en-PH', {
    style: 'currency',
    currency,
  }).formatToParts(0)
  return parts.find((p) => p.type === 'currency')?.value ?? currency
}

const MAX_CENTAVOS = 99_999_999_999 // 999,999,999.99

/**
 * Turn what a person typed into integer centavos.
 * Accepts "1234", "1,234.5", "₱ 1,234.50". Returns null for empty or invalid input
 * (negative numbers, letters, more than two decimals).
 */
export function parseAmount(input) {
  const s = String(input ?? '').replace(/[\s,₱]/g, '')
  if (!/^\d*\.?\d{0,2}$/.test(s) || s === '' || s === '.') return null
  const [whole, frac = ''] = s.split('.')
  const centavos = Number(whole || '0') * 100 + Number((frac + '00').slice(0, 2))
  return centavos > MAX_CENTAVOS ? null : centavos
}

/** Integer centavos back to an editable string, e.g. 123450 -> "1234.50". */
export function toInputValue(centavos) {
  return centavos ? (centavos / 100).toFixed(2) : ''
}
