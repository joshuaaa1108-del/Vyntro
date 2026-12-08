// Run with: node scripts/money.test.mjs
import assert from 'node:assert/strict'
import { parseAmount, toInputValue, formatMoney } from '../src/lib/money.js'

// What people type -> integer centavos
assert.equal(parseAmount('1234'), 123400)
assert.equal(parseAmount('1,234.5'), 123450)
assert.equal(parseAmount('₱ 1,234.50'), 123450)
assert.equal(parseAmount('0.05'), 5)
assert.equal(parseAmount('.5'), 50)
assert.equal(parseAmount('10.'), 1000)
assert.equal(parseAmount('0'), 0)
assert.equal(parseAmount('999999999.99'), 99_999_999_999)

// Rejected input
for (const bad of ['', ' ', '.', '-5', 'abc', '1.234', '1.2.3', '12a', '1000000000']) {
  assert.equal(parseAmount(bad), null, `should reject ${JSON.stringify(bad)}`)
}
assert.equal(parseAmount(null), null)
assert.equal(parseAmount(undefined), null)

// Back to an editable string
assert.equal(toInputValue(123450), '1234.50')
assert.equal(toInputValue(5), '0.05')
assert.equal(toInputValue(0), '')

// No floating point drift: 0.1 + 0.2 style amounts stay exact in centavos
assert.equal(parseAmount('0.10') + parseAmount('0.20'), parseAmount('0.30'))

// Formatting
assert.match(formatMoney(123456, 'PHP', 'en'), /₱1,234\.56/)
assert.match(formatMoney(100000, 'JPY', 'en'), /1,000/)

console.log('money: all checks passed')
