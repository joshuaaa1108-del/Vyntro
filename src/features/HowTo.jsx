import { useTranslation } from 'react-i18next'
import PageHeader from '../components/PageHeader'
import HowItWorks from '../components/HowItWorks'

export default function HowTo() {
  const { t } = useTranslation()
  return (
    <div className="page-enter">
      <PageHeader title={t('howto.title')} back />
      <HowItWorks />
    </div>
  )
}
