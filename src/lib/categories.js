import { db } from '../db/db'

export const MAX_NAME_LENGTH = 24

/** Label shown to the user: their own name if they set one, otherwise the translated default. */
export function categoryName(category, t) {
  return category.name || t(`categories.${category.nameKey}`)
}

/**
 * Validate a category name. Returns an error code ('empty' | 'duplicate') or null.
 * `others` are the other categories of the same kind that are not archived.
 */
export function validateName(name, others, t) {
  const clean = name.trim()
  if (!clean) return 'empty'
  const taken = others.some((c) => categoryName(c, t).toLowerCase() === clean.toLowerCase())
  return taken ? 'duplicate' : null
}

export function addCategory({ name, kind, icon, color }) {
  return db.categories.add({
    name: name.trim().slice(0, MAX_NAME_LENGTH),
    nameKey: null,
    kind,
    icon,
    color,
    isDefault: false,
    archived: 0,
  })
}

export function updateCategory(id, { name, icon, color }) {
  return db.categories.update(id, { name: name.trim().slice(0, MAX_NAME_LENGTH), icon, color })
}

/**
 * Categories are archived, never deleted, so past transactions keep their category.
 * Archived categories disappear from the add screen but still show in history.
 */
export function setArchived(id, archived) {
  return db.categories.update(id, { archived: archived ? 1 : 0 })
}
