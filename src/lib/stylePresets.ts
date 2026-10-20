import type { Aspect } from '@/types/timeline'

export interface StylePresetSummary {
  id: string
  name: string
  aspect: Aspect
}

/**
 * The built-in presets shown in Style Studio. Phase 10 replaces this with the
 * editable style store; until then the ids are stable so projects can point at
 * a preset without depending on display copy.
 */
export const BUILT_IN_STYLES: StylePresetSummary[] = [
  { id: 'documentary-clean', name: 'Documentary Clean', aspect: '16:9' },
  { id: 'history-archive', name: 'History Archive', aspect: '16:9' },
  { id: 'youtube-explainer', name: 'YouTube Explainer', aspect: '16:9' },
  { id: 'fast-shorts', name: 'Fast Shorts', aspect: '9:16' },
  { id: 'podcast-clips', name: 'Podcast Clips', aspect: '9:16' },
  { id: 'cinematic-story', name: 'Cinematic Story', aspect: '16:9' },
  { id: 'business-finance', name: 'Business / Finance', aspect: '16:9' },
  { id: 'minimal', name: 'Minimal', aspect: '16:9' },
]

export function styleSummary(id: string): StylePresetSummary {
  return BUILT_IN_STYLES.find((style) => style.id === id) ?? BUILT_IN_STYLES[0]!
}
