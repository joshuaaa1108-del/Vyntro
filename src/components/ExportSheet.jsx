import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePrefs } from '../lib/prefs'
import { rangeLabel } from '../lib/exportStore'
import Sheet from './Sheet'

/**
 * Pick what to export (the month on screen, its whole year, or everything), then choose a file.
 * `onCsv(range)` and the optional `onPrint(range)` do the work; both may be async.
 */
export default function ExportSheet({ title, hint, month, onCsv, onPrint, onClose }) {
  const { t } = useTranslation()
  const { language } = usePrefs()
  const [scope, setScope] = useState('month')
  const [busy, setBusy] = useState(false)
  const range = { scope, month }

  const run = async (fn) => {
    setBusy(true)
    try {
      await fn(range)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <div className="export-body">
        {hint && <p className="hint m-0">{hint}</p>}
        <div className="segmented" role="group" aria-label={t('export.range')}>
          {[
            ['month', rangeLabel({ scope: 'month', month }, t, language, true)],
            ['year', rangeLabel({ scope: 'year', month }, t, language)],
            ['all', t('export.allTime')],
          ].map(([key, label]) => (
            <button key={key} aria-pressed={scope === key} onClick={() => setScope(key)}>
              {label}
            </button>
          ))}
        </div>
        <button className="btn block" disabled={busy} onClick={() => run(onCsv)}>
          {t('export.csv')}
        </button>
        {onPrint && (
          <button className="btn block quiet" disabled={busy} onClick={() => run(onPrint)}>
            {t('export.print')}
          </button>
        )}
        <button className="link-btn" onClick={onClose}>{t('backup.cancel')}</button>
      </div>
    </Sheet>
  )
}
