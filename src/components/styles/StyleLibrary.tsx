import type { ReactNode } from 'react'
import { Copy, Download, Pencil, Trash2 } from 'lucide-react'
import type { EditStyle } from '@/types/style'
import { cn } from '@/lib/utils'

interface StyleLibraryProps {
  styles: EditStyle[]
  selectedId: string
  onSelect: (id: string) => void
  onDuplicate: (style: EditStyle) => void
  onRename: (style: EditStyle) => void
  onDelete: (style: EditStyle) => void
  onExport: (style: EditStyle) => void
}

export function StyleLibrary({
  styles,
  selectedId,
  onSelect,
  onDuplicate,
  onRename,
  onDelete,
  onExport,
}: StyleLibraryProps) {
  const builtIn = styles.filter((style) => style.builtIn).length

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-content-muted">Style library</h2>
        <span className="font-mono text-[9px] text-content-faint">{builtIn} built-in · {styles.length - builtIn} custom</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
        {styles.map((style) => {
          const selected = style.id === selectedId
          return (
            <article
              key={style.id}
              className={cn(
                'group rounded-xl border bg-panel transition',
                selected
                  ? 'border-accent/50 bg-panel-raised shadow-glow-sm'
                  : 'border-line/70 hover:border-line-bright',
              )}
            >
              <button
                type="button"
                onClick={() => onSelect(style.id)}
                className="block w-full p-2.5 text-left"
                aria-pressed={selected}
              >
                <div
                  className="relative h-16 overflow-hidden rounded-lg border border-white/5"
                  style={{
                    background: `linear-gradient(135deg, ${style.accent}40, #0a0a12 72%)`,
                  }}
                >
                  <div className="absolute inset-0 bg-grid opacity-20" />
                  <div
                    className={cn(
                      'absolute bottom-2 left-1/2 -translate-x-1/2 rounded-sm bg-black/35 p-1.5',
                      style.aspect === '9:16' ? 'w-10' : 'w-24',
                    )}
                    style={{ aspectRatio: style.aspect.replace(':', '/') }}
                  >
                    <div className="mx-auto mt-3 h-[3px] w-4/5 rounded-full bg-white/85" />
                    <div className="mx-auto mt-1 h-[3px] w-3/5 rounded-full bg-white/50" />
                  </div>
                  <span
                    className="absolute right-2 top-2 h-2 w-2 rounded-full"
                    style={{ backgroundColor: style.accent }}
                  />
                  <span className="absolute left-2 top-2 font-mono text-[8px] text-white/60">
                    {style.aspect} · {style.pacing.avgBeat.toFixed(1)}s
                  </span>
                </div>

                <div className="mt-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-bold text-white">{style.name}</h3>
                    <p className="mt-0.5 truncate font-mono text-[8px] text-content-faint">
                      {Math.round(style.brollDensity * 100)}% B-roll · {style.graphicsDensity} graphics
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-line bg-void/50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-content-faint">
                    {style.builtIn ? 'Built-in' : 'Custom'}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-1">
                  <span className="rounded border border-line/60 px-1.5 py-0.5 text-[8px] text-content-muted">
                    {style.captions.size}px
                  </span>
                  <span className="rounded border border-line/60 px-1.5 py-0.5 text-[8px] text-content-muted">
                    {style.look.grade}
                  </span>
                  <span className="rounded border border-line/60 px-1.5 py-0.5 text-[8px] text-content-muted">
                    {style.transitions[1] ?? 'cut'}
                  </span>
                </div>
              </button>

              <div className="flex items-center justify-end gap-0.5 border-t border-line/60 px-1.5 py-1">
                <Action label="Duplicate" onClick={() => onDuplicate(style)}>
                  <Copy aria-hidden className="h-3 w-3" />
                </Action>
                <Action label="Export JSON" onClick={() => onExport(style)}>
                  <Download aria-hidden className="h-3 w-3" />
                </Action>
                {!style.builtIn ? (
                  <>
                    <Action label="Rename" onClick={() => onRename(style)}>
                      <Pencil aria-hidden className="h-3 w-3" />
                    </Action>
                    <Action label="Delete" onClick={() => onDelete(style)} danger>
                      <Trash2 aria-hidden className="h-3 w-3" />
                    </Action>
                  </>
                ) : null}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function Action({
  label,
  onClick,
  danger = false,
  children,
}: {
  label: string
  onClick: () => void
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'rounded p-1.5 text-content-faint transition hover:bg-white/5',
        danger ? 'hover:text-danger' : 'hover:text-white',
      )}
    >
      {children}
    </button>
  )
}
