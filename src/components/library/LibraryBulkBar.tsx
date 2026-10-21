import { CheckSquare, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui'

export interface LibraryBulkBarProps {
  scope: 'projects' | 'exports'
  selected: number
  visible: number
  allSelected: boolean
  onSelectAll: () => void
  onClear: () => void
  onDelete: () => void
}

export function LibraryBulkBar({
  scope,
  selected,
  visible,
  allSelected,
  onSelectAll,
  onClear,
  onDelete,
}: LibraryBulkBarProps) {
  const noun = scope === 'projects' ? 'project' : 'export'

  return (
    <div
      className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-accent/30 bg-accent/[0.07] px-3 py-2.5"
      role="status"
      aria-live="polite"
    >
      <CheckSquare aria-hidden className="h-4 w-4 text-accent-soft" />
      <p className="mr-auto text-xs font-semibold text-content">
        {selected > 0
          ? `${selected} ${noun}${selected === 1 ? '' : 's'} selected`
          : `Select ${scope} to delete`}
      </p>
      <Button
        size="sm"
        variant="ghost"
        onClick={allSelected ? onClear : onSelectAll}
        disabled={visible === 0}
      >
        {allSelected ? 'Clear all' : `Select all ${visible}`}
      </Button>
      <Button size="sm" variant="ghost" onClick={onClear} disabled={selected === 0}>
        Clear
      </Button>
      <Button size="sm" variant="danger" onClick={onDelete} disabled={selected === 0}>
        <Trash2 aria-hidden className="h-3.5 w-3.5" />
        Delete selected
      </Button>
    </div>
  )
}
