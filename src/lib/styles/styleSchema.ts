import { z } from 'zod'
import type { EditStyle } from '@/types/style'

export const ASPECTS = ['16:9', '9:16', '1:1', '4:5'] as const
export const GRADES = ['none', 'warm', 'cool', 'teal-orange', 'bw', 'vintage', 'punchy', 'matte'] as const
export const TRANSITIONS = [
  'cut',
  'fade',
  'dip-black',
  'dip-white',
  'slide-left',
  'slide-up',
  'whip',
  'zoom-through',
  'wipe',
  'blur',
] as const
export const GRAPHIC_TEMPLATES = [
  'lowerThird',
  'kineticTitle',
  'chapterTitle',
  'quoteCard',
  'statCounter',
  'bulletList',
  'timeline',
  'barCompare',
  'callout',
  'progressBar',
  'highlightBox',
  'splitScreen',
  'dateStamp',
  'sourceTag',
  'subscribeCta',
] as const
export const GRAPHICS_DENSITIES = ['low', 'medium', 'high'] as const

const CaptionBgSchema = z.object({
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  opacity: z.number().min(0).max(1),
  radius: z.number().min(0).max(80),
  padding: z.number().min(0).max(80),
})

const CaptionStyleSchema = z.object({
  font: z.string().min(1).max(80),
  weight: z.number().int().min(100).max(900),
  size: z.number().min(10).max(220),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  activeColor: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional().transform((value) => value ?? undefined),
  stroke: z.number().min(0).max(30),
  strokeColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  bg: CaptionBgSchema.nullable().optional().transform((value) => value ?? undefined),
  shadow: z.number().min(0).max(40).nullable().optional().transform((value) => value ?? undefined),
  posY: z.number().min(0).max(1),
  maxLines: z.union([z.literal(1), z.literal(2)]),
  maxChars: z.number().int().min(4).max(100),
  maxWords: z.number().int().min(1).max(20),
  case: z.enum(['normal', 'upper']),
  animation: z.enum(['none', 'fade']),
})

const LookSchema = z.object({
  grade: z.enum(GRADES),
  vignette: z.number().min(0).max(1),
  grain: z.number().min(0).max(1),
  letterbox: z.boolean(),
})

const MusicSchema = z
  .object({
    mood: z.string().max(120),
    gainDb: z.number().min(-60).max(12),
    duckDb: z.number().min(0).max(40),
  })
  .nullable()

const PacingSchema = z.object({
  avgBeat: z.number().min(0.8).max(20),
  maxBroll: z.number().min(0.8).max(20),
  silenceCut: z.number().min(0.05).max(5),
  removeFillers: z.boolean(),
})

const MotionSchema = z.object({
  punchIns: z.boolean(),
  punchInEvery: z.number().int().min(1).max(30),
  zoomDrift: z.boolean(),
  shake: z.boolean(),
  whip: z.boolean(),
})

export const EditStyleSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(80),
  builtIn: z.boolean(),
  aspect: z.enum(ASPECTS),
  pacing: PacingSchema,
  brollDensity: z.number().min(0).max(1),
  graphicsDensity: z.enum(GRAPHICS_DENSITIES),
  enabledGraphics: z.array(z.enum(GRAPHIC_TEMPLATES)).min(1).max(GRAPHIC_TEMPLATES.length),
  maps: z.boolean(),
  motion: MotionSchema,
  transitions: z.array(z.enum(TRANSITIONS)).min(1).max(TRANSITIONS.length),
  captions: CaptionStyleSchema,
  look: LookSchema,
  music: MusicSchema,
  sfx: z.object({
    enabled: z.boolean(),
    pack: z.enum(['subtle', 'cinematic']),
  }),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  directorNotes: z.string().max(2000),
})

export const LearnedStyleSchema = EditStyleSchema.omit({ id: true, builtIn: true })

export type LearnedStyleData = z.infer<typeof LearnedStyleSchema>

export function parseEditStyle(value: unknown): EditStyle | null {
  const parsed = EditStyleSchema.safeParse(value)
  if (!parsed.success) return null
  return parsed.data as EditStyle
}

/** Import accepts a full export or a bare style object with no id/builtIn. */
export function parseImportedStyle(value: unknown): EditStyle | null {
  const full = parseEditStyle(value)
  if (full) return full
  const draft = LearnedStyleSchema.safeParse(value)
  if (!draft.success) return null
  return {
    ...(draft.data as Omit<EditStyle, 'id' | 'builtIn'>),
    id: 'imported-style',
    builtIn: false,
  }
}

export function importedStyleError(value: unknown): string {
  const result = EditStyleSchema.safeParse(value)
  if (result.success) return 'Invalid style file.'
  return result.error.issues
    .slice(0, 3)
    .map((issue) => `${issue.path.join('.') || 'style'}: ${issue.message}`)
    .join(' · ')
}
