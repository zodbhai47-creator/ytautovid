import { nanoid } from 'nanoid'
import type { EditStyle } from '@/types/style'
import { BUILT_IN_STYLE_IDS } from '@/lib/styles/styleCatalog'
import { parseEditStyle } from '@/lib/styles/styleSchema'

const KEY = 'autoedit.customStyles.v1'

export function loadCustomStyles(): EditStyle[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((entry) => {
      const style = parseEditStyle(entry)
      if (!style || style.builtIn || BUILT_IN_STYLE_IDS.has(style.id)) return []
      return [style]
    })
  } catch {
    return []
  }
}

/** Saves a user style locally. Built-in presets are never overwritten. */
export function saveCustomStyle(
  style: Omit<EditStyle, 'id' | 'builtIn'> & { id?: string },
): EditStyle {
  const existing = loadCustomStyles()
  const keepId = style.id && existing.some((entry) => entry.id === style.id)
  const id = keepId ? style.id! : `custom-${nanoid(6)}`
  const saved: EditStyle = { ...style, id, builtIn: false }
  const next = existing.filter((entry) => entry.id !== saved.id)
  try {
    localStorage.setItem(KEY, JSON.stringify([...next, saved]))
  } catch {
    // Saving remains optional when the browser blocks localStorage.
  }
  return saved
}

export function deleteCustomStyle(id: string): void {
  const existing = loadCustomStyles()
  try {
    localStorage.setItem(KEY, JSON.stringify(existing.filter((entry) => entry.id !== id)))
  } catch {
    // The caller still updates in-memory state if storage is unavailable.
  }
}
