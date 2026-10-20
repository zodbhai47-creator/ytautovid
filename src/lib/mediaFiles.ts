const VIDEO_EXTENSIONS = /\.(mp4|mov|webm|m4v)$/i
const AUDIO_EXTENSIONS = /\.(mp3|wav|m4a|aac|ogg|opus|flac)$/i

export interface ClassifiedFiles {
  videos: File[]
  audios: File[]
  rejected: File[]
}

export function classifyFiles(files: File[]): ClassifiedFiles {
  const classified: ClassifiedFiles = { videos: [], audios: [], rejected: [] }
  for (const file of files) {
    if (file.type.startsWith('video/') || VIDEO_EXTENSIONS.test(file.name)) {
      classified.videos.push(file)
    } else if (file.type.startsWith('audio/') || AUDIO_EXTENSIONS.test(file.name)) {
      classified.audios.push(file)
    } else {
      classified.rejected.push(file)
    }
  }
  return classified
}
