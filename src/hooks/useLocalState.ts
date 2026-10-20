import { useCallback, useEffect, useState } from 'react'

function read<T>(key: string, initial: T, validate?: (value: unknown) => T | null): T {
  if (typeof window === 'undefined') return initial
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return initial
    const parsed: unknown = JSON.parse(raw)
    return (validate ? validate(parsed) : (parsed as T)) ?? initial
  } catch {
    return initial
  }
}

/**
 * JSON-backed state for local preferences (cascade order, vision model).
 * A failed read or write falls back to the in-memory value.
 */
export function useLocalState<T>(
  key: string,
  initial: T,
  validate?: (value: unknown) => T | null,
): {
  value: T
  setValue: (next: T | ((current: T) => T)) => void
  reset: () => void
} {
  const [value, setValue] = useState<T>(() => read(key, initial, validate))

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Quota or private mode — keep going with memory only.
    }
  }, [key, value])

  const reset = useCallback(() => setValue(initial), [initial])

  return { value, setValue, reset }
}
