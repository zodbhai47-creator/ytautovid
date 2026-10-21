import { resolveProvider } from './_keys.js'
import { dimensionFit, type FootageCandidate, type FootageSource, type SourceResult } from './_footage-types.js'
import { searchFlickr } from './_footage-flickr.js'
import { searchPexels, searchPixabay } from './_footage-keyed.js'
import { searchArchive, searchLoc, searchNasa, searchOpenverse, searchWikimedia } from './_footage-open.js'

export interface FootageSearchResult {
  candidates: FootageCandidate[]
  sources: { id: string; count: number; error?: string }[]
}

interface Task {
  id: FootageSource
  run: () => Promise<SourceResult>
}

/** Every provider gets its own hard 8s budget, even if it runs several queries. */
const SOURCE_TIMEOUT_MS = 8_000

function withTimeout<T>(promise: Promise<T>, id: FootageSource): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${id} timed out after ${SOURCE_TIMEOUT_MS / 1000}s.`))
    }, SOURCE_TIMEOUT_MS)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

function dedupe(candidates: FootageCandidate[]): FootageCandidate[] {
  const seen = new Set<string>()
  return candidates.filter((candidate) => {
    const key = candidate.url.replace(/[?#].*$/, '')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function fitOrder(left: FootageCandidate, right: FootageCandidate, aspect: string): number {
  const fit = dimensionFit(right.width, right.height, aspect) - dimensionFit(left.width, left.height, aspect)
  return Math.abs(fit) > 0.01 ? fit : left.source.localeCompare(right.source)
}

/**
 * Searches every configured source for the beat's three queries. Keyless
 * collections keep working with no setup; keyed stock sources join in as soon
 * as their keys exist. One dead source never sinks the beat.
 */
export async function searchFootage(
  rawQueries: string[],
  aspect: string,
  overrides: Record<string, string>,
): Promise<FootageSearchResult> {
  const queries = rawQueries.map((query) => query.trim().slice(0, 140)).filter(Boolean).slice(0, 3)
  if (queries.length === 0) return { candidates: [], sources: [] }

  const pexels = resolveProvider('pexels', overrides)
  const pixabay = resolveProvider('pixabay', overrides)
  const flickr = resolveProvider('flickr', overrides)
  const nasa = resolveProvider('nasa', overrides)

  const tasks: Task[] = [
    { id: 'pexels', run: () => searchPexels(pexels, queries, aspect) },
    { id: 'pixabay', run: () => searchPixabay(pixabay, queries, aspect) },
    { id: 'nasa', run: () => searchNasa(queries, nasa.key ?? undefined, nasa.baseUrl) },
    { id: 'wikimedia', run: () => searchWikimedia(queries) },
    { id: 'openverse', run: () => searchOpenverse(queries) },
    { id: 'flickr', run: () => searchFlickr(flickr, queries) },
    { id: 'loc', run: () => searchLoc(queries) },
    { id: 'archive', run: () => searchArchive(queries) },
  ]

  const settled = await Promise.allSettled(
    tasks.map((task) => withTimeout(task.run(), task.id)),
  )
  const all: FootageCandidate[] = []
  const sources: FootageSearchResult['sources'] = []

  settled.forEach((result, index) => {
    const task = tasks[index]
    if (!task) return
    if (result.status === 'rejected') {
      sources.push({
        id: task.id,
        count: 0,
        error: result.reason instanceof Error ? result.reason.message.slice(0, 180) : 'Source failed.',
      })
      return
    }
    sources.push({ id: task.id, count: result.value.candidates.length, error: result.value.error })
    all.push(...result.value.candidates)
  })

  const ranked = dedupe(all)
    .filter((candidate) => {
      if (candidate.kind === 'video' && (candidate.duration ?? 0) < 1.2) return false
      return Boolean(candidate.url && candidate.thumbUrl && candidate.pageUrl)
    })
    .sort((left, right) => {
      if (left.queryRank !== right.queryRank) return left.queryRank - right.queryRank
      if (left.kind !== right.kind) return left.kind === 'video' ? -1 : 1
      return fitOrder(left, right, aspect)
    })

  // Keep every one of the beat's three queries represented. A single query
  // must not consume the entire response, otherwise vision can never compare
  // the alternate searches the director produced.
  const queryRanks = [...new Set(ranked.map((candidate) => candidate.queryRank))].sort(
    (left, right) => left - right,
  )
  const quota = Math.max(1, Math.ceil(24 / Math.max(1, queryRanks.length)))
  const selected: FootageCandidate[] = []
  const selectedSet = new Set<FootageCandidate>()

  for (const rank of queryRanks) {
    const perSource = new Map<FootageSource, number>()
    let count = 0
    for (const candidate of ranked) {
      if (candidate.queryRank !== rank || count >= quota) continue
      const used = perSource.get(candidate.source) ?? 0
      if (used >= 3) continue
      perSource.set(candidate.source, used + 1)
      selected.push(candidate)
      selectedSet.add(candidate)
      count += 1
      if (selected.length >= 24) break
    }
    if (selected.length >= 24) break
  }

  if (selected.length < 24) {
    for (const candidate of ranked) {
      if (selectedSet.has(candidate)) continue
      selected.push(candidate)
      selectedSet.add(candidate)
      if (selected.length >= 24) break
    }
  }

  return { candidates: selected, sources }
}
