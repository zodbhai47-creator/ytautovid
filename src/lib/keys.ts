import { useSyncExternalStore } from 'react'

/**
 * Per-browser provider overrides. The brief requires keys to live in
 * localStorage and travel to our own API via the `x-ae-keys` header.
 *
 * Overrides are optional: a deployment can hold server-side keys instead, and
 * anything saved here shadows the server value until it is cleared.
 */
const STORAGE_KEY = 'ae.keys.v1'

export type Overrides = Record<string, string>

let snapshot: Overrides = load()
const listeners = new Set<() => void>()

function load(): Overrides {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}

    const values: Overrides = {}
    for (const [name, value] of Object.entries(parsed)) {
      if (typeof value === 'string' && value.trim()) values[name] = value.trim()
    }
    return values
  } catch {
    return {}
  }
}

function persist(next: Overrides): void {
  snapshot = next
  try {
    if (Object.keys(next).length === 0) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be full or blocked; the in-memory value still works this session.
  }
  listeners.forEach((listener) => listener())
}

export function getOverrides(): Overrides {
  return snapshot
}

export function setOverride(name: string, value: string): void {
  const next = { ...snapshot }
  const trimmed = value.trim()
  if (trimmed) next[name] = trimmed
  else delete next[name]
  persist(next)
}

export function clearOverride(name: string): void {
  if (!(name in snapshot)) return
  const next = { ...snapshot }
  delete next[name]
  persist(next)
}

export function clearOverrides(): void {
  persist({})
}

export function overrideHeader(): Record<string, string> {
  if (Object.keys(snapshot).length === 0) return {}
  return { 'x-ae-keys': JSON.stringify(snapshot) }
}

export function subscribeOverrides(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useOverrides(): Overrides {
  return useSyncExternalStore(subscribeOverrides, getOverrides, getOverrides)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    snapshot = load()
    listeners.forEach((listener) => listener())
  })
}
