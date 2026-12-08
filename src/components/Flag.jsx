import ph from '../assets/flags/ph.svg'
import us from '../assets/flags/us.svg'
import sg from '../assets/flags/sg.svg'
import hk from '../assets/flags/hk.svg'
import ae from '../assets/flags/ae.svg'
import sa from '../assets/flags/sa.svg'
import jp from '../assets/flags/jp.svg'
import eu from '../assets/flags/eu.svg'

// Round flags from the MIT-licensed "circle-flags" set (see src/assets/flags/LICENSE-circle-flags.md).
const FLAGS = { PHP: ph, USD: us, SGD: sg, HKD: hk, AED: ae, SAR: sa, JPY: jp, EUR: eu }

/** A round, glossy (coin-like) flag for a currency code. Decorative: the currency name is always written next to it. */
export default function Flag({ currency, size = 28 }) {
  const src = FLAGS[currency]
  if (!src) return null
  return (
    <span className="flag" aria-hidden="true">
      <img src={src} width={size} height={size} alt="" draggable="false" />
    </span>
  )
}
