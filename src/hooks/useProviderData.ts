import { useEffect, useMemo, useState } from 'react'
import { ApiError } from '@/lib/api'
import { useOverrides } from '@/lib/keys'
import {
  fetchModels,
  fetchProviderSnapshot,
  type ModelInfo,
  type ProviderId,
  type ProviderSnapshot,
  type ProviderStatus,
} from '@/lib/providers'

export interface ProviderStatusState {
  byId: Partial<Record<ProviderId, ProviderStatus>>
  list: ProviderStatus[]
  allowHttpBaseUrls: boolean
  loading: boolean
  error: string | null
}

/**
 * Reads which providers the server can reach. Re-runs whenever the local
 * overrides change so a freshly saved key immediately flips to "override".
 */
export function useProviderStatuses(): ProviderStatusState {
  const overrides = useOverrides()
  const signature = JSON.stringify(overrides)
  const [snapshot, setSnapshot] = useState<ProviderSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)

    fetchProviderSnapshot()
      .then((next) => {
        if (!alive) return
        setSnapshot(next)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!alive) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'Could not reach /api/providers. Start the app with `npx vercel dev`.',
        )
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [signature])

  const list = useMemo(() => snapshot?.providers ?? [], [snapshot])

  const byId = useMemo(() => {
    const map: Partial<Record<ProviderId, ProviderStatus>> = {}
    for (const provider of list) map[provider.id] = provider
    return map
  }, [list])

  return {
    byId,
    list,
    allowHttpBaseUrls: snapshot?.allowHttpBaseUrls ?? false,
    loading,
    error,
  }
}

export interface ModelState {
  models: Partial<Record<ProviderId, ModelInfo[]>>
  errors: Partial<Record<ProviderId, string>>
  loading: boolean
}

const EMPTY_MODELS: Partial<Record<ProviderId, ModelInfo[]>> = {}
const EMPTY_ERRORS: Partial<Record<ProviderId, string>> = {}

/** Fetches `/api/models` for the given providers, keyed by provider id. */
export function useProviderModels(ids: ProviderId[]): ModelState {
  const overrides = useOverrides()
  const signature = JSON.stringify(overrides)
  const idKey = ids.join(',')
  const [models, setModels] = useState<Partial<Record<ProviderId, ModelInfo[]>>>(EMPTY_MODELS)
  const [errors, setErrors] = useState<Partial<Record<ProviderId, string>>>(EMPTY_ERRORS)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!idKey) return

    let alive = true
    setLoading(true)
    const wanted = idKey.split(',') as ProviderId[]

    Promise.all(wanted.map(async (id) => [id, await fetchModels(id)] as const))
      .then((results) => {
        if (!alive) return
        const nextModels: Partial<Record<ProviderId, ModelInfo[]>> = {}
        const nextErrors: Partial<Record<ProviderId, string>> = {}
        for (const [id, result] of results) {
          if (result.ok) nextModels[id] = result.models
          else if (result.error) nextErrors[id] = result.error
        }
        setModels(nextModels)
        setErrors(nextErrors)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [idKey, signature])

  return { models: idKey ? models : EMPTY_MODELS, errors: idKey ? errors : EMPTY_ERRORS, loading }
}
