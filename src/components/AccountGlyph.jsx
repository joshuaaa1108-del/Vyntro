import { onColorOf, presetOf } from '../lib/accounts'

/** Rounded tile with the account's initials and tone. Not the provider's logo. */
export default function AccountGlyph({ kind, size = 40 }) {
  const p = presetOf(kind)
  return (
    <span
      className={`acct-glyph gs-${size}`}
      style={{ '--c': p.color, '--on': onColorOf(kind) }}
      aria-hidden="true"
    >
      {p.initials}
    </span>
  )
}
