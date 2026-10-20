import type { AssetRef, Credit, Project, Timeline } from '@/types/timeline'

const SOURCE_NAMES: Record<Credit['source'], string> = {
  pexels: 'Pexels',
  pixabay: 'Pixabay',
  wikimedia: 'Wikimedia Commons',
  nasa: 'NASA',
  archive: 'Internet Archive',
  loc: 'Library of Congress',
  openverse: 'Openverse',
  flickr: 'Flickr',
}

function usedAssetIds(timeline: Timeline): Set<string> {
  const ids = new Set<string>()
  for (const track of timeline.tracks) {
    if (track.type === 'main' || track.type === 'broll') {
      for (const item of track.items) ids.add(item.assetId)
    }
  }
  ids.add(timeline.audio.voice.assetId)
  if (timeline.audio.music) ids.add(timeline.audio.music.assetId)
  for (const sfx of timeline.audio.sfx) ids.add(sfx.assetId)
  return ids
}

function creditBlock(credit: Credit, index: number): string {
  const lines = [
    `${index + 1}. ${credit.title || 'Untitled'}`,
    `   Source: ${SOURCE_NAMES[credit.source]}`,
    `   Creator: ${credit.author || 'Unknown'}`,
    `   License: ${credit.license}`,
  ]
  if (credit.licenseUrl) lines.push(`   License URL: ${credit.licenseUrl}`)
  lines.push(`   Source page: ${credit.pageUrl}`)
  return lines.join('\n')
}

/** Plain-text attribution for every credited asset used by the timeline. */
export function buildCredits(
  project: Project,
  timeline: Timeline,
  format: 'mp4' | 'webm',
): string {
  const used = usedAssetIds(timeline)
  const credits: AssetRef[] = []
  const seen = new Set<string>()
  for (const asset of project.assets) {
    if (!used.has(asset.id) || !asset.credit) continue
    const key = asset.credit.pageUrl || `${asset.credit.source}:${asset.credit.title}`
    if (seen.has(key)) continue
    seen.add(key)
    credits.push(asset)
  }

  const header = [
    'AUTOEDIT STUDIO — MEDIA CREDITS',
    '',
    `Project: ${project.name}`,
    `Exported: ${new Date().toISOString().slice(0, 10)}`,
    `Format: ${format.toUpperCase()}`,
    `Duration: ${timeline.duration.toFixed(2)} seconds`,
    '',
  ]

  const body = credits.length > 0
    ? [
        'STOCK FOOTAGE & IMAGES',
        'These assets are used under the licences listed below.',
        '',
        ...credits.map((asset, index) => creditBlock(asset.credit!, index)),
      ]
    : [
        'STOCK FOOTAGE & IMAGES',
        'No third-party stock media was used in this cut.',
        'All uploaded media was supplied by the editor.',
      ]

  return [
    ...header,
    ...body,
    '',
    'MAP DATA',
    'World boundaries: Natural Earth, via world-atlas (public domain).',
    '',
    'Created with AutoEdit Studio.',
    '',
  ].join('\n')
}
