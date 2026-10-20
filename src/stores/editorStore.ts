import { create } from 'zustand'
import {
  applyItemEdits,
  deleteItems,
  duplicateItems,
  findItem,
  pasteItems,
  selectionClipboard,
  splitAtPlayhead,
} from '@/lib/editor/timelineOps'
import { editCaptionText, mergeCaptionGroup, splitCaptionGroup } from '@/lib/editor/captionsOps'
import type { EditorState } from './editorStoreTypes'
import { HISTORY_LIMIT, nextTimeline } from './editorHistory'

export type { EditorState, SeekRequest, UpdateOptions } from './editorStoreTypes'

export const useEditorStore = create<EditorState>((set, get) => ({
  project: null,
  selected: [],
  clipboard: [],
  playhead: 0,
  seekRequest: null,
  zoom: 1,
  snap: true,
  past: [],
  future: [],
  gestureBase: null,
  gestureDirty: false,
  lastMerge: null,
  revision: 0,

  hydrate: (project) => {
    set({
      project,
      selected: [],
      playhead: project.timeline ? Math.min(0.01, project.timeline.duration) : 0,
      seekRequest: project.timeline ? { time: 0, nonce: 1 } : null,
      past: [],
      future: [],
      gestureBase: null,
      gestureDirty: false,
      lastMerge: null,
      revision: 0,
      zoom: 1,
    })
  },

  replaceProject: (project) => {
    set((state) => ({
      project,
      selected: state.selected.filter((id) => project.timeline && findItem(project.timeline, id) !== null),
      revision: state.revision + 1,
    }))
  },

  /** Applies a full project result (asset adds, stock swaps) as one undo step. */
  applyProject: (project) => {
    const state = get()
    const previous = state.project?.timeline
    set({
      project,
      selected: state.selected.filter((id) => project.timeline && findItem(project.timeline, id) !== null),
      past: previous ? [...state.past, previous].slice(-HISTORY_LIMIT) : state.past,
      future: [],
      gestureBase: null,
      gestureDirty: false,
      lastMerge: null,
      revision: state.revision + 1,
    })
  },

  markSaved: (updatedAt) => {
    set((state) => (state.project ? { project: { ...state.project, updatedAt } } : {}))
  },

  setPlayhead: (time) => {
    const duration = get().project?.timeline?.duration ?? 0
    set({ playhead: Math.max(0, Math.min(duration, time)) })
  },

  requestSeek: (time) => {
    const state = get()
    const duration = state.project?.timeline?.duration ?? 0
    const next = Math.max(0, Math.min(duration, time))
    set({
      playhead: next,
      seekRequest: { time: next, nonce: (state.seekRequest?.nonce ?? 0) + 1 },
    })
  },

  setZoom: (zoom) => set({ zoom: Math.max(0.4, Math.min(8, zoom)) }),
  setSnap: (snap) => set({ snap }),

  select: (ids, additive = false) => {
    set((state) => {
      if (!additive) return { selected: [...new Set(ids)] }
      return { selected: [...new Set([...state.selected, ...ids])] }
    })
  },

  clearSelection: () => set({ selected: [] }),

  updateTimeline: (mutate, options = {}) => {
    const state = get()
    const timeline = nextTimeline(state, mutate)
    if (!timeline) return

    let past = state.past
    let future = state.future
    let gestureDirty = state.gestureDirty
    let lastMerge = state.lastMerge

    if (options.history === false) {
      if (state.gestureBase && !state.gestureDirty) {
        past = [...state.past, state.gestureBase].slice(-HISTORY_LIMIT)
        future = []
        gestureDirty = true
      }
    } else {
      const now = Date.now()
      const merge =
        options.mergeKey !== undefined &&
        lastMerge?.key === options.mergeKey &&
        now - lastMerge.at < 900
      if (!merge) past = [...state.past, state.project!.timeline!].slice(-HISTORY_LIMIT)
      future = []
      lastMerge = options.mergeKey ? { key: options.mergeKey, at: now } : null
    }

    set({
      project: { ...state.project!, timeline },
      past,
      future,
      gestureDirty,
      lastMerge,
      revision: state.revision + 1,
    })
  },

  beginGesture: () => {
    const timeline = get().project?.timeline ?? null
    set({ gestureBase: timeline, gestureDirty: false })
  },

  endGesture: () => set({ gestureBase: null, gestureDirty: false }),

  applyEdits: (edits) => {
    get().updateTimeline((draft) => applyItemEdits(draft, edits), { history: false })
  },

  updateItem: (id, mutate, options) => {
    get().updateTimeline((draft) => {
      const ref = findItem(draft, id)
      if (!ref) return
      if (draft.trackState?.[ref.track.type]?.locked) return
      mutate(ref.item)
    }, options)
  },

  setTrackState: (key, patch) => {
    get().updateTimeline((draft) => {
      draft.trackState = { ...draft.trackState, [key]: { ...draft.trackState?.[key], ...patch } }
    })
  },

  updateAsset: (id, patch) => {
    const state = get()
    if (!state.project) return
    const assets = state.project.assets.map((asset) =>
      asset.id === id ? { ...asset, ...patch, credit: patch.credit ?? asset.credit } : asset,
    )
    set({ project: { ...state.project, assets }, revision: state.revision + 1 })
  },

  setStyleOverrides: (patch) => {
    const state = get()
    if (!state.project) return
    set({
      project: {
        ...state.project,
        styleOverrides: { ...state.project.styleOverrides, ...patch },
        updatedAt: Date.now(),
      },
      revision: state.revision + 1,
    })
  },

  splitSelected: () => {
    const state = get()
    if (!state.project?.timeline) return 0
    let count = 0
    get().updateTimeline((draft) => {
      count = splitAtPlayhead(draft, state.selected, state.playhead)
    })
    return count
  },

  deleteSelected: (ripple) => {
    const state = get()
    if (!state.project?.timeline || state.selected.length === 0) return 0
    let count = 0
    get().updateTimeline((draft) => {
      count = deleteItems(draft, state.selected, ripple)
    })
    if (count > 0) set({ selected: [] })
    return count
  },

  duplicateSelected: () => {
    const state = get()
    if (!state.project?.timeline || state.selected.length === 0) return 0
    let count = 0
    get().updateTimeline((draft) => {
      count = duplicateItems(draft, state.selected)
    })
    return count
  },

  copySelected: () => {
    const state = get()
    const timeline = state.project?.timeline
    if (!timeline) return 0
    const refs = state.selected
      .map((id) => findItem(timeline, id))
      .filter((ref): ref is NonNullable<typeof ref> => Boolean(ref))
    const clipboard = selectionClipboard(refs)
    set({ clipboard })
    return clipboard.length
  },

  pasteClipboard: () => {
    const state = get()
    if (!state.project?.timeline || state.clipboard.length === 0) return 0
    let count = 0
    get().updateTimeline((draft) => {
      count = pasteItems(draft, state.clipboard, state.playhead)
    })
    return count
  },

  editCaption: (id, text) => {
    let changed = false
    get().updateTimeline(
      (draft) => {
        changed = editCaptionText(draft, id, text)
      },
      { mergeKey: `caption:${id}` },
    )
    return changed
  },

  splitCaption: (id) => {
    let changed = false
    get().updateTimeline((draft) => {
      changed = splitCaptionGroup(draft, id)
    })
    return changed
  },

  mergeCaption: (id) => {
    let changed = false
    get().updateTimeline((draft) => {
      changed = mergeCaptionGroup(draft, id)
    })
    return changed
  },

  undo: () => {
    const state = get()
    if (!state.project?.timeline || state.past.length === 0) return
    const previous = state.past[state.past.length - 1]!
    set({
      project: { ...state.project, timeline: previous },
      past: state.past.slice(0, -1),
      future: [state.project.timeline, ...state.future].slice(0, HISTORY_LIMIT),
      selected: [],
      lastMerge: null,
      revision: state.revision + 1,
    })
  },

  redo: () => {
    const state = get()
    if (!state.project?.timeline || state.future.length === 0) return
    const next = state.future[0]!
    set({
      project: { ...state.project, timeline: next },
      past: [...state.past, state.project.timeline].slice(-HISTORY_LIMIT),
      future: state.future.slice(1),
      selected: [],
      lastMerge: null,
      revision: state.revision + 1,
    })
  },
}))
