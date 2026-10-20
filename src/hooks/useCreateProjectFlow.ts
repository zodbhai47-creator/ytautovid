import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Project } from '@/types/timeline'
import { useToast } from '@/components/ui'
import { classifyFiles, createProject, defaultProjectName } from '@/lib/ingest'

export interface CreateSeed {
  videos: File[]
  voice: File | null
  mode?: Project['mode']
}

export const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm'
export const AUDIO_ACCEPT = 'audio/mpeg,audio/wav,audio/mp4,audio/ogg,.mp3,.wav,.m4a,.ogg'

/** Owns the dashboard's create flow: modal seed, pickers and audio-only auto-create. */
export function useCreateProjectFlow() {
  const navigate = useNavigate()
  const toast = useToast()
  const [seed, setSeed] = useState<CreateSeed | null>(null)
  const [creating, setCreating] = useState(false)
  const [creatingLabel, setCreatingLabel] = useState<string | null>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const voiceInput = useRef<HTMLInputElement>(null)

  const showRejected = (rejected: File[]) => {
    if (rejected.length === 0) return
    toast({
      title: `${rejected.length} file${rejected.length === 1 ? '' : 's'} skipped`,
      description: rejected.map((file) => file.name).join(', '),
      variant: 'warning',
    })
  }

  const openCreate = () => {
    if (!creating) setSeed({ videos: [], voice: null })
  }

  const browseVideos = (incoming: FileList | null) => {
    if (!incoming) return
    const { videos, audios, rejected } = classifyFiles(Array.from(incoming))
    showRejected(rejected)
    if (videos.length === 0) {
      toast({
        title: 'Choose a video',
        description: 'MP4, MOV or WebM is the camera source for a talking-head project.',
        variant: 'info',
      })
      return
    }
    setSeed({ videos, voice: audios[0] ?? null, mode: 'talking-head' })
  }

  const browseVoiceover = (incoming: FileList | null) => {
    if (!incoming) return
    const { audios, rejected } = classifyFiles(Array.from(incoming))
    showRejected(rejected)
    if (!audios[0]) {
      toast({
        title: 'Choose a voiceover',
        description: 'Use MP3, WAV, M4A or OGG audio.',
        variant: 'info',
      })
      return
    }
    setSeed({ videos: [], voice: audios[0], mode: 'voiceover' })
  }

  const createVoiceoverProject = async (file: File) => {
    setCreating(true)
    setCreatingLabel('Preparing voiceover…')
    try {
      const project = await createProject(
        {
          name: defaultProjectName(file),
          mode: 'voiceover',
          styleId: 'documentary-clean',
          files: [file],
        },
        setCreatingLabel,
      )
      navigate(`/project/${project.id}`)
      toast({
        title: 'Voiceover project created',
        description: 'The voice track sets the timeline length. Stock footage will cover the visuals.',
        variant: 'success',
      })
    } catch (cause) {
      toast({
        title: 'Could not create the project',
        description: cause instanceof Error ? cause.message : 'Try another audio file.',
        variant: 'error',
      })
    } finally {
      setCreating(false)
      setCreatingLabel(null)
    }
  }

  const acceptDrop = (files: File[]) => {
    const { videos, audios, rejected } = classifyFiles(files)
    showRejected(rejected)
    if (videos.length > 0) {
      setSeed({ videos, voice: audios[0] ?? null, mode: 'talking-head' })
      return
    }
    if (audios[0]) {
      // Audio-only drops create a voiceover project immediately.
      void createVoiceoverProject(audios[0])
      return
    }
    toast({
      title: 'Nothing to add',
      description: 'Drop an MP4, MOV or WebM video, or an MP3, WAV, M4A or OGG voiceover.',
      variant: 'info',
    })
  }

  const closeCreate = () => setSeed(null)

  const handleCreated = (project: Project) => {
    setSeed(null)
    navigate(`/project/${project.id}`)
    toast({
      title: 'Project created',
      description: `${project.name} is ready for the next step.`,
      variant: 'success',
    })
  }

  return {
    seed,
    creating,
    creatingLabel,
    videoInput,
    voiceInput,
    openCreate,
    browseVideos,
    browseVoiceover,
    acceptDrop,
    closeCreate,
    handleCreated,
  }
}
