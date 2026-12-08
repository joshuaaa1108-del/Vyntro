import { NavLink, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Icon from './Icon'

function Tab({ to, icon, label, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
      <Icon name={icon} size={21} />
      <span>{label}</span>
    </NavLink>
  )
}

export default function BottomNav() {
  const { t } = useTranslation()
  return (
    <nav className="nav" aria-label="Main">
      <div className="nav-inner">
        <Tab to="/" end icon="home" label={t('nav.home')} />
        <Tab to="/transactions" icon="list" label={t('nav.transactions')} />
        <Link to="/add" className="add" aria-label={t('nav.add')}>
          <Icon name="plus" size={24} strokeWidth={2.4} />
        </Link>
        <Tab to="/budgets" icon="target" label={t('nav.budgets')} />
        <Tab to="/summary" icon="chart" label={t('nav.summary')} />
      </div>
    </nav>
  )
}
