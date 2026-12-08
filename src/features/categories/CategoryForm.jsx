import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CATEGORY_COLORS } from '../../db/db'
import {
  MAX_NAME_LENGTH,
  addCategory,
  categoryName,
  setArchived,
  updateCategory,
  validateName,
} from '../../lib/categories'
import { CATEGORY_ICONS, CategoryGlyph, ICON_KEYS } from '../../lib/categoryIcons'
import Sheet from '../../components/Sheet'

/** Add or edit one category. Pass `category` to edit; omit it to add a new one of `kind`. */
export default function CategoryForm({ kind, category, siblings, onClose }) {
  const { t } = useTranslation()
  const editing = Boolean(category)
  const [name, setName] = useState(editing ? categoryName(category, t) : '')
  const [icon, setIcon] = useState(category?.icon ?? 'sparkles')
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0])
  const [error, setError] = useState(null)

  async function save() {
    const problem = validateName(name, siblings, t)
    if (problem) return setError(problem)
    if (editing) await updateCategory(category.id, { name, icon, color })
    else await addCategory({ name, kind, icon, color })
    onClose()
  }

  async function archive() {
    await setArchived(category.id, true)
    onClose()
  }

  return (
    <Sheet title={t(editing ? 'categoryScreen.editTitle' : 'categoryScreen.newTitle')} onClose={onClose}>
      <div className="preview">
        <span className="glyph lg" style={{ '--c': color }}>
          <CategoryGlyph icon={icon} size={22} />
        </span>
        <span className="name">{name.trim() || t('categoryScreen.namePlaceholder')}</span>
      </div>

      <label className="label" htmlFor="cat-name">
        {t('categoryScreen.name')}
      </label>
      <input
        id="cat-name"
        className="field mt-8"
        value={name}
        maxLength={MAX_NAME_LENGTH}
        placeholder={t('categoryScreen.namePlaceholder')}
        autoFocus={!editing}
        onChange={(e) => {
          setName(e.target.value)
          setError(null)
        }}
        onKeyDown={(e) => e.key === 'Enter' && save()}
        aria-invalid={Boolean(error)}
      />
      {error && <p className="field-error">{t(`categoryScreen.errors.${error}`)}</p>}

      <div className="label label-gap-8">
        {t('categoryScreen.icon')}
      </div>
      <div className="icon-grid">
        {ICON_KEYS.map((key) => (
          <button key={key} aria-pressed={icon === key} aria-label={key} onClick={() => setIcon(key)}>
            <CategoryGlyph icon={key} size={19} />
          </button>
        ))}
      </div>

      <div className="label label-gap-10">
        {t('categoryScreen.color')}
      </div>
      <div className="swatches">
        {CATEGORY_COLORS.map((c) => (
          <button
            key={c}
            style={{ '--c': c }}
            aria-pressed={color === c}
            aria-label={c}
            onClick={() => setColor(c)}
          />
        ))}
      </div>

      <div className="form-actions">
        <button className="btn block" onClick={save}>
          {t('categoryScreen.save')}
        </button>
        {editing && (
          <div className="center">
            <button className="link-btn danger" onClick={archive}>
              {t('categoryScreen.archive')}
            </button>
            <p className="muted small mt-6">
              {t('categoryScreen.archiveNote')}
            </p>
          </div>
        )}
      </div>
    </Sheet>
  )
}

// Keep the icon list and the picker in step: every key must have a component.
if (import.meta.env.DEV) {
  const missing = ICON_KEYS.filter((k) => !CATEGORY_ICONS[k])
  if (missing.length) console.warn('Missing category icons:', missing)
}
