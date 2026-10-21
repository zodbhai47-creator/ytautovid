import { useEffect } from 'react'
import { useToast } from '@/components/ui'
import { sendPlayerTransport } from '@/lib/playerTransport'
import { useEditorStore } from '@/stores/editorStore'

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  )
}

/** Timeline keyboard map. Transport keys are forwarded to the editor Player. */
export function useEditorShortcuts(saveNow: () => Promise<void>) {
  const toast = useToast()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return
      const store = useEditorStore.getState()
      if (!store.project?.timeline) return
      const command = event.ctrlKey || event.metaKey

      if (command && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) store.redo()
        else store.undo()
        return
      }
      if (command && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        store.redo()
        return
      }
      if (command && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        const count = store.duplicateSelected()
        if (count > 0) toast({ title: `Duplicated ${count} clip${count === 1 ? '' : 's'}`, variant: 'success' })
        return
      }
      if (command && event.key.toLowerCase() === 'c') {
        if (store.selected.length === 0) return
        event.preventDefault()
        const count = store.copySelected()
        toast({ title: `Copied ${count} clip${count === 1 ? '' : 's'}`, variant: 'info', duration: 1800 })
        return
      }
      if (command && event.key.toLowerCase() === 'v') {
        event.preventDefault()
        const count = store.pasteClipboard()
        if (count > 0) toast({ title: `Pasted ${count} clip${count === 1 ? '' : 's'} at the playhead`, variant: 'success' })
        return
      }
      if (command && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveNow()
        return
      }
      if (!command && (event.code === 'Space' || event.key.toLowerCase() === 'k')) {
        event.preventDefault()
        sendPlayerTransport('toggle')
        return
      }
      if (!command && event.code === 'KeyJ') {
        event.preventDefault()
        sendPlayerTransport('back')
        return
      }
      if (!command && event.code === 'KeyL') {
        event.preventDefault()
        sendPlayerTransport('forward')
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        const count = store.deleteSelected(event.shiftKey)
        if (count > 0) {
          toast({
            title: `${event.shiftKey ? 'Ripple deleted' : 'Deleted'} ${count} clip${count === 1 ? '' : 's'}`,
            variant: 'info',
          })
        }
        return
      }
      if (event.key.toLowerCase() === 's') {
        event.preventDefault()
        const count = store.splitSelected()
        toast({
          title: count > 0 ? `Split ${count} clip${count === 1 ? '' : 's'}` : 'Nothing to split at the playhead',
          variant: count > 0 ? 'success' : 'warning',
          duration: 2000,
        })
        return
      }
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        store.setSnap(!store.snap)
        return
      }
      if (event.key === 'Escape') {
        store.clearSelection()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [saveNow, toast])
}
