import { useEffect, useState } from 'react'
import { Globe2, Loader2, Search, Sparkles, Wand2, X } from 'lucide-react'
import type { Project, Timeline, VideoItem } from '@/types/timeline'
import type { FootageCandidate } from '@/types/generation'
import { addCandidate, repickClip, replaceClipSource, searchStock } from '@/lib/editor/stockActions'
import { findItem } from '@/lib/editor/timelineOps'
import { useEditorStore } from '@/stores/editorStore'
import { Input, useToast } from '@/components/ui'
import { cn, formatTime } from '@/lib/utils'
import { MiniButton, PanelEmpty, PanelTitle } from './PanelParts'

export interface StockRequest {
  id: number
  mode: 'add' | 'replace'
  clipId?: string
  queries: [string, string, string]
  label?: string
}

interface StockPanelProps {
  project: Project
  timeline: Timeline
  request: StockRequest | null
  onConsumed: () => void
}

type Status = 'idle' | 'searching' | 'repicking'

function candidateMeta(candidate: FootageCandidate): string {
  const size = `${candidate.width}×${candidate.height}`
  return candidate.duration ? `${size} · ${formatTime(candidate.duration)}` : size
}

export function StockPanel({ project, timeline, request, onConsumed }: StockPanelProps) {
  const toast = useToast()
  const [mode, setMode] = useState<'add' | 'replace'>('add')
  const [clipId, setClipId] = useState<string | undefined>()
  const [queries, setQueries] = useState<[string, string, string]>(['', '', ''])
  const [candidates, setCandidates] = useState<FootageCandidate[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [progress, setProgress] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!request) return
    setMode(request.mode)
    setClipId(request.clipId)
    setQueries(request.queries)
    setCandidates([])
    setError(null)
    onConsumed()
  }, [request?.id])

  const currentClip = clipId ? findItem(project.timeline ?? timeline, clipId)?.item : null
  const target = currentClip && 'assetId' in currentClip ? (currentClip as VideoItem) : null
  const targetAsset = target ? project.assets.find((asset) => asset.id === target.assetId) : null
  const busy = status !== 'idle'

  const search = async () => {
    if (!timeline) return
    const first = queries[0].trim() || 'cinematic b-roll'
    const tuple: [string, string, string] = [first, queries[1].trim() || first, queries[2].trim() || first]
    setQueries(tuple)
    setStatus('searching')
    setError(null)
    setCandidates([])
    try {
      const latest = useEditorStore.getState().project ?? project
      const result = await searchStock(latest, tuple, setProgress)
      setCandidates(result.candidates)
      if (result.candidates.length === 0) setError('No candidates returned. Try broader queries or check API keys in Settings.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Stock search failed.')
    } finally {
      setStatus('idle')
      setProgress('')
    }
  }

  const repick = async () => {
    if (!target) {
      setError('Select a B-roll clip with an original beat first.')
      return
    }
    setStatus('repicking')
    setError(null)
    try {
      const latest = useEditorStore.getState().project ?? project
      const next = await repickClip(latest, target, setProgress)
      useEditorStore.getState().applyProject(next)
      toast({ title: 'Re-picked with AI', description: 'Search and vision verification ran for this beat only.', variant: 'success' })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Re-pick failed.')
    } finally {
      setStatus('idle')
      setProgress('')
    }
  }

  const applyCandidate = (candidate: FootageCandidate) => {
    const latest = useEditorStore.getState().project ?? project
    if (mode === 'replace' && clipId) {
      useEditorStore.getState().applyProject(replaceClipSource(latest, clipId, candidate))
      toast({ title: 'Clip replaced', description: candidate.title, variant: 'success' })
    } else {
      useEditorStore.getState().applyProject(addCandidate(latest, candidate, useEditorStore.getState().playhead))
      toast({ title: 'Stock clip added', description: candidate.title, variant: 'success' })
    }
  }

  return (
    <div>
      <PanelTitle
        title="Stock & archive"
        detail="Pexels, Pixabay, Wikimedia, NASA, Openverse and other free sources. Vision-verified on request."
      />

      {mode === 'replace' && target ? (
        <div className="mb-3 rounded-lg border border-accent/30 bg-accent/10 p-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-accent-soft">Replacing B-roll clip</p>
              <p className="mt-0.5 truncate text-[10px] text-content">
                {targetAsset?.credit?.title ?? targetAsset?.id ?? 'Selected clip'} · {formatTime(target.start)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode('add')
                setClipId(undefined)
              }}
              aria-label="Cancel replace mode"
              className="rounded p-1 text-content-faint hover:bg-white/5 hover:text-white"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            <MiniButton onClick={() => void repick()} disabled={busy}>
              <Wand2 className="h-3 w-3" aria-hidden /> Re-pick with AI
            </MiniButton>
            <span className="self-center text-[9px] text-content-faint">Searches + verifies this beat only.</span>
          </div>
        </div>
      ) : null}

      <div className="space-y-2">
        {queries.map((query, index) => (
          <Input
            key={index}
            value={query}
            onChange={(event) => {
              const next = [...queries] as [string, string, string]
              next[index] = event.target.value
              setQueries(next)
            }}
            placeholder={index === 0 ? 'Primary search query' : `Alternative query ${index + 1}`}
            aria-label={`Stock query ${index + 1}`}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => void search()}
        disabled={busy}
        className="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-accent/50 bg-accent/15 text-xs font-bold text-accent-soft transition hover:bg-accent/25 disabled:opacity-50"
      >
        {status === 'searching' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Search className="h-3.5 w-3.5" aria-hidden />}
        {status === 'searching' ? 'Searching free sources…' : 'Search stock'}
      </button>
      {busy && progress ? <p className="mt-2 text-[10px] text-accent-soft">{progress}</p> : null}
      {error ? <p className="mt-2 rounded-md border border-danger/30 bg-danger/10 px-2 py-1.5 text-[10px] text-danger">{error}</p> : null}

      <div className="mt-3 space-y-2">
        {candidates.map((candidate) => (
          <div key={candidate.id} className="overflow-hidden rounded-lg border border-line/80 bg-panel-alt/55">
            <div className="relative aspect-video bg-black/60">
              <img src={candidate.thumbUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
              <span className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white/80">
                {candidate.source} · {candidate.kind}
              </span>
              <button
                type="button"
                onClick={() => applyCandidate(candidate)}
                className="absolute bottom-1.5 right-1.5 rounded-md border border-accent/60 bg-accent/90 px-2 py-1 text-[10px] font-extrabold text-white shadow hover:brightness-110"
              >
                {mode === 'replace' ? 'Use & replace' : 'Add clip'}
              </button>
            </div>
            <div className="p-2">
              <p className="line-clamp-2 text-[10px] font-semibold leading-snug text-content">{candidate.title}</p>
              <p className="mt-1 flex items-center justify-between gap-2 text-[9px] text-content-faint">
                <span className="truncate">{candidate.author}</span>
                <span className="shrink-0 font-mono">{candidateMeta(candidate)}</span>
              </p>
              <p className="mt-0.5 truncate text-[9px] text-content-faint">{candidate.license}</p>
            </div>
          </div>
        ))}
      </div>

      {candidates.length === 0 && status === 'idle' && !error ? (
        <div className="mt-3">
          <PanelEmpty
            icon={<Globe2 className="h-4 w-4" />}
            title="Find a better shot"
            detail="Search three formulations. Add a new B-roll clip at the playhead, or replace the selected one."
          />
        </div>
      ) : null}

      {mode === 'replace' && !target ? (
        <button
          type="button"
          onClick={() => void repick()}
          disabled={busy}
          className={cn(
            'mt-2 flex h-8 w-full items-center justify-center gap-1 rounded-md border border-line bg-panel-alt text-[10px] font-bold text-content-muted',
            'hover:border-line-bright hover:text-white disabled:opacity-40',
          )}
        >
          <Sparkles className="h-3 w-3" aria-hidden /> Re-pick with AI
        </button>
      ) : null}
    </div>
  )
}
