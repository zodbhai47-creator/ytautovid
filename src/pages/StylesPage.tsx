import { useMemo, useRef, useState, type ReactNode } from 'react'
import { FileJson, Pencil, Plus, Sparkles, Upload } from 'lucide-react'
import type { EditStyle } from '@/types/style'
import { Button, ConfirmDialog, Input, Modal, useToast } from '@/components/ui'
import { deleteCustomStyle, saveCustomStyle } from '@/lib/editor/customStyles'
import { allStyles } from '@/lib/stylePresets'
import { BUILT_IN_EDIT_STYLES } from '@/lib/styles/styleCatalog'
import { exportStyleFile, readStyleFile } from '@/lib/styles/styleFiles'
import { buildStyleSampleTimeline } from '@/lib/styles/styleSample'
import { ReferenceLearnDrawer } from '@/components/styles/ReferenceLearnDrawer'
import { StyleLibrary } from '@/components/styles/StyleLibrary'
import { StyleStudioEditor } from '@/components/styles/StyleStudioEditor'
import { StyleStudioPreview } from '@/components/styles/StyleStudioPreview'

function initialStyle(): EditStyle {
  return structuredClone(BUILT_IN_EDIT_STYLES[0]!)
}

export function StylesPage() {
  const toast = useToast()
  const [styles, setStyles] = useState<EditStyle[]>(() => allStyles())
  const [selectedId, setSelectedId] = useState(BUILT_IN_EDIT_STYLES[0]!.id)
  const [draft, setDraft] = useState<EditStyle>(initialStyle)
  const [dirty, setDirty] = useState(false)
  const [renameTarget, setRenameTarget] = useState<EditStyle | null>(null)
  const [renameName, setRenameName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<EditStyle | null>(null)
  const [learnOpen, setLearnOpen] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)
  const sampleTimeline = useMemo(() => buildStyleSampleTimeline(draft), [draft])

  const activate = (style: EditStyle) => {
    setSelectedId(style.id)
    setDraft(structuredClone(style))
    setDirty(false)
  }

  const refresh = (selectId?: string) => {
    const next = allStyles()
    setStyles(next)
    const target = next.find((style) => style.id === selectId) ?? next[0]!
    activate(target)
  }

  const selectStyle = (id: string) => {
    const style = styles.find((entry) => entry.id === id)
    if (style) activate(style)
  }

  const updateDraft = (updater: (style: EditStyle) => EditStyle) => {
    setDraft((current) => updater(current))
    setDirty(true)
  }

  const save = () => {
    const exists = styles.some((style) => style.id === draft.id && !style.builtIn)
    const wasBuiltIn = draft.builtIn
    const saved = saveCustomStyle({ ...draft, id: exists ? draft.id : undefined })
    refresh(saved.id)
    toast({
      title: wasBuiltIn ? 'Custom style created' : 'Style saved',
      description: wasBuiltIn ? `"${draft.name}" is now a separate custom style.` : saved.name,
      variant: 'success',
    })
  }

  const duplicate = (style: EditStyle) => {
    const copy = saveCustomStyle({ ...style, id: undefined, name: `${style.name} copy` })
    refresh(copy.id)
    toast({ title: 'Style duplicated', description: copy.name, variant: 'success' })
  }

  const exportStyle = (style: EditStyle) => {
    exportStyleFile(style)
    toast({ title: 'Style exported', description: `${style.name}.json`, variant: 'success' })
  }

  const remove = () => {
    if (!deleteTarget) return
    deleteCustomStyle(deleteTarget.id)
    const next = allStyles()
    setStyles(next)
    if (selectedId === deleteTarget.id) {
      activate(next.find((style) => style.id === selectedId) ?? next[0]!)
    }
    toast({ title: 'Style deleted', description: deleteTarget.name, variant: 'success' })
    setDeleteTarget(null)
  }

  const openRename = (style: EditStyle) => {
    setRenameTarget(style)
    setRenameName(style.name)
  }

  const commitRename = () => {
    const name = renameName.trim()
    if (!renameTarget || !name) return
    const saved = saveCustomStyle({ ...renameTarget, name })
    setStyles(allStyles())
    if (draft.id === saved.id) setDraft((current) => ({ ...current, name }))
    setRenameTarget(null)
    toast({ title: 'Style renamed', description: name, variant: 'success' })
  }

  const createNew = () => {
    const base = styles.find((style) => style.id === selectedId) ?? BUILT_IN_EDIT_STYLES[0]!
    const created = saveCustomStyle({ ...base, id: undefined, name: 'Untitled style' })
    refresh(created.id)
    toast({ title: 'New style created', description: 'Start from the selected preset and make it yours.' })
  }

  const importStyle = async (file: File | null) => {
    if (!file) return
    try {
      const imported = await readStyleFile(file)
      const saved = saveCustomStyle({ ...imported, id: undefined })
      refresh(saved.id)
      toast({ title: 'Style imported', description: saved.name, variant: 'success' })
    } catch (cause) {
      toast({
        title: 'Import failed',
        description: cause instanceof Error ? cause.message : 'That style file could not be read.',
        variant: 'error',
      })
    }
  }

  const learned = (style: EditStyle) => {
    const saved = saveCustomStyle({ ...style, id: undefined })
    refresh(saved.id)
    toast({ title: 'Reference style saved', description: saved.name, variant: 'success' })
  }

  return (
    <div className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6 lg:px-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow">Style studio</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Direct the look, not just the preset.
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-content-muted">
            Eight built-in recipes with genuinely different pacing, B-roll density, motion, transitions,
            grade and captions. Edit every field against a live ten-second sample.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            aria-label="Import style JSON"
            className="sr-only"
            onChange={(event) => {
              void importStyle(event.target.files?.[0] ?? null)
              event.target.value = ''
            }}
          />
          <Button variant="secondary" size="sm" onClick={() => importRef.current?.click()}>
            <Upload aria-hidden className="h-3.5 w-3.5" />
            Import .json
          </Button>
          <Button variant="secondary" size="sm" onClick={createNew}>
            <Plus aria-hidden className="h-3.5 w-3.5" />
            New style
          </Button>
          <Button size="sm" onClick={() => setLearnOpen(true)}>
            <Sparkles aria-hidden className="h-3.5 w-3.5" />
            Learn from reference
          </Button>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)_370px]">
        <StyleLibrary
          styles={styles}
          selectedId={selectedId}
          onSelect={selectStyle}
          onDuplicate={duplicate}
          onRename={openRename}
          onDelete={setDeleteTarget}
          onExport={exportStyle}
        />

        <div className="min-w-0 self-start space-y-3 xl:sticky xl:top-4">
          <section className="rounded-xl border border-line/80 bg-panel p-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="eyebrow">Live preview</p>
                <h2 className="mt-1 text-base font-extrabold text-white">{draft.name || 'Untitled style'}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag>{draft.builtIn ? 'Built-in' : 'Custom'}</Tag>
                <Tag>{draft.aspect}</Tag>
                <Tag>{draft.look.grade}</Tag>
                {dirty ? <Tag accent>Unsaved</Tag> : null}
              </div>
            </div>
            <StyleStudioPreview style={draft} timeline={sampleTimeline} />
            <p className="mt-3 border-t border-line/60 pt-2.5 text-[9px] leading-relaxed text-content-faint">
              The sample is a deterministic ten-second timeline of colour plates. Cuts, B-roll windows,
              camera moves, transitions, grade, letterbox, captions and the accent graphic all come from
              the same style data generation and export will use.
            </p>
          </section>

          <section className="grid gap-2 sm:grid-cols-3">
            <InfoCard
              icon={<Pencil aria-hidden className="h-3.5 w-3.5" />}
              label="Every field"
              text="Pacing, motion, transitions, captions, look, graphics and sound are all editable."
            />
            <InfoCard
              icon={<FileJson aria-hidden className="h-3.5 w-3.5" />}
              label="Portable JSON"
              text="Import and export complete styles with zod validation before anything is saved."
            />
            <InfoCard
              icon={<Sparkles aria-hidden className="h-3.5 w-3.5" />}
              label="Reference learning"
              text="Cut frequency, eight vision frames, colour temperature, letterbox and aspect become a style."
            />
          </section>
        </div>

        <StyleStudioEditor
          draft={draft}
          dirty={dirty}
          isBuiltIn={draft.builtIn}
          onChange={updateDraft}
          onSave={save}
          onReset={() => selectStyle(selectedId)}
          onExport={() => exportStyle(draft)}
        />
      </div>

      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename style"
        description="Only the display name changes. The style recipe stays intact."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button onClick={commitRename} disabled={!renameName.trim()}>Rename</Button>
          </>
        }
      >
        <Input
          label="Style name"
          value={renameName}
          maxLength={80}
          onChange={(event) => setRenameName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commitRename()
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this custom style?"
        description={`"${deleteTarget?.name ?? ''}" will be removed from this browser. Projects that already use it keep their timeline.`}
        confirmLabel="Delete style"
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />

      <ReferenceLearnDrawer open={learnOpen} onClose={() => setLearnOpen(false)} onSave={learned} />
    </div>
  )
}

function Tag({ children, accent = false }: { children: ReactNode; accent?: boolean }) {
  return (
    <span
      className={
        accent
          ? 'rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-300'
          : 'rounded-full border border-line bg-void/40 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-content-faint'
      }
    >
      {children}
    </span>
  )
}

function InfoCard({ icon, label, text }: { icon: ReactNode; label: string; text: string }) {
  return (
    <div className="rounded-lg border border-line/60 bg-panel/60 px-3 py-3">
      <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-content-muted">
        <span className="text-accent-soft">{icon}</span>
        {label}
      </p>
      <p className="mt-1 text-[9px] leading-relaxed text-content-faint">{text}</p>
    </div>
  )
}
