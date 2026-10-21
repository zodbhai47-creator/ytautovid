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

function dedupe(candidates: FootageCandidate[]): FootageCandidate[] {
  const seen = new Set<string>()
  return candidates.filter((candidate) => {
    const key = candidate.url.replace(/[?#].*$/, '')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function sourceOrder(candidate: FootageCandidate): number {
  return ['pexels', 'pixabay', 'nasa', 'wikimedia', 'openverse', 'flickr', 'loc', 'archive'].indexOf(
    candidate.source,
  )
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
    { id: 'nasa', run: () => searchNasa(queries, nasa.key ?? undefined) },
    { id: 'wikimedia', run: () => searchWikimedia(queries) },
    { id: 'openverse', run: () => searchOpenverse(queries) },
    { id: 'flickr', run: () => searchFlickr(flickr, queries) },
    { id: 'loc', run: () => searchLoc(queries) },
    { id: 'archive', run: () => searchArchive(queries) },
  ]

  const settled = await Promise.allSettled(tasks.map((task) => task.run()))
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
      const fit = dimensionFit(right.width, right.height, aspect) - dimensionFit(left.width, left.height, aspect)
      if (Math.abs(fit) > 0.01) return fit
      return sourceOrder(left) - sourceOrder(right)
    })

  // Keep the result varied: at most three from any one source before widening.
  const perSource = new Map<FootageSource, number>()
  const selected: FootageCandidate[] = []
  for (const candidate of ranked) {
    const used = perSource.get(candidate.source) ?? 0
    if (used >= 3) continue
    perSource.set(candidate.source, used + 1)
    selected.push(candidate)
    if (selected.length >= 24) break
  }

  if (selected.length < 24) {
    for (const candidate of ranked) {
      if (selected.includes(candidate)) continue
      selected.push(candidate)
      if (selected.length >= 24) break
    }
  }

  return { candidates: selected, sources }
}
