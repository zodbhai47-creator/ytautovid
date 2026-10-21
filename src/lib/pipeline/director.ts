import type { Project, Word } from '@/types/timeline'
import type { BeatPlan, CutsData, DirectorData, DirectorPlan } from '@/types/generation'
import { attemptSummary, callAi } from '@/lib/aiClient'
import { readCascade } from '@/lib/cascade'
import { DirectorPlanSchema, type RawDirectorPlan } from '@/lib/schemas'
import type { StyleConfig } from '@/lib/styleConfig'

const SYSTEM = `You are AutoEdit Studio's AI Director. You turn a spoken transcript into a beat-by-beat edit plan for a fast, cinematic video. You never invent narration, you always answer with JSON only, and every search query describes literal, filmable stock footage (no brands, celebrities, logos or on-screen text).`

function formatTranscript(words: Word[]): string {
  const lines: string[] = []
  let current: Word[] = []
  let last = 0

  const flush = () => {
    if (current.length === 0) return
    const text = current.map((word) => word.text).join(' ')
    lines.push(`[${current[0]!.start.toFixed(2)}–${current[current.length - 1]!.end.toFixed(2)}] ${text}`)
    current = []
  }

  for (const word of words) {
    if (current.length > 0 && word.start - last > 0.55) flush()
    current.push(word)
    last = word.end
    if (/[.!?]$/.test(word.text) && current.length >= 5) flush()
    if (current.length >= 28) flush()
  }
  flush()

  const text = lines.join('\n')
  return text.length > 18_000 ? text.slice(0, 18_000) : text
}

function buildPrompt(project: Project, cuts: CutsData, style: StyleConfig): string {
  const density = project.mode === 'voiceover' ? 0.8 : style.pacing.brollDensity
  const workflow =
    project.mode === 'voiceover'
      ? 'voiceover + stock footage (the narrator is heard, stock covers about 80% of the runtime)'
      : 'talking-head video (the speaker stays on camera between B-roll cutaways)'

  return `Direct the edit for this ${workflow}.

Timeline duration: ${cuts.duration.toFixed(2)}s
Aspect: ${style.aspect}
Style: ${style.name}
Target beat length: about ${style.pacing.avgBeat}s (video-first pacing, no beat longer than ${Math.ceil(style.pacing.avgBeat * 2)}s)
Footage density: ${Math.round(density * 100)}% of the runtime should be covered by stock footage.
Camera language: ${style.motion.punchIns ? 'punch-ins, ' : ''}${style.motion.zoomDrift ? 'slow zoom drift, ' : ''}${style.motion.shake ? 'occasional shake, ' : ''}${style.motion.whip ? 'whip transitions' : 'clean transitions'}
Preferred transitions: ${style.transitions.join(', ')}
Director notes: ${style.directorNotes || 'no additional notes'}

Transcript with timeline timestamps:
${formatTranscript(cuts.words)}

Rules:
1. Split the transcript into sequential beats. Each beat's narration MUST be an exact contiguous quote from the transcript and the beats must not overlap.
2. Give every beat exactly 3 search queries, strongest visual first. Each query MUST be 2–5 literal words (for example "New York skyline night", "vintage newspaper printing", "astronaut walking moon"). Query 1 is the hero shot for the beat; the opening beat's query 1 must be the most striking, instantly readable visual in the whole video.
3. Queries describe what the camera sees, not what is said: subject, setting, action, shot size, lighting. Prefer concrete nouns. No brand names, celebrities, logos, captions or watermarks.
4. For every beat add "era": "old" for historical/archive subjects, "history" for dated events, otherwise "modern". Add "sourceHints": up to 3 of ["wikimedia","archive","loc","nasa","openverse","flickr","pexels","pixabay"] that best fit the subject. Add "important": true only for hero beats that deserve a longer 5–6s shot.
5. Keep onScreenText under 42 characters and optional. Use "" when no text is needed.
6. Beats should cover the whole transcript without gaps.

Return JSON only, in this exact shape:
{"title":"short video title","summary":"one sentence","hook":"what makes the first 3 seconds work","beats":[{"start":0,"end":4.2,"narration":"exact quote","visual":"what the footage shows","queries":["strongest hero visual","second visual","third visual"],"onScreenText":"optional","era":"modern","sourceHints":["pexels"],"important":false}]}`
}

function cleanQuery(value: string): string {
  return value
    .replace(/[\u0000-\u001f"]/g, ' ')
    .replace(/[^\p{L}\p{N}\s'’-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Stock searches work best with a literal 2–5 word phrase. */
function literalQuery(value: string, fallback: string): string {
  let words = cleanQuery(value).split(' ').filter(Boolean)
  if (words.length < 2) {
    words = [...words, ...cleanQuery(fallback).split(' ').filter(Boolean)]
  }
  if (words.length < 2) words = ['cinematic', 'b-roll']
  return words.slice(0, 5).join(' ')
}

function sanitizeHints(values: string[]): string[] {
  const allowed = new Set(['wikimedia', 'archive', 'loc', 'nasa', 'openverse', 'flickr', 'pexels', 'pixabay'])
  return [...new Set(values.map((value) => value.trim().toLowerCase()))].filter((value) => allowed.has(value)).slice(0, 3)
}

function fallbackQueries(raw: RawDirectorPlan['beats'][number], narration: string): [string, string, string] {
  const candidates = [...raw.queries, raw.visual, narration]
    .map((query) => literalQuery(query, narration))
    .filter((query) => query.length > 2)
  const unique: string[] = []
  for (const candidate of candidates) {
    if (!unique.includes(candidate)) unique.push(candidate)
    if (unique.length === 3) break
  }
  const gentle = ['cinematic establishing shot', 'slow motion detail', 'wide atmospheric shot']
  for (const candidate of gentle) {
    if (unique.length === 3) break
    if (!unique.includes(candidate)) unique.push(candidate)
  }
  return [unique[0]!, unique[1]!, unique[2]!]
}

function snapBeats(raw: RawDirectorPlan, words: Word[], duration: number): BeatPlan[] {
  const beats: BeatPlan[] = []
  let previousEnd = 0
  let previousIndex = -1

  for (const beat of [...raw.beats].sort((left, right) => left.start - right.start)) {
    let startIndex = words.findIndex((word) => word.end >= beat.start - 0.7)
    if (startIndex === -1) startIndex = previousIndex + 1
    startIndex = Math.max(startIndex, previousIndex + 1)
    if (startIndex >= words.length) break

    let endIndex = startIndex
    for (let index = startIndex; index < words.length; index += 1) {
      if ((words[index]?.start ?? 0) <= beat.end + 0.75) endIndex = index
      else break
    }
    endIndex = Math.max(startIndex, endIndex)

    const slice = words.slice(startIndex, endIndex + 1)
    if (slice.length === 0) continue
    const narration = slice.map((word) => word.text).join(' ')

    let start = Math.max(previousEnd, (slice[0]?.start ?? 0) - 0.08)
    if (beats.length === 0 && start < 0.4) start = 0
    let end = Math.min(duration, (slice[slice.length - 1]?.end ?? start) + 0.16)
    if (end - start < 0.8) end = Math.min(duration, start + 1)
    if (end <= start) end = Math.min(duration, start + 0.8)

    beats.push({
      id: `beat-${beats.length + 1}`,
      start,
      end,
      narration,
      visual: (beat.visual || narration).slice(0, 400),
      queries: fallbackQueries(beat, narration),
      onScreenText: beat.onScreenText?.trim() ? beat.onScreenText.trim().slice(0, 42) : undefined,
      era: beat.era ?? 'modern',
      sourceHints: sanitizeHints(beat.sourceHints ?? []),
      important: beat.important === true,
    })
    previousEnd = end
    previousIndex = endIndex
    if (beats.length >= 24) break
  }

  return beats
}

/** Asks the model cascade for the edit plan and snaps it to real transcript words. */
export async function directPlan(
  project: Project,
  cuts: CutsData,
  style: StyleConfig,
  onProgress: (label: string) => void,
): Promise<{ project: Project; data: DirectorData }> {
  onProgress('Consulting the AI director')
  const result = await callAi({
    system: SYSTEM,
    prompt: buildPrompt(project, cuts, style),
    json: true,
    cascade: readCascade(),
    maxTokens: 3500,
    temperature: 0.5,
  })

  if (!result.ok) {
    throw new Error(`AI director failed. ${result.error}${result.attempts.length ? ` (${attemptSummary(result.attempts)})` : ''}`)
  }

  const parsed = DirectorPlanSchema.safeParse(result.json)
  if (!parsed.success) {
    throw new Error(`AI director returned ${result.provider}/${result.model} but the plan was not valid JSON.`)
  }

  const beats = snapBeats(parsed.data, cuts.words, cuts.duration)
  if (beats.length === 0) throw new Error('AI director produced no beats that match the transcript.')

  const plan: DirectorPlan = {
    title: parsed.data.title.slice(0, 140),
    summary: (parsed.data.summary || '').slice(0, 1200),
    hook: (parsed.data.hook || '').slice(0, 240),
    beats,
  }

  onProgress(`${beats.length} beats planned`)
  return {
    project: { ...project, updatedAt: Date.now() },
    data: { plan, provider: result.provider, model: result.model },
  }
}
