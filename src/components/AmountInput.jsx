// Money field where the number is the hero. Keeps the text clean while typing
// (digits and one dot, at most two decimals); parse it with parseAmount() from lib/money.

function clean(raw) {
  let s = raw.replace(/[^\d.]/g, '')
  const dot = s.indexOf('.')
  if (dot === -1) return s.slice(0, 9)
  const whole = s.slice(0, dot).slice(0, 9)
  const frac = s.slice(dot + 1).replace(/\./g, '').slice(0, 2)
  return `${whole}.${frac}`
}

export default function AmountInput({
  value,
  onChange,
  symbol,
  compact,
  autoFocus,
  ariaLabel,
  onEnter,
}) {
  return (
    <div className={`amount-input${compact ? ' compact' : ''}`}>
      <span className="symbol num">{symbol}</span>
      <input
        className="num"
        value={value}
        onChange={(e) => onChange(clean(e.target.value))}
        onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
        inputMode="decimal"
        placeholder="0.00"
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        autoComplete="off"
      />
    </div>
  )
}
