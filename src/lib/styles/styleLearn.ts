import type { EditStyle } from '@/types/style'
import { attemptSummary, callAi, type AiResult } from '@/lib/aiClient'
import { visionCascade } from '@/lib/cascade'
import type { ReferenceStats } from './referenceTypes'
import { LearnedStyleSchema, type LearnedStyleData } from './styleSchema'

export interface LearnedStyle {
  style: EditStyle
  provider: string
  model: string
  repaired: boolean
}

const SYSTEM = `You are a senior video editor and style analyst. You study a contact sheet of eight frames plus objective measurements from a reference video, then translate the visual language into a reusable editing recipe. You never invent measurements. You always answer with a single valid JSON object and no markdown.`

function promptFor(stats: ReferenceStats, fileName: string, name: string): string {
  return `Analyze this reference video and write an AutoEdit Studio style.

Source file: ${fileName}
Measured facts:
- Duration: ${stats.duration}s, source ${stats.sourceAspect}, detected aspect ${stats.aspect}
- Cuts: ${stats.cutCount} in ${stats.duration}s = ${stats.cutsPerMinute} cuts/min
- Average measured shot length: ${stats.avgShotLength}s (sampled at ${stats.sampleFps} fps)
- Average RGB: ${stats.avgRgb.join(', ')}; colour temperature: ${stats.colorTemp}; letterbox: ${stats.letterbox ? `yes, ${stats.letterboxPercent}% of frame height` : 'no'}
- Cut sensitivity threshold: ${stats.threshold}

The attached contact sheet contains eight frames in reading order: frames 1–4 are the top row, frames 5–8 the bottom row. Inspect caption size, position, weight, case, background, active-word treatment and how densely overlays/motion appear.

Return JSON in exactly this shape. Use only the allowed enums:
{
  "name": "${name}",
  "aspect": "${stats.aspect}",
  "pacing": { "avgBeat": 3.2, "maxBroll": 4.0, "silenceCut": 0.4, "removeFillers": true },
  "brollDensity": 0.6,
  "graphicsDensity": "low" | "medium" | "high",
  "enabledGraphics": ["lowerThird", "kineticTitle"],
  "maps": false,
  "motion": { "punchIns": true, "punchInEvery": 4, "zoomDrift": true, "shake": false, "whip": false },
  "transitions": ["cut", "fade"],
  "captions": {
    "font": "Montserrat", "weight": 800, "size": 56, "color": "#ffffff",
    "activeColor": "#f5d0fe", "stroke": 5, "strokeColor": "#09090f",
    "bg": null, "shadow": 0.35, "posY": 0.8, "maxLines": 2,
    "maxChars": 42, "maxWords": 4, "case": "normal", "animation": "none"
  },
  "look": { "grade": "none" | "warm" | "cool" | "teal-orange" | "bw" | "vintage" | "punchy" | "matte", "vignette": 0.15, "grain": 0.04, "letterbox": false },
  "music": { "mood": "short description", "gainDb": -20, "duckDb": 12 },
  "sfx": { "enabled": false, "pack": "subtle" | "cinematic" },
  "accent": "#a855f7",
  "directorNotes": "One or two sentences for the AI director."
}

Rules:
- aspect must be exactly the detected aspect unless the letterboxed content clearly implies otherwise.
- pacing.avgBeat should be close to the measured average shot length, clamped to 1.2–8.
- Estimate caption size in px on a 1080p-equivalent output. Use weight 600–900.
- music may be null. directorNotes is required, max 300 characters.
- Allowed graphics: lowerThird, kineticTitle, chapterTitle, quoteCard, statCounter, bulletList, timeline, barCompare, callout, progressBar, highlightBox, splitScreen, dateStamp, sourceTag, subscribeCta.
- Allowed transitions: cut, fade, dip-black, dip-white, slide-left, slide-up, whip, zoom-through, wipe, blur.
- Allowed grades: none, warm, cool, teal-orange, bw, vintage, punchy, matte.
- Use the measured grade and letterbox as hard evidence, not a guess.`
}

function parsePayload(result: AiResult): unknown {
  if (!result.ok) return null
  if (result.json !== undefined && result.json !== null) return result.json
  const text = result.text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function issuesFor(payload: unknown): string {
  const parsed = LearnedStyleSchema.safeParse(payload)
  if (parsed.success) return ''
  return parsed.error.issues
    .slice(0, 4)
    .map((issue) => `${issue.path.join('.') || 'style'}: ${issue.message}`)
    .join('; ')
}

function toStyle(data: LearnedStyleData, name: string): EditStyle {
  return {
    ...(data as Omit<EditStyle, 'id' | 'builtIn'>),
    name: name.trim().slice(0, 80) || data.name,
    id: 'learned-reference',
    builtIn: false,
  }
}

/** Calls the vision cascade, validates with zod, and allows one repair retry. */
export async function learnStyleFromReference(
  stats: ReferenceStats,
  contactSheet: string,
  fileName: string,
): Promise<LearnedStyle> {
  const suggested = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
  const name = (suggested || 'Reference style').slice(0, 80)
  const basePrompt = promptFor(stats, fileName, name)
  const request = (prompt: string) =>
    callAi({
      system: SYSTEM,
      prompt,
      json: true,
      imageUrls: [contactSheet],
      cascade: visionCascade(),
      maxTokens: 3600,
      temperature: 0.2,
    })

  let result = await request(basePrompt)
  if (!result.ok) {
    throw new Error(
      `Vision analysis failed. ${result.error}${result.attempts.length ? ` (${attemptSummary(result.attempts)})` : ''}`,
    )
  }

  let payload = parsePayload(result)
  let parsed = LearnedStyleSchema.safeParse(payload)
  let repaired = false

  if (!parsed.success) {
    repaired = true
    const issue = issuesFor(payload)
    result = await request(
      `${basePrompt}\n\nYour previous answer was rejected by schema validation: ${issue}\nReturn a corrected JSON object only. Do not add commentary.`,
    )
    if (!result.ok) {
      throw new Error(
        `The vision model's style JSON was invalid and the repair retry failed. ${result.error}${result.attempts.length ? ` (${attemptSummary(result.attempts)})` : ''}`,
      )
    }
    payload = parsePayload(result)
    parsed = LearnedStyleSchema.safeParse(payload)
  }

  if (!parsed.success) {
    throw new Error(`The vision model did not return a valid EditStyle: ${issuesFor(payload)}`)
  }

  return {
    style: toStyle(parsed.data, name),
    provider: result.provider,
    model: result.model,
    repaired,
  }
}
