import type { Timeline } from '@/types/timeline'
import type { EditorState } from './editorStoreTypes'

export const HISTORY_LIMIT = 200

/** Clones the current timeline before a store mutation. */
export function nextTimeline(state: EditorState, mutate: (draft: Timeline) => void): Timeline | null {
  if (!state.project?.timeline) return null
  const draft = structuredClone(state.project.timeline)
  mutate(draft)
  return draft
}
