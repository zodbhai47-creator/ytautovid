import { useEffect, useState } from 'react'
import type { StoredAsset } from '@/lib/db'
import { getBlob } from '@/lib/db'
import { Modal } from '@/components/ui'

export interface MediaPreviewModalProps {
  preview: StoredAsset | null
  onClose: () => void
}

/** Local-only playback for an uploaded asset, with object URL cleanup. */
export function MediaPreviewModal({ preview, onClose }: MediaPreviewModalProps) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!preview?.blobKey) return
    let alive = true
    let created: string | null = null
    getBlob(preview.blobKey)
      .then((blob) => {
        if (!alive || !blob) return
        created = URL.createObjectURL(blob)
        setUrl(created)
      })
      .catch(() => undefined)
    return () => {
      alive = false
      if (created) URL.revokeObjectURL(created)
    }
  }, [preview])

  return (
    <Modal
      open={Boolean(preview)}
      onClose={onClose}
      title={preview?.name ?? 'Preview'}
      description="Playback is local — no upload."
      size="lg"
    >
      {preview && url ? (
        preview.kind === 'audio' ? (
          <audio controls autoPlay src={url} className="w-full" />
        ) : preview.kind === 'image' ? (
          <img src={url} alt={preview.name} className="max-h-[65vh] w-full rounded-lg object-contain" />
        ) : (
          <video
            controls
            autoPlay
            playsInline
            src={url}
            className="max-h-[65vh] w-full rounded-lg bg-black"
          />
        )
      ) : (
        <div className="flex h-40 items-center justify-center rounded-lg border border-line/60 bg-void text-xs text-content-faint">
          Loading preview…
        </div>
      )}
    </Modal>
  )
}
