import { useRef, useState } from 'react'
import { FileAudio, FileVideo, Info, ShieldCheck, X } from 'lucide-react'
import type { Project } from '@/types/timeline'
import { Button, Input, Modal, Select } from '@/components/ui'
import { classifyFiles, createProject, defaultProjectName, IngestError } from '@/lib/ingest'
import { BUILT_IN_STYLES } from '@/lib/stylePresets'
import { formatBytes } from '@/lib/utils'

export interface CreateProjectDialogProps {
  videos: File[]
  initialVoice?: File | null
  onClose: () => void
  onCreated: (project: Project) => void
}

interface FileRowProps {
  file: File
  kind: 'video' | 'audio'
  onRemove?: () => void
  disabled?: boolean
}

function FileRow({ file, kind, onRemove, disabled }: FileRowProps) {
  const Icon = kind === 'video' ? FileVideo : FileAudio
  return (
    <li className="flex items-center gap-3 rounded-lg border border-line/60 bg-void/40 px-2.5 py-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line/70 bg-panel-alt text-content-faint">
        <Icon aria-hidden className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-content">{file.name}</p>
        <p className="font-mono text-[10px] text-content-faint">
          {kind === 'video' ? 'Video' : 'Voiceover'} · {formatBytes(file.size)}
        </p>
      </div>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${file.name}`}
          className="rounded p-1 text-content-faint transition hover:bg-white/5 hover:text-danger disabled:opacity-40"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </li>
  )
}

export function CreateProjectDialog({ videos, initialVoice = null, onClose, onCreated }: CreateProjectDialogProps) {
  const [videoFiles, setVideoFiles] = useState(videos)
  const [name, setName] = useState(() => defaultProjectName(videos[0] ?? new File([], 'project')))
  const [mode, setMode] = useState<Project['mode']>('talking-head')
  const [styleId, setStyleId] = useState('documentary-clean')
  const [voice, setVoice] = useState<File | null>(initialVoice)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState<string | null>(null)
  const voiceInput = useRef<HTMLInputElement>(null)

  const files = voice ? [...videoFiles, voice] : videoFiles
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
  const classified = classifyFiles(files)

  const pickVoice = (list: FileList | null) => {
    const file = list?.[0]
    if (!file) return
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|aac|ogg|opus|flac)$/i.test(file.name)) {
      setError('The voiceover must be an audio file (MP3, WAV, M4A).')
      return
    }
    setError(null)
    setVoice(file)
  }

  const submit = async () => {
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
      description="Files are stored in this browser. Nothing is uploaded to a server."
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} isLoading={busy} disabled={videoFiles.length === 0 || classified.rejected.length > 0}>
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
              { value: 'talking-head', label: 'Talking head' },
              { value: 'voiceover', label: 'Voiceover + footage' },
            ]}
          />
          <Select
            label="Style"
            value={styleId}
            onChange={(event) => setStyleId(event.target.value)}
            disabled={busy}
            options={BUILT_IN_STYLES.map((style) => ({
              value: style.id,
              label: `${style.name} · ${style.aspect}`,
            }))}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="field-label mb-0">Files</p>
            <span className="font-mono text-[10px] text-content-faint">
              {files.length} file{files.length === 1 ? '' : 's'} · {formatBytes(totalBytes)}
            </span>
          </div>
          <ul className="space-y-1.5">
            {videoFiles.map((file) => (
              <FileRow
                key={`${file.name}-${file.size}-${file.lastModified}`}
                file={file}
                kind="video"
                disabled={busy}
                onRemove={() => setVideoFiles((current) => current.filter((item) => item !== file))}
              />
            ))}
            {voice ? <FileRow file={voice} kind="audio" disabled={busy} onRemove={() => setVoice(null)} /> : null}
          </ul>

          {videoFiles.length === 0 ? (
            <p className="mt-2 text-xs text-danger">Add at least one video to create the project.</p>
          ) : null}

          {!voice ? (
            <>
              <input
                ref={voiceInput}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                className="sr-only"
                onChange={(event) => {
                  pickVoice(event.target.files)
                  event.target.value = ''
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={() => voiceInput.current?.click()}
                disabled={busy}
              >
                <FileAudio aria-hidden className="h-3.5 w-3.5" />
                Add optional voiceover
              </Button>
            </>
          ) : null}
        </div>

        {classified.rejected.length > 0 ? (
          <p className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
            Unsupported file: {classified.rejected.map((file) => file.name).join(', ')}. Use MP4, MOV or WebM.
          </p>
        ) : null}

        <div className="flex items-start gap-2 rounded-lg border border-line/60 bg-void/30 px-3 py-2.5 text-[11px] leading-relaxed text-content-faint">
          <Info aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            Ingest reads duration, resolution and a thumbnail locally. The first video becomes the primary
            source; the voiceover is kept as a separate track.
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
