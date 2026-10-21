import type { Aspect } from '@/types/timeline'
import type { EditStyle } from '@/types/style'
import { loadCustomStyles } from '@/lib/editor/customStyles'
import { BUILT_IN_EDIT_STYLES, findBuiltInStyle } from '@/lib/styles/styleCatalog'

export interface StylePresetSummary {
  id: string
  name: string
  aspect: Aspect
  builtIn: boolean
}

/** The eight stable built-in ids used by existing projects. */
export const BUILT_IN_STYLES: StylePresetSummary[] = BUILT_IN_EDIT_STYLES.map((style) => ({
  id: style.id,
  name: style.name,
  aspect: style.aspect,
  builtIn: true,
}))

export function allStyles(): EditStyle[] {
  return [...BUILT_IN_EDIT_STYLES, ...loadCustomStyles()]
}

export function allStyleSummaries(): StylePresetSummary[] {
  return allStyles().map((style) => ({
    id: style.id,
    name: style.name,
    aspect: style.aspect,
    builtIn: style.builtIn,
  }))
}

export function findStyle(id: string): EditStyle | undefined {
  return findBuiltInStyle(id) ?? loadCustomStyles().find((style) => style.id === id)
}

export function styleSummary(id: string): StylePresetSummary {
  const style = findStyle(id) ?? BUILT_IN_EDIT_STYLES[0]!
  return { id: style.id, name: style.name, aspect: style.aspect, builtIn: style.builtIn }
}
