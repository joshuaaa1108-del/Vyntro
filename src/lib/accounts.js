/*
  Accounts are where the user's money sits: Cash, e-wallets, digital banks, any bank.
  Vyntro never connects to these apps. The user types the balance they see there.
  Tiles use plain initials and a tone per kind; they are not the providers' logos.
  `name` null on a preset means the label comes from i18n (accounts.kinds.<kind>).
*/
export const ACCOUNT_PRESETS = [
  { kind: 'cash', name: null, initials: 'CS', color: '#FFFFFF', shade: 90 },
  { kind: 'gcash', name: 'GCash', initials: 'G', color: '#1972F9' },
  { kind: 'maya', name: 'Maya', initials: 'M', color: '#198E4F' },
  { kind: 'maribank', name: 'MariBank', initials: 'MB', color: '#EB660B' },
  { kind: 'gotyme', name: 'GoTyme', initials: 'GT', color: '#30F5FB' },
  { kind: 'atome', name: 'Atome', initials: 'AT', color: '#D9B30F', hidden: true }, // hidden for now: not offered when adding accounts
  { kind: 'bank', name: null, initials: 'BK', color: '#111111' },
  { kind: 'other', name: null, initials: 'OT', color: '#8A94A6', hidden: true },
]
export const MAX_ACCOUNT_NAME = 24

export const presetOf = (kind) => ACCOUNT_PRESETS.find((p) => p.kind === kind) ?? ACCOUNT_PRESETS.at(-1)

export function accountName(wallet, t) {
  return wallet.name || t(`accounts.kinds.${wallet.kind}`)
}

/** The opening balance that makes the account show `target` right now (all in centavos). */
export function openingFor(wallet, balanceNow, target) {
  return (wallet.openingBalance || 0) + (target - balanceNow)
}

export function validateAccountName(name) {
  const n = name.trim()
  if (!n) return 'empty'
  if (n.length > MAX_ACCOUNT_NAME) return 'long'
  return null
}

/** Readable text color on an account's tone: dark on light tones (GoTyme), white otherwise. */
/** True when the tone is light enough to need dark text (and a hairline so it shows on a light page). */
export const isLightTone = (kind) => onColorOf(kind) !== '#fff'

export function onColorOf(kind) {
  const hex = presetOf(kind).color.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  return lum > 0.4 ? '#06201f' : '#fff'
}
