export interface FrameSource {
  /** Return the decoded frame at the requested source time, or null while it loads. */
  getFrame(assetId: string, srcTime: number): CanvasImageSource | null
  /** Optional real-time lifecycle for pooled preview videos. */
  prepare?(time: number, playing: boolean, rate: number): void
  destroy?(): void
}

export interface SourceSize {
  width: number
  height: number
}

interface Dimensioned {
  videoWidth?: number
  videoHeight?: number
  naturalWidth?: number
  naturalHeight?: number
  displayWidth?: number
  displayHeight?: number
  width?: number
  height?: number
}

export function sourceSize(source: CanvasImageSource): SourceSize | null {
  const value = source as unknown as Dimensioned
  if (typeof value.videoWidth === 'number') {
    return value.videoWidth > 0 && (value.videoHeight ?? 0) > 0
      ? { width: value.videoWidth, height: value.videoHeight! }
      : null
  }
  if (typeof value.naturalWidth === 'number') {
    return value.naturalWidth > 0 && (value.naturalHeight ?? 0) > 0
      ? { width: value.naturalWidth, height: value.naturalHeight! }
      : null
  }
  if (typeof value.displayWidth === 'number') {
    return value.displayWidth > 0 && (value.displayHeight ?? 0) > 0
      ? { width: value.displayWidth, height: value.displayHeight! }
      : null
  }
  return (value.width ?? 0) > 0 && (value.height ?? 0) > 0
    ? { width: value.width!, height: value.height! }
    : null
}
