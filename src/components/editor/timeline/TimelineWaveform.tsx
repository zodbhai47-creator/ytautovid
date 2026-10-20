import { useMemo } from 'react'

interface TimelineWaveformProps {
  peaks: number[] | undefined
  className?: string
  color?: string
}

/** A compact SVG waveform that stretches to its lane. */
export function TimelineWaveform({ peaks, className, color = 'currentColor' }: TimelineWaveformProps) {
  const points = useMemo(() => {
    if (!peaks || peaks.length === 0) return null
    const top: string[] = []
    const bottom: string[] = []
    for (let index = 0; index < peaks.length; index += 1) {
      const amplitude = Math.max(0.035, (peaks[index] ?? 0) * 0.92)
      top.push(`${index},${0.5 - amplitude / 2}`)
      bottom.push(`${index},${0.5 + amplitude / 2}`)
    }
    return `${top.join(' ')} ${bottom.reverse().join(' ')}`
  }, [peaks])

  if (!points) {
    return <div className={`h-full w-full bg-current opacity-10 ${className ?? ''}`} aria-hidden />
  }

  return (
    <svg
      viewBox={`0 0 ${Math.max(1, peaks?.length ?? 1)} 1`}
      preserveAspectRatio="none"
      className={`h-full w-full ${className ?? ''}`}
      aria-hidden
    >
      <polygon points={points} fill={color} opacity={0.68} />
    </svg>
  )
}
