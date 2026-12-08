import { useTranslation } from 'react-i18next'
import { KEYPAD_KEYS } from '../lib/keypad'
import Icon from './Icon'

/** Large on-screen number pad. Calls onKey('1'…'9', '0', '.', or 'back'). */
export default function Keypad({ onKey }) {
  const { t } = useTranslation()
  return (
    <div className="keypad" role="group" aria-label="Keypad">
      {KEYPAD_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          className="key num"
          aria-label={key === 'back' ? t('entry.backspace') : key}
          onClick={() => onKey(key)}
        >
          {key === 'back' ? <Icon name="backspace" size={24} /> : key}
        </button>
      ))}
    </div>
  )
}
