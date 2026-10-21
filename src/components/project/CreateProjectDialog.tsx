import { useMemo, useState } from 'react'
import { Info, ShieldCheck } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, Input, Modal, Select } from '@/components/ui'
import { MediaDropField } from '@/components/project/MediaDropField'
import { createProject, defaultProjectName, IngestError } from '@/lib/ingest'
import { allStyleSummaries } from '@/lib/stylePresets'

export interface CreateProjectDialogProps {
  initialVideos?: File[]
  initialVoice?: File | null
  initialMode?: Project['mode']
  onClose: () => void
  onCreated: (project: Project) => void
}

const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm'
const AUDIO_ACCEPT = 'audio/mpeg,audio/wav,audio/mp4,audio/ogg,.mp3,.wav,.m4a,.ogg'
const VIDEO_FORMATS = ['MP4', 'MOV', 'WebM']
const AUDIO_FORMATS = ['MP3', 'WAV', 'M4A', 'OGG']

function isAllowedVideo(file: File): boolean {
  return /\.(mp4|mov|webm)$/i.test(file.name) || ['video/mp4', 'video/quicktime', 'video/webm'].includes(file.type)
}

function isAllowedAudio(file: File): boolean {
  return (
    /\.(mp3|wav|m4a|ogg)$/i.test(file.name) ||
    ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/ogg'].includes(file.type)
  )
}

function sameFile(left: File, right: File): boolean {
  return left.name === right.name && left.size === right.size && left.lastModified === right.lastModified
}

export function CreateProjectDialog({
  initialVideos = [],
  initialVoice = null,
  initialMode,
  onClose,
  onCreated,
}: CreateProjectDialogProps) {
  const [videoFiles, setVideoFiles] = useState(initialVideos)
  const [voice, setVoice] = useState<File | null>(initialVoice)
  const [mode, setMode] = useState<Project['mode']>(
    initialMode ?? (initialVoice && initialVideos.length === 0 ? 'voiceover' : 'talking-head'),
  )
  const [styleId, setStyleId] = useState('documentary-clean')
  const styles = useMemo(() => allStyleSummaries(), [])
  const [name, setName] = useState(() => {
    const seed = initialVideos[0] ?? initialVoice
    return seed ? defaultProjectName(seed) : ''
  })
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState<string | null>(null)

  const files = voice ? [...videoFiles, voice] : videoFiles
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
  const needsVideo = mode === 'talking-head'
  const needsVoice = mode === 'voiceover'
  const valid = (!needsVideo || videoFiles.length > 0) && (!needsVoice || Boolean(voice))

  const addVideos = (picked: File[]) => {
    const invalid = picked.filter((file) => !isAllowedVideo(file))
    const accepted = picked.filter(isAllowedVideo)
    if (invalid.length > 0) {
      setError(`Video accepts MP4, MOV or WebM. Not added: ${invalid.map((file) => file.name).join(', ')}`)
    } else {
      setError(null)
    }
    if (accepted.length > 0) {
      setVideoFiles((current) => {
        const next = [...current]
        for (const file of accepted) {
          if (!next.some((existing) => sameFile(existing, file))) next.push(file)
        }
        return next
      })
    }
  }

  const setVoiceover = (picked: File[]) => {
    const file = picked[0]
    if (!file) return
    if (!isAllowedAudio(file)) {
      setError(`The voiceover must be MP3, WAV, M4A or OGG. Not added: ${file.name}`)
      return
    }
    setError(null)
    setVoice(file)
  }

  const submit = async () => {
    if (!valid) {
      setError(
        needsVoice
          ? 'Add a voiceover audio file to create this project.'
          : 'Add at least one video to create a talking-head project.',
      )
      return
    }
    setBusy(true)
    setError(null)
    setProgress('Preparing…')
    try {
      const project = await createProject({ name, mode, styleId, files }, setProgress)
      onCreated(project)
    } catch (cause) {
      setError(cause instanceof IngestError || cause instanceof Error ? cause.message : 'Could not create the project.')
      setBusy(false)
    }
  }

  const close = () => {
    if (!busy) onClose()
  }

  return (
    <Modal
      open
      onClose={close}
      title="New project"
      description="Choose the workflow first. Files are stored in this browser and never uploaded to our server."
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} isLoading={busy} disabled={!valid}>
            {busy ? 'Creating…' : 'Create project'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Project name"
          aria-label="Project name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          disabled={busy}
          placeholder="Untitled project"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Mode"
            value={mode}
            onChange={(event) => setMode(event.target.value as Project['mode'])}
            disabled={busy}
            options={[
              { value: 'talking-head', label: 'Talking-head · you on camera' },
              { value: 'voiceover', label: 'Voiceover · stock covers 80%' },
            ]}
          />
          <Select
            label="Style"
            value={styleId}
            onChange={(event) => setStyleId(event.target.value)}
            disabled={busy}
            options={styles.map((style) => ({
              value: style.id,
              label: `${style.name} · ${style.aspect}${style.builtIn ? '' : ' · custom'}`,
            }))}
          />
        </div>

        <MediaDropField
          kind="video"
          label={mode === 'talking-head' ? 'Source video · required' : 'Source video · optional'}
          description="Drop your camera footage or browse for a file."
          accept={VIDEO_ACCEPT}
          formats={VIDEO_FORMATS}
          files={videoFiles}
          multiple
          disabled={busy}
          onFiles={addVideos}
          onRemove={(file) => setVideoFiles((current) => current.filter((item) => item !== file))}
        />

        <MediaDropField
          kind="audio"
          label={mode === 'voiceover' ? 'Voiceover · required' : 'Voiceover · optional'}
          description="A separate narration track for the edit."
          accept={AUDIO_ACCEPT}
          formats={AUDIO_FORMATS}
          files={voice ? [voice] : []}
          disabled={busy}
          onFiles={setVoiceover}
          onRemove={() => setVoice(null)}
        />

        {!valid ? (
          <p className="text-xs text-danger">
            {needsVoice
              ? 'Voiceover mode needs an audio file. No video is required.'
              : 'Talking-head mode needs at least one video. A voiceover is optional.'}
          </p>
        ) : null}

        <div className="flex items-start gap-2 rounded-lg border border-line/60 bg-void/30 px-3 py-2.5 text-[11px] leading-relaxed text-content-faint">
          <Info aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            {mode === 'voiceover'
              ? 'The voiceover sets the timeline duration and the cut list is skipped. Stock footage covers about 80% of the runtime.'
              : 'Your camera audio is transcribed and cut, with B-roll used as cutaways so you stay on camera between them.'}{' '}
            {files.length > 0 ? `${files.length} file${files.length === 1 ? '' : 's'} · ${formatSize(totalBytes)}.` : ''}
          </p>
        </div>

        {busy ? (
          <div className="flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent-soft">
            <ShieldCheck aria-hidden className="h-3.5 w-3.5" />
            <span className="truncate">{progress}</span>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  )
}

function formatSize(bytes: number): string {
  if (bytes < 1024 ** 2) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}
