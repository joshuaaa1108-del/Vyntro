import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n'
import { CURRENCIES } from '../lib/money'
import { usePrefs } from '../lib/prefs'
import { daysSince } from '../lib/backup'
import { exportBackup, getLastBackup, readBackupFile, restoreBackup } from '../lib/backupStore'
import { useToast } from '../components/Toast'
import ExportSheet from '../components/ExportSheet'
import { currentMonth } from '../lib/balances'
import { exportActivity, exportSummary } from '../lib/exportStore'
import Sheet from '../components/Sheet'
import Flag from '../components/Flag'
import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'

export default function Settings() {
  const { t } = useTranslation()
  const { theme, language, currency, update } = usePrefs()
  const toast = useToast()
  const fileInput = useRef(null)
  const [last, setLast] = useState(getLastBackup())
  const [busy, setBusy] = useState(false)
  const [exportKind, setExportKind] = useState(null) // 'activity' | 'summary'
  const [error, setError] = useState('')
  const [pending, setPending] = useState(null) // a checked backup waiting for the user to confirm

  const days = daysSince(last)
  const lastText =
    days === null ? t('backup.lastNever') : t('backup.lastAgo', { count: days })

  async function backUp() {
    setError('')
    setBusy(true)
    try {
      const result = await exportBackup()
      if (result !== 'cancelled') {
        setLast(getLastBackup())
        toast.show({ message: t(result === 'shared' ? 'backup.savedShared' : 'backup.savedDownload') })
      }
    } catch {
      setError(t('backup.failed'))
    } finally {
      setBusy(false)
    }
  }

  async function onPick(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be chosen again
    if (!file) return
    setError('')
    const result = await readBackupFile(file)
    if (!result.ok) {
      setError(t(`backup.err${result.error[0].toUpperCase()}${result.error.slice(1)}`))
      return
    }
    setPending(result)
  }

  async function confirmRestore() {
    try {
      await restoreBackup(pending.data)
      window.location.reload() // starts fresh on the restored data, language and theme
    } catch {
      setPending(null)
      setError(t('backup.restoreFailed'))
    }
  }

  return (
    <div className="page-enter settings-page">
      <PageHeader title={t('settings.title')} back />

      <h2 className="label section-title">{t('settings.appearance')}</h2>
      <div className="segmented" role="group" aria-label={t('settings.appearance')}>
        {['system', 'light', 'dark'].map((value) => (
          <button key={value} aria-pressed={theme === value} onClick={() => update({ theme: value })}>
            {t(`settings.theme.${value}`)}
          </button>
        ))}
      </div>

      <h2 className="label section-title">{t('settings.language')}</h2>
      <div className="segmented" role="group" aria-label={t('settings.language')}>
        {LANGUAGES.map(({ code, label }) => (
          <button key={code} aria-pressed={language === code} onClick={() => update({ language: code })}>
            {label}
          </button>
        ))}
      </div>

      <h2 className="label section-title">{t('settings.money')}</h2>
      <div className="group">
        <div className="row">
          <label className="grow title" htmlFor="currency">
            {t('settings.currency')}
          </label>
          <Flag currency={currency} size={24} />
          <select
            id="currency"
            className="link-quiet"
            value={currency}
            onChange={(e) => update({ currency: e.target.value })}
          >
            {CURRENCIES.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h2 className="label section-title">{t('settings.accounts')}</h2>
      <div className="group">
        <Link to="/accounts" className="row">
          <span className="grow">
            <span className="title">{t('settings.accounts')}</span>
            <span className="hint block">
              {t('settings.accountsHint')}
            </span>
          </span>
          <Icon name="forward" size={18} className="chev" />
        </Link>
      </div>

      <h2 className="label section-title">{t('backup.backup')}</h2>
      <div className="group backup-card">
        <p className="hint m-0">{t('backup.backupHint')}</p>
        <p className={`backup-status${days === null || days >= 30 ? ' stale' : ''}`}>{lastText}</p>
        <button className="btn block" onClick={backUp} disabled={busy}>
          {t('backup.backupNow')}
        </button>
        <button className="btn block quiet" onClick={() => fileInput.current?.click()}>
          {t('backup.restore')}
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={onPick} />
        {error && <div className="field-error">{error}</div>}
      </div>

      <h2 className="label section-title">{t('export.section')}</h2>
      <div className="group backup-card">
        <p className="hint m-0">{t('export.sectionHint')}</p>
        <button className="btn block quiet" onClick={() => setExportKind('activity')}>{t('export.activityTitle')}</button>
        <button className="btn block quiet" onClick={() => setExportKind('summary')}>{t('export.summaryTitle')}</button>
      </div>

      <h2 className="label section-title">{t('settings.howto')}</h2>
      <div className="group">
        <Link to="/how-it-works" className="row">
          <span className="grow">
            <span className="title">{t('settings.howto')}</span>
            <span className="hint block">
              {t('settings.howtoHint')}
            </span>
          </span>
          <Icon name="forward" size={18} className="chev" />
        </Link>
      </div>

      <h2 className="label section-title">{t('settings.categories')}</h2>
      <div className="group">
        <Link to="/categories" className="row">
          <span className="grow">
            <span className="title">{t('settings.categories')}</span>
            <span className="hint block">
              {t('settings.categoriesHint')}
            </span>
          </span>
          <Icon name="forward" size={18} className="chev" />
        </Link>
      </div>

      <h2 className="label section-title">{t('settings.about')}</h2>
      <div className="group">
        <div className="row">
          <span className="grow title">{t('app.name')}</span>
          <span className="muted small">
            {t('settings.version')} {__APP_VERSION__}
          </span>
        </div>
        <div className="row">
          <span className="hint">{t('settings.offlineReady')}</span>
        </div>
      </div>
    
      {pending && (
        <Sheet title={t('backup.confirmTitle')} onClose={() => setPending(null)}>
          <p className="confirm-title">
            {t('backup.confirmFrom', {
              date: new Intl.DateTimeFormat(language === 'fil' ? 'fil-PH' : 'en-PH', { dateStyle: 'long' }).format(
                new Date(pending.exportedAt || Date.now()),
              ),
            })}
          </p>
          <p className="hint num m-0">{t('backup.confirmCounts', pending.counts)}</p>
          <p className="warn-note">{t('backup.confirmWarn')}</p>
          <button className="btn block danger" onClick={confirmRestore}>{t('backup.confirmGo')}</button>
          <button className="btn block quiet mt-10" onClick={() => setPending(null)}>
            {t('backup.cancel')}
          </button>
        </Sheet>
      )}
      {exportKind && (
        <ExportSheet
          title={t(exportKind === 'activity' ? 'export.activityTitle' : 'export.summaryTitle')}
          hint={t('export.settingsHint')}
          month={currentMonth()}
          onClose={() => setExportKind(null)}
          onCsv={async (range) => {
            const { result } =
              exportKind === 'activity'
                ? await exportActivity(range, { type: 'all', categoryId: 'all' }, t, language)
                : await exportSummary(range, t, language)
            setExportKind(null)
            if (result !== 'cancelled') toast.show({ message: t('export.savedFile') })
          }}
        />
      )}
    </div>
  )
}
