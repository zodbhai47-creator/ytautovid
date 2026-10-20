import { nanoid } from 'nanoid'
import type { EditStyle } from '@/types/style'

const KEY = 'autoedit.customStyles.v1'

export function loadCustomStyles(): EditStyle[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((entry): entry is EditStyle => Boolean(entry && typeof entry === 'object' && 'id' in entry))
  } catch {
    return []
  }
}

/** Saves a user style locally. Built-in presets are never overwritten. */
export function saveCustomStyle(style: Omit<EditStyle, 'id' | 'builtIn'> & { id?: string }): EditStyle {
  const saved: EditStyle = { ...style, id: style.id ?? `custom-${nanoid(6)}`, builtIn: false }
  const existing = loadCustomStyles().filter((entry) => entry.id !== saved.id)
  try {
    localStorage.setItem(KEY, JSON.stringify([...existing, saved]))
  } catch {
    // Saving remains optional when the browser blocks localStorage.
  }
  return saved
}
