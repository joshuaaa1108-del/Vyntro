import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Icon from './Icon'

/** Back button (top left) and an optional action (top right), then a large title. */
export default function PageHeader({ title, sub, back, action, onBack }) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  return (
    <>
      {(back || action) && (
        <div className="topbar mb-8">
          {back ? (
            <button
              className="icon-btn pull-left"
              onClick={() => (onBack ? onBack() : navigate(-1))}
              aria-label={t('common.back')}
            >
              <Icon name="back" size={24} />
            </button>
          ) : (
            <span />
          )}
          {action}
        </div>
      )}
      <div className="page-title">
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
    </>
  )
}

export function HeaderLink({ to, icon, label }) {
  return (
    <Link to={to} className="icon-btn pull-right" aria-label={label}>
      <Icon name={icon} />
    </Link>
  )
}
