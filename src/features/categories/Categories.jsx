import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../db/db'
import { categoryName, setArchived } from '../../lib/categories'
import { CategoryGlyph } from '../../lib/categoryIcons'
import PageHeader from '../../components/PageHeader'
import Icon from '../../components/Icon'
import CategoryForm from './CategoryForm'

function CategoryRow({ category, onClick, hint }) {
  const { t } = useTranslation()
  return (
    <button
      className={`row${category.archived ? ' is-archived' : ''}`}
      onClick={onClick}
    >
      <span className="glyph" style={{ '--c': category.color }}>
        <CategoryGlyph icon={category.icon} />
      </span>
      <span className="grow title">{categoryName(category, t)}</span>
      {hint ? (
        <span className="hint">{hint}</span>
      ) : (
        <Icon name="forward" size={18} className="chev" />
      )}
    </button>
  )
}

export default function Categories() {
  const { t } = useTranslation()
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const [form, setForm] = useState(null) // { kind, category? }

  if (!categories) return null

  const active = (kind) => categories.filter((c) => c.kind === kind && !c.archived)
  const archived = categories.filter((c) => c.archived)

  return (
    <div className="page-enter">
      <PageHeader title={t('categoryScreen.title')} back />

      {['expense', 'income'].map((kind) => (
        <section className="mb-28" key={kind}>
          <div className="section-head">
            <span className="label">{t(`categoryScreen.${kind}`)}</span>
            <button className="link-btn" onClick={() => setForm({ kind })}>
              + {t('categoryScreen.add')}
            </button>
          </div>
          <div className="group">
            {active(kind).map((c) => (
              <CategoryRow key={c.id} category={c} onClick={() => setForm({ kind, category: c })} />
            ))}
          </div>
        </section>
      ))}

      {archived.length > 0 && (
        <section>
          <div className="section-head">
            <span className="label">{t('categoryScreen.archived')}</span>
          </div>
          <div className="group">
            {archived.map((c) => (
              <CategoryRow
                key={c.id}
                category={c}
                hint={t('categoryScreen.restore')}
                onClick={() => setArchived(c.id, false)}
              />
            ))}
          </div>
        </section>
      )}

      {form && (
        <CategoryForm
          kind={form.kind}
          category={form.category}
          siblings={active(form.kind).filter((c) => c.id !== form.category?.id)}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  )
}
