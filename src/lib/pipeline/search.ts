import type { Aspect, Project } from '@/types/timeline'
import type { BeatPlan, BeatSearch, FootageCandidate, SearchData } from '@/types/generation'
import { api } from '@/lib/api'

interface FootageResponse {
  ok: boolean
  candidates?: FootageCandidate[]
  sources?: { id: string; count: number; error?: string }[]
  error?: string
}

function cleanCandidate(candidate: FootageCandidate): FootageCandidate {
  return {
    ...candidate,
    title: candidate.title.slice(0, 140),
    author: candidate.author.slice(0, 80),
    license: candidate.license.slice(0, 80),
  }
}

/** Searches every stock/archive source for each beat's three queries. */
export async function searchPlan(
  project: Project,
  beats: BeatPlan[],
  aspect: Aspect,
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: SearchData }> {
  const results: BeatSearch[] = beats.map((beat) => ({
    beatId: beat.id,
    queries: [...beat.queries],
    candidates: [],
  }))
  const sources: SearchData['sources'] = []
  let done = 0
  let cursor = 0

  const worker = async () => {
    while (cursor < beats.length) {
      const index = cursor
      cursor += 1
      const beat = beats[index]!
      const target = results[index]!

      try {
        const response = await api<FootageResponse>('/api/footage', {
          method: 'POST',
          body: JSON.stringify({ queries: beat.queries, aspect }),
        })
        if (!response.ok) throw new Error(response.error ?? 'Footage search failed.')
        target.candidates = (response.candidates ?? []).slice(0, 24).map(cleanCandidate)
        if (sources.length === 0 && response.sources) sources.push(...response.sources)
      } catch (error) {
        target.error = error instanceof Error ? error.message.slice(0, 200) : 'Footage search failed.'
      }

      done += 1
      onProgress(`Footage search · beat ${done}/${beats.length}`)
    }
  }

  await Promise.all([worker(), worker()])

  const total = results.reduce((sum, beat) => sum + beat.candidates.length, 0)
  if (total === 0) {
    const reason = results.find((beat) => beat.error)?.error
    throw new Error(
      reason ??
        'No footage matched the plan. Add a Pexels or Pixabay key, or try a broader style.',
    )
  }

  return {
    project: { ...project, updatedAt: Date.now() },
    data: { aspect, beats: results, sources },
  }
}
