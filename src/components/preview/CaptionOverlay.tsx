import type { Timeline } from '@/types/timeline'
import { activeCaption, captionFontSize } from '@/lib/preview'

function withAlpha(hex: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  return `${hex}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')}`
}

export interface CaptionOverlayProps {
  timeline: Timeline
  time: number
}

export function CaptionOverlay({ timeline, time }: CaptionOverlayProps) {
  const group = activeCaption(timeline, time)
  if (!group) return null

  const style = timeline.captions.style
  const [start, end] = group.wordIdx
  const words = timeline.words.slice(start, end + 1)
  const activeIndex = words.findIndex((word) => time >= word.start && time < word.end)
  const background = style.bg
    ? withAlpha(style.bg.color, style.bg.opacity)
    : undefined

  return (
    <div
      className="pointer-events-none absolute inset-x-[6%] z-20 -translate-y-1/2 text-center"
      style={{ top: `${style.posY * 100}%` }}
    >
      <p
        key={group.id}
        className="animate-fade-in mx-auto inline-block max-w-full leading-[1.12]"
        style={{
          fontFamily: `'${style.font}', Montserrat, sans-serif`,
          fontWeight: style.weight,
          fontSize: captionFontSize(style.size, timeline.width),
          color: style.color,
          WebkitTextStroke: `${Math.max(1, style.stroke * 0.38).toFixed(1)}px ${style.strokeColor}`,
          textShadow: `0 2px ${Math.max(2, (style.shadow ?? 0) * 22).toFixed(0)}px rgba(0,0,0,0.8)`,
          textTransform: style.case === 'upper' ? 'uppercase' : 'none',
          background: background,
          borderRadius: style.bg ? `${style.bg.radius}px` : undefined,
          padding: style.bg ? `${style.bg.padding * 0.45}px ${style.bg.padding * 0.75}px` : undefined,
          boxDecorationBreak: 'clone',
          WebkitBoxDecorationBreak: 'clone',
        }}
      >
        {words.map((word, index) => (
          <span
            key={`${group.id}-${start + index}`}
            style={{ color: index === activeIndex && style.activeColor ? style.activeColor : undefined }}
          >
            {index > 0 ? ' ' : ''}
            {word.text}
          </span>
        ))}
      </p>
    </div>
  )
}
