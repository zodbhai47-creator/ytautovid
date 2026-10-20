import { ExternalLink } from 'lucide-react'
import type { Credit, Project } from '@/types/timeline'
import { useEditorStore } from '@/stores/editorStore'
import { TextAreaField } from './InspectorParts'

const SOURCES: Credit['source'][] = [
  'pexels',
  'pixabay',
  'wikimedia',
  'nasa',
  'archive',
  'loc',
  'openverse',
  'flickr',
]

export function CreditEditor({ project, assetId }: { project: Project; assetId: string }) {
  const asset = project.assets.find((entry) => entry.id === assetId)
  if (!asset) {
    return <p className="text-[10px] text-content-faint">The source asset could not be found.</p>
  }
  if (!asset.credit) {
    return (
      <div className="rounded-md border border-line/70 bg-panel-alt/40 px-2 py-2">
        <p className="text-[10px] text-content-faint">
          {asset.origin === 'upload'
            ? 'Editor-supplied source. No stock attribution is required.'
            : 'This asset has no credit record. Add one on the project page before export.'}
        </p>
      </div>
    )
  }

  const credit = asset.credit
  const set = (patch: Partial<Credit>) => {
    useEditorStore.getState().updateAsset(assetId, { credit: { ...credit, ...patch } })
  }

  return (
    <div className="space-y-1.5">
      <label className="block">
        <span className="mb-1 block text-[9px] font-semibold text-content-faint">Source</span>
        <select
          value={credit.source}
          onChange={(event) => set({ source: event.target.value as Credit['source'] })}
          className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] capitalize text-content outline-none focus:border-accent/50"
        >
          {SOURCES.map((source) => <option key={source} value={source}>{source}</option>)}
        </select>
      </label>
      <TextAreaField label="Title" value={credit.title} onChange={(title) => set({ title })} rows={2} />
      <div className="grid grid-cols-2 gap-1.5">
        <label className="block min-w-0">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">Author</span>
          <input
            value={credit.author}
            onChange={(event) => set({ author: event.target.value })}
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[9px] font-semibold text-content-faint">License</span>
          <input
            value={credit.license}
            onChange={(event) => set({ license: event.target.value })}
            className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
          />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-[9px] font-semibold text-content-faint">License URL</span>
        <input
          value={credit.licenseUrl ?? ''}
          onChange={(event) => set({ licenseUrl: event.target.value || undefined })}
          className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[9px] font-semibold text-content-faint">Page URL</span>
        <input
          value={credit.pageUrl}
          onChange={(event) => set({ pageUrl: event.target.value })}
          className="h-8 w-full rounded-md border border-line bg-panel-alt px-2 text-[10px] text-content outline-none focus:border-accent/50"
        />
      </label>
      {credit.pageUrl ? (
        <a
          href={credit.pageUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[9px] font-semibold text-accent-soft hover:underline"
        >
          <ExternalLink className="h-2.5 w-2.5" aria-hidden />
          Open source page
        </a>
      ) : null}
    </div>
  )
}
