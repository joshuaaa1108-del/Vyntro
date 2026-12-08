import { db } from '../db/db'
import { TABLES, backupFileName, buildBackup, validateBackup } from './backup'

const LAST = 'kg.lastBackup'
const SNOOZE = 'kg.backupSnooze'
const PREF_KEYS = ['theme', 'language', 'currency']

const read = (key) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage may be unavailable */
  }
}

export const getLastBackup = () => read(LAST)
export const getSnooze = () => read(SNOOZE)
export const snoozeReminder = (days = 7) => write(SNOOZE, new Date(Date.now() + days * 86_400_000).toISOString())

/**
 * Build the backup file and hand it to the user: the phone's share sheet when it has one
 * (Drive, Files, Messenger...), otherwise a normal download.
 * Returns 'shared' | 'downloaded' | 'cancelled'.
 */
export async function exportBackup() {
  const tables = {}
  for (const name of TABLES) tables[name] = await db.table(name).toArray()
  const json = JSON.stringify(buildBackup(tables))
  const fileName = backupFileName()
  const file = new File([json], fileName, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Vyntro backup' })
      write(LAST, new Date().toISOString())
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
      /* the share sheet failed: fall back to a download */
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  write(LAST, new Date().toISOString())
  return 'downloaded'
}

/** Read and check a chosen file. Returns { ok, data, counts, exportedAt } or { ok: false, error }. */
export async function readBackupFile(file) {
  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    return { ok: false, error: 'notBackup' }
  }
  const result = validateBackup(data)
  return result.ok ? { ok: true, data, counts: result.counts, exportedAt: data.exportedAt } : result
}

/** Replace everything in the app with the contents of a checked backup. All or nothing. */
export async function restoreBackup(data) {
  await db.transaction('rw', TABLES.map((n) => db.table(n)), async () => {
    for (const name of TABLES) {
      const table = db.table(name)
      await table.clear()
      const rows = data.tables[name] ?? []
      if (rows.length) await table.bulkAdd(rows)
    }
  })
  // Language, theme and currency live in localStorage too, so the next page load starts right.
  const saved = Object.fromEntries((data.tables.settings ?? []).map((r) => [r.key, r.value]))
  try {
    const current = JSON.parse(read('kg.prefs') || '{}')
    const picked = Object.fromEntries(PREF_KEYS.filter((k) => saved[k] !== undefined).map((k) => [k, saved[k]]))
    write('kg.prefs', JSON.stringify({ ...current, ...picked, onboarded: true }))
  } catch {
    /* defaults are fine */
  }
  if (data.exportedAt) write(LAST, data.exportedAt)
}
