import { useCallback, useEffect, useRef, useState } from 'react'
import { saveProject } from '@/lib/db'
import { useEditorStore } from '@/stores/editorStore'

export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error'

export interface AutosaveState {
  status: SaveStatus
  savedAt: number | null
  error: string | null
  saveNow: () => Promise<void>
}

/** Debounces timeline edits to IndexedDB and reports a visible save state. */
export function useEditorAutosave(): AutosaveState {
  const projectId = useEditorStore((state) => state.project?.id)
  const revision = useEditorStore((state) => state.revision)
  const [status, setStatus] = useState<SaveStatus>('saved')
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<number | null>(null)
  const alive = useRef(true)
  const saving = useRef(false)
  const pending = useRef(false)

  const saveNow = useCallback(async () => {
    const project = useEditorStore.getState().project
    if (!project) return
    if (saving.current) {
      pending.current = true
      return
    }
    saving.current = true
    setStatus('saving')
    setError(null)
    const updatedAt = Date.now()
    try {
      await saveProject({ ...project, updatedAt })
      if (!alive.current) return
      useEditorStore.getState().markSaved(updatedAt)
      setStatus('saved')
      setSavedAt(updatedAt)
    } catch (reason) {
      if (!alive.current) return
      setStatus('error')
      setError(reason instanceof Error ? reason.message : 'Autosave failed')
    } finally {
      saving.current = false
      if (pending.current) {
        pending.current = false
        void saveNow()
      }
    }
  }, [])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  useEffect(() => {
    if (!projectId || revision === 0) return
    setStatus('dirty')
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      timer.current = null
      void saveNow()
    }, 2000)
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [projectId, revision, saveNow])

  return { status, savedAt, error, saveNow }
}
