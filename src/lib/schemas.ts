import { z } from 'zod'

const BeatSchema = z.object({
  start: z.number().finite().min(0),
  end: z.number().finite().min(0),
  narration: z.string().min(1).max(1200),
  visual: z.string().max(400).optional().default(''),
  queries: z.array(z.string().min(1).max(180)).min(1).max(6),
  onScreenText: z.string().max(80).optional(),
  era: z.enum(['old', 'history', 'modern']).optional().default('modern'),
  sourceHints: z.array(z.string().max(40)).max(8).optional().default([]),
  important: z.boolean().optional().default(false),
})

export const DirectorPlanSchema = z.object({
  title: z.string().min(1).max(140),
  summary: z.string().max(1200).optional().default(''),
  hook: z.string().max(240).optional().default(''),
  beats: z.array(BeatSchema).min(1).max(24),
})

export type RawDirectorPlan = z.infer<typeof DirectorPlanSchema>

const ScoreSchema = z.object({
  image: z.number().int().min(1),
  score: z.number().min(0).max(1),
  reason: z.string().max(240).optional().default(''),
})

export const VisionScoresSchema = z.object({
  scores: z.array(ScoreSchema).min(1),
})

export type RawVisionScores = z.infer<typeof VisionScoresSchema>
