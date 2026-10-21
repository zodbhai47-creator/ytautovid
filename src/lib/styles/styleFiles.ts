import type { EditStyle } from '@/types/style'
import { importedStyleError, parseImportedStyle } from '@/lib/styles/styleSchema'

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'style'
}

export function exportStyleFile(style: EditStyle): void {
  const blob = new Blob([JSON.stringify(style, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${slug(style.name)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function readStyleFile(file: File): Promise<EditStyle> {
  const text = await file.text()
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  const style = parseImportedStyle(value)
  if (!style) throw new Error(importedStyleError(value))
  return { ...style, builtIn: false }
}
