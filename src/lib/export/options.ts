import type { Timeline } from '@/types/timeline'

export type ExportFormat = 'mp4' | 'webm'
export type ExportQuality = 'high' | 'balanced' | 'compact'

export interface ExportSettings {
  format: ExportFormat
  quality: ExportQuality
  bitrateMbps: number
  audioBitrateKbps: number
}

export const QUALITY_OPTIONS: { value: ExportQuality; label: string; detail: string; factor: number }[] = [
  { value: 'high', label: 'High', detail: 'Best detail · larger file', factor: 0.2 },
  { value: 'balanced', label: 'Balanced', detail: 'Good quality · everyday export', factor: 0.1 },
  { value: 'compact', label: 'Compact', detail: 'Smaller file · fast upload', factor: 0.05 },
]

export function defaultBitrateMbps(timeline: Timeline, quality: ExportQuality): number {
  const preset = QUALITY_OPTIONS.find((option) => option.value === quality) ?? QUALITY_OPTIONS[1]!
  const pixelsPerSecond = timeline.width * timeline.height * timeline.fps
  const value = (pixelsPerSecond * preset.factor) / 1_000_000
  return Math.round(Math.max(2, Math.min(40, value)) * 2) / 2
}

export function estimatedBytes(timeline: Timeline, settings: ExportSettings): number {
  const totalMbps = settings.bitrateMbps + settings.audioBitrateKbps / 1000
  return Math.round((totalMbps * 1_000_000 * timeline.duration) / 8)
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const power = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / 1024 ** power
  return `${value >= 100 ? value.toFixed(0) : value.toFixed(1)} ${units[power]}`
}

export function fileBaseName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return `${slug || 'autoedit-project'}-${new Date().toISOString().slice(0, 10)}`
}
