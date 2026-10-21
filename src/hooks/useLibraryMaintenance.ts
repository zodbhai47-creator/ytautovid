import { useState } from 'react'
import type { Project } from '@/types/timeline'
import { useToast } from '@/components/ui'
import {
  clearStockCache,
  deleteProject,
  getBlob,
  storageErrorMessage,
} from '@/lib/db'
import { deleteExport } from '@/lib/export/store'
import { downloadBlob } from '@/lib/export/download'
import { fileBaseName } from '@/lib/export/options'
import type { LibraryExport } from '@/lib/libraryExports'
import {
  deleteCopy,
  EMPTY_DELETE_REQUEST,
  type DeleteRequest,
} from '@/lib/libraryDelete'
import { formatBytes } from '@/lib/utils'

export interface LibraryMaintenanceOptions {
  refresh: () => void
  onDeleted: () => void
}

/** Delete, download and stock-cache actions shared by the library page. */
export function useLibraryMaintenance({ refresh, onDeleted }: LibraryMaintenanceOptions) {
  const toast = useToast()
  const [pendingDelete, setPendingDelete] = useState<DeleteRequest | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [stockConfirm, setStockConfirm] = useState(false)
  const [clearingStock, setClearingStock] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const deleteMeta = deleteCopy(pendingDelete ?? EMPTY_DELETE_REQUEST)

  const requestDelete = (item: Project | LibraryExport) => {
    if ('updatedAt' in item) setPendingDelete({ kind: 'projects', items: [item] })
    else setPendingDelete({ kind: 'exports', items: [item] })
  }

  const requestProjectBulk = (items: Project[]) => {
    if (items.length > 0) setPendingDelete({ kind: 'projects', items })
  }

  const requestExportBulk = (items: LibraryExport[]) => {
    if (items.length > 0) setPendingDelete({ kind: 'exports', items })
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      let results: PromiseSettledResult<unknown>[]
      if (pendingDelete.kind === 'projects') {
        results = await Promise.allSettled(
          pendingDelete.items.map((item) => deleteProject(item.id)),
        )
      } else {
        results = await Promise.allSettled(
          pendingDelete.items.map((item) => deleteExport(item.projectId, item.id)),
        )
      }
      const failures = results.filter(
        (result) => result.status === 'rejected' || result.value === false,
      ).length
      const removed = results.length - failures
      const kind = pendingDelete.kind === 'projects' ? 'project' : 'export'
      setPendingDelete(null)
      onDeleted()
      refresh()
      toast({
        title:
          failures > 0
            ? 'Some items could not be deleted'
            : `${removed} ${kind}${removed === 1 ? '' : 's'} deleted`,
        description:
          failures > 0
            ? `${removed} removed, ${failures} failed. Refresh the library and try again.`
            : `${removed === 1 ? 'The item was' : 'The items were'} removed from this browser.`,
        variant: failures > 0 ? 'warning' : 'success',
      })
    } catch (cause) {
      toast({
        title: 'Could not delete',
        description: storageErrorMessage(cause),
        variant: 'error',
      })
    } finally {
      setDeleting(false)
    }
  }

  const clearStock = async () => {
    setClearingStock(true)
    try {
      const result = await clearStockCache()
      setStockConfirm(false)
      refresh()
      toast({
        title: result.count > 0 ? 'Stock cache cleared' : 'Stock cache is already empty',
        description:
          result.count > 0
            ? `${result.count} file${result.count === 1 ? '' : 's'} · ${formatBytes(
                result.bytes,
              )} reclaimed.`
            : 'No cached stock media was found in this browser.',
        variant: 'success',
      })
    } catch (cause) {
      toast({
        title: 'Could not clear stock cache',
        description: storageErrorMessage(cause),
        variant: 'error',
      })
    } finally {
      setClearingStock(false)
    }
  }

  const download = async (item: LibraryExport) => {
    setDownloadingId(item.id)
    try {
      const blob = await getBlob(item.blobKey)
      if (!blob) throw new Error('The saved file is missing from this browser.')
      downloadBlob(blob, `${fileBaseName(item.projectName)}.${item.format}`)
      toast({ title: 'Download started', description: `${item.projectName}.${item.format}` })
    } catch (cause) {
      toast({
        title: 'Could not download export',
        description: cause instanceof Error ? cause.message : storageErrorMessage(cause),
        variant: 'error',
      })
    } finally {
      setDownloadingId(null)
    }
  }

  return {
    pendingDelete,
    deleteMeta,
    deleting,
    requestDelete,
    requestProjectBulk,
    requestExportBulk,
    confirmDelete,
    cancelDelete: () => setPendingDelete(null),
    stockConfirm,
    setStockConfirm,
    clearingStock,
    clearStock,
    downloadingId,
    download,
  }
}
