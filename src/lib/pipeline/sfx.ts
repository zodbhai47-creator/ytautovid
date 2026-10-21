import { nanoid } from 'nanoid'
import type { AssetRef, Timeline, Track, VideoItem } from '@/types/timeline'
import type { StyleConfig } from '@/lib/styleConfig'

interface SfxDefinition {
  id: string
  title: string
  url: string
  duration: number
}

const PACKS: Record<StyleConfig['sfx']['pack'], SfxDefinition[]> = {
  subtle: [
    {
      id: 'soft-whoosh',
      title: 'Soft whoosh',
      url: '/sfx/soft-whoosh.wav',
      duration: 0.9,
    },
    {
      id: 'click',
      title: 'Tape click',
      url: '/sfx/click.wav',
      duration: 0.45,
    },
  ],
  cinematic: [
    {
      id: 'impact',
      title: 'Low impact',
      url: '/sfx/impact.wav',
      duration: 1.4,
    },
    {
      id: 'riser',
      title: 'Short riser',
      url: '/sfx/riser.wav',
      duration: 1.2,
    },
  ],
}

const MIN_GAP_SECONDS = 8
const GAIN_DB = -15

/**
 * Adds at most one CC0 sound effect every eight seconds on hard B-roll cuts.
 * The feature stays off unless the style explicitly enables it.
 */
export function buildSfx(
  broll: Track,
  style: StyleConfig,
  duration: number,
): { cues: Timeline['audio']['sfx']; assets: AssetRef[] } {
  if (!style.sfx.enabled || broll.items.length === 0) return { cues: [], assets: [] }

  const definitions = PACKS[style.sfx.pack] ?? PACKS.subtle
  const assets: AssetRef[] = []
  const assetIds = new Map<string, string>()
  const cues: Timeline['audio']['sfx'] = []

  const ensureAsset = (definition: SfxDefinition): string => {
    const existing = assetIds.get(definition.id)
    if (existing) return existing
    const id = `sfx-${definition.id}-${nanoid(6)}`
    assetIds.set(definition.id, id)
    assets.push({
      id,
      kind: 'audio',
      origin: 'bundled',
      url: definition.url,
      duration: definition.duration,
    })
    return id
  }

  const items: VideoItem[] = broll.items
    .filter((item): item is VideoItem => 'assetId' in item)
    .sort((left, right) => left.start - right.start)
  let previousAt = Number.NEGATIVE_INFINITY
  for (const item of items) {
    // The opening frame is not a cut; start the bed on the first transition.
    if (item.start <= 0.05 || item.start >= duration - 0.05) continue
    if (item.start - previousAt < MIN_GAP_SECONDS) continue
    const transition = item.transitionIn?.kind ?? 'cut'
    if (transition !== 'cut') continue
    const definition = definitions[cues.length % definitions.length]!
    cues.push({ id: `sfx-${cues.length + 1}`, assetId: ensureAsset(definition), at: item.start, gainDb: GAIN_DB })
    previousAt = item.start
  }

  return { cues, assets }
}
