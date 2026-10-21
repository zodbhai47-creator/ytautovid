import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Film, Loader2, Sparkles, Upload } from 'lucide-react'
import type { EditStyle } from '@/types/style'
import { Button, Drawer } from '@/components/ui'
import { analyzeReferenceVideo } from '@/lib/styles/referenceVideo'
import type { ReferenceAnalysis } from '@/lib/styles/referenceTypes'
import { learnStyleFromReference, type LearnedStyle } from '@/lib/styles/styleLearn'
import { formatBytes } from '@/lib/utils'
import { ReferenceReview } from './ReferenceReview'

interface ReferenceLearnDrawerProps {
  open: boolean
  onClose: () => void
  onSave: (style: EditStyle) => void
}

type Stage = 'pick' | 'analyzing' | 'review'

export function ReferenceLearnDrawer({ open, onClose, onSave }: ReferenceLearnDrawerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [stage, setStage] = useState<Stage>('pick')
  const [progress, setProgress] = useState('Ready')
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState<ReferenceAnalysis | null>(null)
  const [learned, setLearned] = useState<LearnedStyle | null>(null)
  const [name, setName] = useState('')

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  useEffect(() => {
    if (stage !== 'analyzing') return
    const onVisibilityChange = () => {
      if (!document.hidden) return
      abortRef.current?.abort()
      abortRef.current = null
      setError(
        'The tab was hidden while the reference was analyzed. Keep this tab visible and run the analysis again — browsers pause video frame callbacks in background tabs.',
      )
      setStage('pick')
      setProgress('Ready')
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [stage])

  const close = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setFile(null)
    setAnalysis(null)
    setLearned(null)
    setName('')
    setError('')
    setStage('pick')
    setProgress('Ready')
    onClose()
  }

  const cancelAnalysis = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setStage('pick')
    setProgress('Ready')
  }

  const chooseFile = (next: File | null) => {
    if (!next) return
    setFile(next)
    setAnalysis(null)
    setLearned(null)
    setError('')
    setStage('pick')
    setProgress('Ready')
  }

  const start = async () => {
    if (!file) return
    const controller = new AbortController()
    abortRef.current = controller
    setStage('analyzing')
    setError('')
    setAnalysis(null)
    setLearned(null)
    setProgress('Reading reference metadata')
    try {
      const result = await analyzeReferenceVideo(file, controller.signal, setProgress)
      if (controller.signal.aborted) return
      setAnalysis(result)
      setProgress('Asking the vision model for an EditStyle')
      const proposal = await learnStyleFromReference(result.stats, result.contactSheet, file.name)
      if (controller.signal.aborted) return
      setLearned(proposal)
      setName(proposal.style.name)
      setStage('review')
      setProgress('Review the proposal before saving')
    } catch (cause) {
      if (controller.signal.aborted) return
      setError(cause instanceof Error ? cause.message : 'Reference analysis failed.')
      setStage('pick')
      setProgress('Ready')
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const save = () => {
    if (!learned) return
    const trimmed = name.trim()
    if (!trimmed) return
    onSave({ ...learned.style, name: trimmed })
    close()
  }

  const footer =
    stage === 'review' ? (
      <>
        <Button variant="secondary" size="sm" onClick={close}>Close</Button>
        <Button size="sm" onClick={save} disabled={!learned || !name.trim()}>
          <Sparkles aria-hidden className="h-3.5 w-3.5" />
          Save style
        </Button>
      </>
    ) : stage === 'analyzing' ? (
      <Button variant="secondary" size="sm" onClick={cancelAnalysis}>Cancel analysis</Button>
    ) : (
      <>
        <Button variant="ghost" size="sm" onClick={close}>Cancel</Button>
        <Button size="sm" onClick={() => void start()} disabled={!file}>
          <Sparkles aria-hidden className="h-3.5 w-3.5" />
          Analyze reference
        </Button>
      </>
    )

  return (
    <Drawer
      open={open}
      onClose={close}
      title="Learn from a reference"
      description="Local cut detection and an eight-frame vision pass. Up to three minutes."
      footer={footer}
      className="max-w-[620px]"
    >
      <div className="space-y-5">
        {error ? (
          <div className="flex gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-[10px] leading-relaxed text-danger">
            <AlertTriangle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        {stage !== 'review' ? (
          <section>
            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
              className="sr-only"
              onChange={(event) => {
                chooseFile(event.target.files?.[0] ?? null)
                event.target.value = ''
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                chooseFile(event.dataTransfer.files[0] ?? null)
              }}
              className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-line-bright bg-void/30 px-4 py-8 text-center transition hover:border-accent/50 hover:bg-accent/5"
            >
              <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-accent-soft">
                <Upload aria-hidden className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold text-white">Choose or drop a reference video</span>
              <span className="mt-1 text-[10px] text-content-faint">MP4, MOV or WebM · three minutes max · processed on this device</span>
            </button>

            {file ? (
              <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-line/70 bg-panel-alt px-3 py-2.5">
                <Film aria-hidden className="h-4 w-4 shrink-0 text-accent-soft" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-semibold text-content">{file.name}</p>
                  <p className="mt-0.5 font-mono text-[8px] text-content-faint">
                    {formatBytes(file.size)} · {file.type || 'video'}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => inputRef.current?.click()}>
                  Change
                </Button>
              </div>
            ) : null}
          </section>
        ) : null}

        {stage === 'analyzing' ? (
          <section className="rounded-xl border border-accent/20 bg-accent/5 p-4">
            <div className="flex items-center gap-2.5">
              <Loader2 aria-hidden className="h-4 w-4 animate-spin text-accent-soft" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white">Analyzing locally</p>
                <p className="mt-0.5 truncate text-[9px] text-content-muted">{progress}</p>
              </div>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-void">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-content-faint">
              Cut detection samples a 10 fps source grid. Keep this tab visible while it runs — browsers
              pause video frame callbacks in background tabs. Three-minute references take roughly one
              minute because the video plays at 3×. Only the labelled contact sheet is sent to your vision provider.
            </p>
          </section>
        ) : null}

        {stage === 'review' && analysis && learned ? (
          <ReferenceReview
            analysis={analysis}
            learned={learned}
            name={name}
            onNameChange={setName}
          />
        ) : null}
      </div>
    </Drawer>
  )
}
