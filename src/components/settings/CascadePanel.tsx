import { useState, type DragEvent } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button, Input, Select, Toggle, useToast } from '@/components/ui'
import {
  AI_PROVIDER_IDS,
  DEFAULT_CASCADE,
  DEFAULT_VISION,
  providerMeta,
  type CascadeEntry,
  type VisionChoice,
} from '@/components/settings/catalog'
import { VisionPanel } from '@/components/settings/VisionPanel'
import { useLocalState } from '@/hooks/useLocalState'
import type { ModelInfo, ProviderId } from '@/lib/providers'
import { cn } from '@/lib/utils'
import { nanoid } from 'nanoid'

export interface CascadePanelProps {
  models: Partial<Record<ProviderId, ModelInfo[]>>
  modelErrors: Partial<Record<ProviderId, string>>
  modelsLoading: boolean
}

const MAX_ENTRIES = 12

function isAiProvider(value: unknown): value is ProviderId {
  return typeof value === 'string' && (AI_PROVIDER_IDS as string[]).includes(value)
}

function validateCascade(value: unknown): CascadeEntry[] | null {
  if (!Array.isArray(value)) return null
  const entries = value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string' || !isAiProvider(record.providerId)) return []
    return [
      {
        id: record.id,
        providerId: record.providerId,
        model: typeof record.model === 'string' ? record.model : '',
        enabled: record.enabled !== false,
      },
    ]
  })
  return entries.length > 0 ? entries.slice(0, MAX_ENTRIES) : null
}

function validateVision(value: unknown): VisionChoice | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (!isAiProvider(record.providerId)) return null
  return {
    providerId: record.providerId,
    model: typeof record.model === 'string' ? record.model : '',
  }
}

export function CascadePanel({ models, modelErrors, modelsLoading }: CascadePanelProps) {
  const toast = useToast()
  const cascade = useLocalState<CascadeEntry[]>('ae.cascade.v1', DEFAULT_CASCADE, validateCascade)
  const vision = useLocalState<VisionChoice>('ae.vision.v1', DEFAULT_VISION, validateVision)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)

  const entries = cascade.value

  const update = (id: string, patch: Partial<CascadeEntry>) => {
    cascade.setValue((current) => current.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)))
  }

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= entries.length) return
    cascade.setValue((current) => {
      const next = [...current]
      const [moved] = next.splice(from, 1)
      if (moved) next.splice(to, 0, moved)
      return next
    })
  }

  const remove = (id: string) => {
    cascade.setValue((current) => current.filter((entry) => entry.id !== id))
  }

  const add = () => {
    if (entries.length >= MAX_ENTRIES) return
    cascade.setValue((current) => [
      ...current,
      { id: nanoid(8), providerId: 'anthropic', model: '', enabled: true },
    ])
  }

  const handleDrop = (event: DragEvent<HTMLLIElement>, index: number) => {
    event.preventDefault()
    if (dragIndex !== null) move(dragIndex, index)
    setDragIndex(null)
    setOverIndex(null)
  }

  const enabled = entries.filter((entry) => entry.enabled).length

  return (
    <div className="mt-5 animate-fade-in space-y-4">
      <div className="rounded-xl border border-line/80 bg-panel">
        <div className="flex flex-col gap-3 border-b border-line/70 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div>
            <h2 className="text-sm font-bold text-white">Fallback order</h2>
            <p className="mt-0.5 text-xs text-content-muted">
              Tried top to bottom. Auth failures skip a provider; timeouts retry once.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full border border-line bg-void/50 px-2 py-1 font-mono text-[10px] text-content-faint">
              {enabled}/{entries.length} on
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                cascade.reset()
                vision.reset()
                toast({ title: 'Cascade reset', description: 'Back to the shipped defaults.' })
              }}
              title="Reset cascade and vision model"
            >
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </div>

        {entries.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-content-faint">
            No entries. Add one to give the director a model to call.
          </p>
        ) : (
          <ol className="divide-y divide-line/60">
            {entries.map((entry, index) => {
              const meta = providerMeta(entry.providerId)
              const listId = `models-${entry.id}`
              const options = models[entry.providerId] ?? []
              const known = options.some((model) => model.id === entry.model)
              const error = modelErrors[entry.providerId]

              return (
                <li
                  key={entry.id}
                  draggable
                  onDragStart={(event) => {
                    const target = event.target as HTMLElement
                    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(target.tagName)) {
                      event.preventDefault()
                      return
                    }
                    setDragIndex(index)
                  }}
                  onDragEnd={() => {
                    setDragIndex(null)
                    setOverIndex(null)
                  }}
                  onDragOver={(event) => {
                    event.preventDefault()
                    setOverIndex(index)
                  }}
                  onDrop={(event) => handleDrop(event, index)}
                  className={cn(
                    'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2 px-4 py-3 transition sm:flex sm:flex-nowrap sm:gap-2',
                    dragIndex === index && 'opacity-60',
                    overIndex === index && dragIndex !== index && 'bg-accent/[0.06]',
                    !entry.enabled && 'opacity-55',
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <GripVertical
                      aria-hidden
                      className="h-4 w-4 shrink-0 cursor-grab text-content-faint/50"
                    />
                    <span className="w-4 shrink-0 font-mono text-[10px] text-content-faint">
                      {index + 1}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-gradient-to-br text-[10px] font-extrabold',
                        meta.tone,
                      )}
                    >
                      {meta.mark}
                    </span>
                  </span>

                  <Select
                    aria-label={`Provider for entry ${index + 1}`}
                    value={entry.providerId}
                    onChange={(event) => update(entry.id, { providerId: event.target.value as ProviderId, model: '' })}
                    options={AI_PROVIDER_IDS.map((id) => ({ value: id, label: providerMeta(id).name }))}
                    containerClassName="min-w-0 sm:w-[205px] sm:shrink-0"
                  />

                  <Input
                    aria-label={`Model for entry ${index + 1}`}
                    value={entry.model}
                    onChange={(event) => update(entry.id, { model: event.target.value })}
                    placeholder={options[0]?.id ?? 'Model id'}
                    list={listId}
                    spellCheck={false}
                    className="font-mono text-xs"
                    containerClassName="col-span-2 min-w-0 sm:col-span-1 sm:flex-1"
                    hint={
                      error
                        ? error
                        : entry.model && !known
                          ? 'Custom id — sent exactly as typed'
                          : 'Free text. Pick a suggestion or type any model id.'
                    }
                  />
                  <datalist id={listId}>
                    {options.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.label}
                      </option>
                    ))}
                  </datalist>

                  <div className="col-span-2 flex items-center justify-end gap-1.5 sm:col-span-1 sm:ml-auto">
                    <button
                      type="button"
                      onClick={() => move(index, index - 1)}
                      disabled={index === 0}
                      aria-label={`Move entry ${index + 1} up`}
                      className="rounded-md p-1.5 text-content-faint transition hover:bg-white/5 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp aria-hidden className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, index + 1)}
                      disabled={index === entries.length - 1}
                      aria-label={`Move entry ${index + 1} down`}
                      className="rounded-md p-1.5 text-content-faint transition hover:bg-white/5 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown aria-hidden className="h-3.5 w-3.5" />
                    </button>
                    <Toggle
                      checked={entry.enabled}
                      hideLabel
                      label={`Enable entry ${index + 1}`}
                      onChange={(checked) => update(entry.id, { enabled: checked })}
                    />
                    <button
                      type="button"
                      onClick={() => remove(entry.id)}
                      aria-label={`Remove entry ${index + 1}`}
                      className="rounded-md p-1.5 text-content-faint transition hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 aria-hidden className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-4 py-3">
          <p className="text-[10px] leading-relaxed text-content-faint">
            {modelsLoading
              ? 'Loading model lists…'
              : 'Drag rows or use the arrows. Model lists come from each provider’s own endpoint.'}
          </p>
          <Button size="sm" variant="secondary" onClick={add} disabled={entries.length >= MAX_ENTRIES}>
            <Plus aria-hidden className="h-3.5 w-3.5" />
            Add entry
          </Button>
        </div>
      </div>

      <VisionPanel value={vision.value} models={models} onChange={vision.setValue} />
    </div>
  )
}
