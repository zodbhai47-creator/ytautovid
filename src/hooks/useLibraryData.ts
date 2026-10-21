import { useCallback, useEffect, useState } from 'react'
import type { Project } from '@/types/timeline'
import { listProjects, storageErrorMessage } from '@/lib/db'
import { collectExports, type LibraryExport } from '@/lib/libraryExports'
import { libraryStorage, type LibraryStorage } from '@/lib/libraryStats'

export interface LibraryDataState {
  /** null only while the first read is in flight. */
  projects: Project[] | null
  exports: LibraryExport[] | null
  storage: LibraryStorage | null
  error: string | null
  refresh: () => void
}

/** One reader for projects, flattened exports and the real storage breakdown. */
export function useLibraryData(): LibraryDataState {
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [exports, setExports] = useState<LibraryExport[] | null>(null)
  const [storage, setStorage] = useState<LibraryStorage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState(0)

  const refresh = useCallback(() => setToken((value) => value + 1), [])

  useEffect(() => {
    let alive = true
    listProjects()
      .then(async (next) => {
        let stats: LibraryStorage | null = null
        let statsError: string | null = null
        try {
          stats = await libraryStorage(next)
        } catch (cause) {
          statsError = storageErrorMessage(cause)
        }
        if (!alive) return
        setProjects(next)
        setExports(collectExports(next, stats?.exportSizes))
        setStorage(stats)
        setError(statsError)
      })
      .catch((cause: unknown) => {
        if (!alive) return
        setProjects([])
        setExports([])
        setStorage(null)
        setError(storageErrorMessage(cause))
      })
    return () => {
      alive = false
    }
  }, [token])

  useEffect(() => {
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

  return { projects, exports, storage, error, refresh }
}
