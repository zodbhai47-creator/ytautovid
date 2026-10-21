import type { Project } from '@/types/timeline'
import type { LibraryExport } from '@/lib/libraryExports'

export type DeleteRequest =
  | { kind: 'projects'; items: Project[] }
  | { kind: 'exports'; items: LibraryExport[] }

export const EMPTY_DELETE_REQUEST: DeleteRequest = { kind: 'projects', items: [] }

function quoteList(names: string[]): string {
  const unique = [...new Set(names)]
  if (unique.length === 0) return 'the selected items'
  if (unique.length === 1) return `"${unique[0]}"`
  if (unique.length === 2) return `"${unique[0]}" and "${unique[1]}"`
  return `"${unique[0]}", "${unique[1]}" and ${unique.length - 2} more`
}

export function deleteCopy(request: DeleteRequest): {
  title: string
  description: string
  confirmLabel: string
} {
  if (request.kind === 'projects') {
    const count = request.items.length
    return {
      title: count === 1 ? 'Delete this project?' : `Delete ${count} projects?`,
      description: `The uploaded media, timeline and saved exports for ${quoteList(
        request.items.map((item) => item.name),
      )} will be removed from this browser. This cannot be undone.`,
      confirmLabel: count === 1 ? 'Delete project' : `Delete ${count} projects`,
    }
  }
  const count = request.items.length
  return {
    title: count === 1 ? 'Delete this export?' : `Delete ${count} exports?`,
    description: `The saved ${count === 1 ? 'file' : 'files'} for ${quoteList(
      request.items.map((item) => `${item.projectName} (${item.format.toUpperCase()})`),
    )} will be removed. Project timelines and source media stay intact.`,
    confirmLabel: count === 1 ? 'Delete export' : `Delete ${count} exports`,
  }
}
