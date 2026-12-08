import { useTranslation } from 'react-i18next'

const STEPS = ['s1', 's2', 's3', 's4', 's5', 's6']

/** What Vyntro is for and what it is not. Shown on first run and under Settings. */
export default function HowItWorks() {
  const { t } = useTranslation()
  return (
    <div className="howto">
      <div className="howto-hero">
        <span className="tag">{t('howto.purposeTag')}</span>
        <h2>{t('howto.purposeTitle')}</h2>
        <p>{t('howto.purposeBody')}</p>
      </div>

      <h3 className="label">{t('howto.stepsLabel')}</h3>
      <ol className="howto-list">
        {STEPS.map((k, i) => (
          <li key={k}>
            <span className="n">{i + 1}</span>
            <span>
              <strong>{t(`howto.${k}t`)}</strong>
              <span className="b">{t(`howto.${k}b`)}</span>
            </span>
          </li>
        ))}
      </ol>

      <p className="howto-remind">{t('howto.reminder')}</p>
    </div>
  )
}
