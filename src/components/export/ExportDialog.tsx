import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Download, FileText, Film, ShieldAlert } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, Modal, Select, Slider } from '@/components/ui'
import { buildCredits } from '@/lib/export/credits'
import { downloadBlob, downloadText } from '@/lib/export/download'
import { runVideoExport, type ExportProgress, type ExportResult } from '@/lib/export/exportVideo'
import {
  QUALITY_OPTIONS,
  defaultBitrateMbps,
  estimatedBytes,
  fileBaseName,
  formatBytes,
  type ExportFormat,
  type ExportQuality,
  type ExportSettings,
} from '@/lib/export/options'
import { persistExport } from '@/lib/export/store'

type Status = 'idle' | 'running' | 'done' | 'error' | 'cancelled'

export interface ExportDialogProps {
  open: boolean
  project: Project
  onClose: () => void
  onProject?: (project: Project) => void
}

function errorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === 'AbortError') return 'Export cancelled.'
  if (error instanceof Error && error.message) return error.message
  return 'The export failed. Try a lower bitrate or the other format.'
}

function initialSettings(timeline: Project['timeline']): ExportSettings {
  return {
    format: 'mp4',
    quality: 'balanced',
    bitrateMbps: timeline ? defaultBitrateMbps(timeline, 'balanced') : 6,
    audioBitrateKbps: 192,
  }
}

export function ExportDialog({ open, project, onClose, onProject }: ExportDialogProps) {
  const timeline = project.timeline
  const [settings, setSettings] = useState<ExportSettings>(() => initialSettings(timeline))
  const [status, setStatus] = useState<Status>('idle')
  const [progress, setProgress] = useState<ExportProgress | null>(null)
  const [result, setResult] = useState<ExportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<boolean | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const credits = useMemo(
    () => (timeline ? buildCredits(project, timeline, settings.format) : ''),
    [project, settings.format, timeline],
  )
  const base = useMemo(() => fileBaseName(project.name), [project.name])
  const running = status === 'running'
  const busy = running || status === 'done'

  useEffect(() => () => abortRef.current?.abort(), [])

  if (!timeline) return null

  const updateQuality = (quality: ExportQuality) => {
    setSettings((current) => ({
      ...current,
      quality,
      bitrateMbps: defaultBitrateMbps(timeline, quality),
    }))
  }

  const start = async () => {
    if (abortRef.current) return
    const controller = new AbortController()
    abortRef.current = controller
    setStatus('running')
    setProgress({ phase: 'preparing', ratio: 0, label: 'Preparing export' })
    setResult(null)
    setError(null)
    setSaved(null)
    setSaveError(null)
    try {
      const exported = await runVideoExport({
        project,
        timeline,
        settings,
        signal: controller.signal,
        onProgress: setProgress,
      })
      setResult(exported)
      setStatus('done')
      downloadBlob(exported.blob, `${base}.${settings.format}`)
      try {
        const next = await persistExport(project, settings.format, exported.blob)
        setSaved(true)
        onProject?.(next)
      } catch (cause) {
        setSaved(false)
        setSaveError(errorMessage(cause))
      }
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') {
        setStatus('cancelled')
      } else {
        setError(errorMessage(cause))
        setStatus('error')
      }
    } finally {
      abortRef.current = null
    }
  }

  const cancel = () => {
    abortRef.current?.abort()
    setStatus('cancelled')
  }

  const close = () => {
    abortRef.current?.abort()
    onClose()
  }

  const percent = Math.round((progress?.ratio ?? 0) * 100)
  const estimated = estimatedBytes(timeline, settings)

  return (
    <Modal
      open={open}
      onClose={close}
      title="Export video"
      description="Rendered from the saved timeline with the same renderer as the preview."
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          {status === 'done' && result ? (
            <>
              <Button variant="ghost" onClick={() => downloadText(credits, `${base}-credits.txt`)}>
                <FileText aria-hidden className="h-4 w-4" />
                Credits.txt
              </Button>
              <Button variant="secondary" onClick={() => downloadBlob(result.blob, `${base}.${settings.format}`)}>
                <Download aria-hidden className="h-4 w-4" />
                Download again
              </Button>
              <Button onClick={close}>Done</Button>
            </>
          ) : running ? (
            <Button variant="danger" onClick={cancel}>Cancel export</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={close}>Cancel</Button>
              <Button onClick={() => void start()}>
                <Film aria-hidden className="h-4 w-4" />
                Export {settings.format.toUpperCase()}
              </Button>
            </>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Format"
            value={settings.format}
            disabled={busy}
            onChange={(event) => setSettings((current) => ({ ...current, format: event.target.value as ExportFormat }))}
            options={[
              { value: 'mp4', label: 'MP4 · H.264 + AAC' },
              { value: 'webm', label: 'WebM · VP9/VP8 + Opus' },
            ]}
          />
          <Select
            label="Quality"
            value={settings.quality}
            disabled={busy}
            onChange={(event) => updateQuality(event.target.value as ExportQuality)}
            options={QUALITY_OPTIONS.map((option) => ({
              value: option.value,
              label: `${option.label} — ${option.detail}`,
            }))}
          />
        </div>

        <Slider
          label="Video bitrate"
          value={settings.bitrateMbps}
          min={1}
          max={30}
          step={0.5}
          suffix="Mbps"
          disabled={busy}
          onChange={(value) => setSettings((current) => ({ ...current, bitrateMbps: value }))}
        />

        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-line/70 bg-void/40 px-3 py-2 text-[11px] text-content-faint">
          <span>{timeline.width} × {timeline.height}</span>
          <span>{timeline.fps} fps</span>
          <span>{timeline.duration.toFixed(1)}s</span>
          <span>≈ {formatBytes(estimated)}</span>
          <span>{settings.audioBitrateKbps} kbps audio</span>
        </div>

        {running && progress ? (
          <div className="rounded-xl border border-accent/25 bg-accent/[0.06] p-3">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-content">{progress.label}</span>
              <span className="font-mono text-accent-soft">{percent}%</span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Export progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-150"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-content-faint">
              Keep this tab open. Encoding runs locally in your browser.
            </p>
          </div>
        ) : null}

        {status === 'error' && error ? (
          <div className="flex gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs leading-relaxed text-danger" role="alert">
            <ShieldAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {status === 'cancelled' ? (
          <p className="rounded-xl border border-line/70 bg-void/40 p-3 text-xs text-content-muted" role="status">
            Export cancelled. No file was saved.
          </p>
        ) : null}

        {status === 'done' && result ? (
          <div className="space-y-2 rounded-xl border border-success/30 bg-success/[0.07] p-3" role="status" aria-live="polite">
            <p className="flex items-center gap-2 text-xs font-semibold text-success">
              <CheckCircle2 aria-hidden className="h-4 w-4" />
              {settings.format.toUpperCase()} ready · {formatBytes(result.blob.size)}
            </p>
            <p className="text-[11px] leading-relaxed text-content-muted">
              {result.frames} frames · {result.width}×{result.height}. If the download did not start,
              use Download again.{saved === true ? ' A copy is saved in this browser.' : ''}
            </p>
            {saved === false ? (
              <p className="text-[10px] leading-relaxed text-warning">
                The file could not be saved to browser storage: {saveError ?? 'quota may be full'}. The download still works.
              </p>
            ) : null}
            {result.warnings.length > 0 ? (
              <div className="rounded-lg border border-warning/30 bg-warning/10 p-2 text-[10px] leading-relaxed text-warning">
                <p className="font-semibold">Finished with warnings</p>
                {result.warnings.slice(0, 4).map((warning) => <p key={warning}>{warning}</p>)}
              </div>
            ) : null}
          </div>
        ) : null}

        <p className="text-[10px] leading-relaxed text-content-faint">
          Credits.txt lists every stock asset used in the cut. MP4 is best for sharing; WebM is a
          good fallback when H.264 encoding is unavailable.
        </p>
      </div>
    </Modal>
  )
}
