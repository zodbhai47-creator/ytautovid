import type { AssetRef, Project, StyleOverrides, Timeline, TrackKey, TrackState } from '@/types/timeline'
import type { ItemEdit, ClipboardEntry, VisualItem } from '@/lib/editor/timelineOps'

export interface SeekRequest {
  time: number
  nonce: number
}

export interface UpdateOptions {
  history?: boolean
  mergeKey?: string
}

/** Public editor-store contract shared by the store implementation and consumers. */
export interface EditorState {
  project: Project | null
  selected: string[]
  clipboard: ClipboardEntry[]
  playhead: number
  seekRequest: SeekRequest | null
  zoom: number
  snap: boolean
  past: Timeline[]
  future: Timeline[]
  gestureBase: Timeline | null
  gestureDirty: boolean
  lastMerge: { key: string; at: number } | null
  revision: number

  hydrate: (project: Project) => void
  replaceProject: (project: Project) => void
  applyProject: (project: Project) => void
  markSaved: (updatedAt: number) => void
  setPlayhead: (time: number) => void
  requestSeek: (time: number) => void
  setZoom: (zoom: number) => void
  setSnap: (snap: boolean) => void
  select: (ids: string[], additive?: boolean) => void
  clearSelection: () => void
  updateTimeline: (mutate: (draft: Timeline) => void, options?: UpdateOptions) => void
  beginGesture: () => void
  endGesture: () => void
  applyEdits: (edits: ItemEdit[]) => void
  updateItem: (id: string, mutate: (item: VisualItem) => void, options?: UpdateOptions) => void
  setTrackState: (key: TrackKey, patch: TrackState) => void
  updateAsset: (id: string, patch: Partial<AssetRef>) => void
  setStyleOverrides: (patch: StyleOverrides) => void
  splitSelected: () => number
  deleteSelected: (ripple: boolean) => number
  duplicateSelected: () => number
  copySelected: () => number
  pasteClipboard: () => number
  editCaption: (id: string, text: string) => boolean
  splitCaption: (id: string) => boolean
  mergeCaption: (id: string) => boolean
  undo: () => void
  redo: () => void
}
