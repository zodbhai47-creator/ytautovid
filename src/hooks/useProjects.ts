import { useCallback, useEffect, useState } from 'react'
import type { Project } from '@/types/timeline'
import { listProjects, storageErrorMessage, storageEstimate } from '@/lib/db'

export interface ProjectListState {
  /** null while the first read is in flight. */
  projects: Project[] | null
  error: string | null
  refresh: () => void
}

export function useProjects(): ProjectListState {
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState(0)

  const refresh = useCallback(() => setToken((value) => value + 1), [])

  useEffect(() => {
    let alive = true
    listProjects()
      .then((next) => {
        if (!alive) return
        setProjects(next)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!alive) return
        setProjects([])
        setError(storageErrorMessage(cause))
      })
    return () => {
      alive = false
    }
  }, [token])

  return { projects, error, refresh }
}

export interface StorageState {
  usage: number
  quota: number
  refresh: () => void
}

export function useStorageEstimate(): StorageState {
  const [estimate, setEstimate] = useState({ usage: 0, quota: 0 })

  const refresh = useCallback(() => {
    void storageEstimate().then(setEstimate)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { ...estimate, refresh }
}
