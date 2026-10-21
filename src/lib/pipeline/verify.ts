import type { Project } from '@/types/timeline'
import type { BeatPlan, BeatSearch, BeatVerify, CandidateScore, DirectorPlan, SearchData, VerifyData } from '@/types/generation'
import { attemptSummary, callAi } from '@/lib/aiClient'
import { visionCascade } from '@/lib/cascade'
import { VisionScoresSchema } from '@/lib/schemas'

export const VERIFY_THRESHOLD = 0.75

const SYSTEM = `You are a ruthless visual fact-checker for a video editor. You score how well a stock thumbnail matches the exact spoken sentence it will cover. You ignore resolution and beauty; you only judge whether the image shows the thing being said. You always answer with JSON only.`

function buildPrompt(beat: BeatSearch, narration: string): string {
  const list = beat.candidates
    .map((candidate, index) => `Image ${index + 1}: ${candidate.source} — "${candidate.title}" (${candidate.kind})`)
    .join('\n')
  return `Spoken sentence:
"${narration}"

Rate each image from 0.00 to 1.00 for how directly it shows the exact spoken subject. 0 = unrelated, 1 = exactly the thing being described. Reward literal, concrete matches and punish generic filler that communicates nothing. A score of 0.75 or higher means the shot can safely play over this sentence.

${list}

Return JSON only:
{"scores":[{"image":1,"score":0.0,"reason":"short reason"}]}`
}

/**
 * The user requirement is top six thumbnails per query. We keep a shared
 * thumbnail set so a duplicate result from a later query is not scored twice.
 */
function pickCandidates(
  beat: BeatSearch,
  queryRank: number,
  seen: Set<string>,
): BeatSearch['candidates'] {
  const picked: BeatSearch['candidates'] = []
  for (const candidate of beat.candidates) {
    if (candidate.queryRank !== queryRank) continue
    const key = candidate.thumbUrl.replace(/[?#].*$/, '')
    if (seen.has(key)) continue
    seen.add(key)
    picked.push(candidate)
    if (picked.length === 6) break
  }
  return picked
}

/** Keeps old 0–10 cached scores usable while all new writes are 0–1. */
export function normalizeScore(score: number): number {
  if (!Number.isFinite(score)) return 0
  const value = score > 1 ? score / 10 : score
  return Math.max(0, Math.min(1, value))
}

async function verifyBeat(
  beat: BeatSearch,
  narration: string,
): Promise<{ verify: BeatVerify; provider?: string; model?: string }> {
  const ranks = [...new Set(beat.candidates.map((candidate) => candidate.queryRank))].sort(
    (left, right) => left - right,
  )
  const seen = new Set<string>()
  const allScores: CandidateScore[] = []
  let provider: string | undefined
  let model: string | undefined
  let lastError = 'No candidates to verify.'

  // Query 1 is the hero search. If it cannot clear 0.75, try query 2 and then
  // query 3 instead of silently accepting an unrelated shot from query 1.
  for (const rank of ranks) {
    const candidates = pickCandidates(beat, rank, seen)
    if (candidates.length === 0) continue

    const result = await callAi({
      system: SYSTEM,
      prompt: buildPrompt({ ...beat, candidates }, narration),
      json: true,
      imageUrls: candidates.map((candidate) => candidate.thumbUrl),
      cascade: visionCascade(),
      maxTokens: 900,
      temperature: 0,
    })

    if (!result.ok) {
      lastError = `${result.error}${result.attempts.length ? ` (${attemptSummary(result.attempts)})` : ''}`
      continue
    }

    const parsed = VisionScoresSchema.safeParse(result.json)
    if (!parsed.success) {
      lastError = 'Vision model returned invalid scores.'
      continue
    }

    provider = provider ?? result.provider
    model = model ?? result.model
    const scores: CandidateScore[] = []
    for (const entry of parsed.data.scores) {
      const candidate = candidates[entry.image - 1]
      if (!candidate) continue
      scores.push({
        candidateId: candidate.id,
        score: normalizeScore(entry.score),
        reason: (entry.reason || '').slice(0, 200),
      })
    }
    allScores.push(...scores)

    const winner = [...scores].sort((left, right) => right.score - left.score)[0]
    if (winner && winner.score >= VERIFY_THRESHOLD) {
      return {
        verify: {
          beatId: beat.beatId,
          scores: allScores,
          winnerId: winner.candidateId,
          fallbackId: winner.candidateId,
        },
        provider,
        model,
      }
    }
    lastError = 'No candidate reached the 0.75 match threshold.'
  }

  const ranked = [...allScores].sort((left, right) => right.score - left.score)
  const winner = ranked.find((entry) => entry.score >= VERIFY_THRESHOLD)
  const fallback = ranked[0]
  return {
    verify: {
      beatId: beat.beatId,
      scores: allScores,
      winnerId: winner?.candidateId,
      fallbackId: winner?.candidateId ?? fallback?.candidateId,
      error: allScores.length === 0 ? lastError : undefined,
    },
    provider,
    model,
  }
}

/**
 * Vision-checks the top six thumbnails per beat. A 0.75 score is the bar for
 * "verified"; when nothing clears it the best unverified shot is still returned
 * as a fallback so assembly never leaves a black hole in the edit.
 */
export async function verifyPlan(
  project: Project,
  plan: DirectorPlan,
  search: SearchData,
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: VerifyData }> {
  const narrations = new Map<string, string>(plan.beats.map((beat: BeatPlan) => [beat.id, beat.narration]))
  const results: BeatVerify[] = search.beats.map((beat) => ({ beatId: beat.beatId, scores: [] }))
  let provider: string | undefined
  let model: string | undefined
  let done = 0
  let cursor = 0

  const worker = async () => {
    while (cursor < search.beats.length) {
      const index = cursor
      cursor += 1
      const beat = search.beats[index]!
      try {
        const outcome = await verifyBeat(beat, narrations.get(beat.beatId) ?? beat.queries.join(' '))
        results[index] = outcome.verify
        provider = provider ?? outcome.provider
        model = model ?? outcome.model
      } catch (error) {
        results[index] = {
          beatId: beat.beatId,
          scores: [],
          error: error instanceof Error ? error.message.slice(0, 200) : 'Vision verification failed.',
        }
      }
      done += 1
      onProgress(`Vision verify · beat ${done}/${search.beats.length}`)
    }
  }

  await Promise.all([worker(), worker()])

  const verified = results.filter((beat) => beat.winnerId).length
  const fallback = results.filter((beat) => !beat.winnerId && beat.fallbackId).length
  onProgress(`Vision verify · ${verified} verified · ${fallback} low-confidence fallback`)

  return {
    project: { ...project, updatedAt: Date.now() },
    data: { beats: results, provider, model, verified },
  }
}
