import type { Project } from '@/types/timeline'
import type { BeatPlan, BeatSearch, BeatVerify, CandidateScore, DirectorPlan, SearchData, VerifyData } from '@/types/generation'
import { attemptSummary, callAi } from '@/lib/aiClient'
import { visionCascade } from '@/lib/cascade'
import { VisionScoresSchema } from '@/lib/schemas'

const SYSTEM = `You are a ruthless visual fact-checker for a video editor. You score how well a stock thumbnail matches the exact spoken sentence it will cover. You ignore resolution and beauty; you only judge whether the image shows the thing being said. You always answer with JSON only.`

function buildPrompt(beat: BeatSearch, narration: string): string {
  const list = beat.candidates
    .map((candidate, index) => `Image ${index + 1}: ${candidate.source} — "${candidate.title}" (${candidate.kind})`)
    .join('\n')
  return `Spoken sentence:
"${narration}"

Rate each image from 0 to 10 for how directly it shows the spoken subject. 0 = unrelated, 10 = exactly the thing being described. Reward concrete, literal matches and punish generic filler that communicates nothing.

${list}

Return JSON only:
{"scores":[{"image":1,"score":0,"reason":"short reason"}]}`
}

function pickCandidates(beat: BeatSearch): BeatSearch['candidates'] {
  const seen = new Set<string>()
  const picked: BeatSearch['candidates'] = []
  for (const candidate of beat.candidates) {
    const key = candidate.thumbUrl.replace(/[?#].*$/, '')
    if (seen.has(key)) continue
    seen.add(key)
    picked.push(candidate)
    if (picked.length === 6) break
  }
  return picked
}

async function verifyBeat(
  beat: BeatSearch,
  narration: string,
): Promise<{ verify: BeatVerify; provider?: string; model?: string }> {
  const candidates = pickCandidates(beat)
  if (candidates.length === 0) {
    return { verify: { beatId: beat.beatId, scores: [], error: 'No candidates to verify.' } }
  }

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
    return {
      verify: {
        beatId: beat.beatId,
        scores: [],
        error: `${result.error}${result.attempts.length ? ` (${attemptSummary(result.attempts)})` : ''}`,
      },
    }
  }

  const parsed = VisionScoresSchema.safeParse(result.json)
  if (!parsed.success) {
    return { verify: { beatId: beat.beatId, scores: [], error: 'Vision model returned invalid scores.' } }
  }

  const scores: CandidateScore[] = []
  for (const entry of parsed.data.scores) {
    const candidate = candidates[entry.image - 1]
    if (!candidate) continue
    scores.push({
      candidateId: candidate.id,
      score: Math.max(0, Math.min(10, entry.score)),
      reason: (entry.reason || '').slice(0, 200),
    })
  }

  const ranked = [...scores].sort((left, right) => right.score - left.score)
  const winner = ranked.find((entry) => entry.score >= 6)
  return {
    verify: { beatId: beat.beatId, scores, winnerId: winner?.candidateId },
    provider: result.provider,
    model: result.model,
  }
}

/** Vision-checks the top six thumbnails per beat and keeps only scores of 6+. */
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
  if (verified === 0) {
    const reason = results.find((beat) => beat.error)?.error
    throw new Error(
      reason ?? 'No shot scored 6 or higher. Add a vision-capable key (Gemini or Anthropic) in Settings.',
    )
  }

  return {
    project: { ...project, updatedAt: Date.now() },
    data: { beats: results, provider, model, verified },
  }
}
