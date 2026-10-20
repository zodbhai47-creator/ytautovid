import { Copy, Eye, Plus, Sparkles, Upload } from 'lucide-react'
import { Button, useToast } from '@/components/ui'
import { cn } from '@/lib/utils'

interface StylePreset {
  name: string
  aspect: '16:9' | '9:16'
  beat: string
  broll: string
  graphics: string
  captions: string
  look: string
  preview: string
  accent: string
}

const presets: StylePreset[] = [
  {
    name: 'Documentary Clean',
    aspect: '16:9',
    beat: '3.5 s beats',
    broll: '70% B-roll',
    graphics: 'Medium',
    captions: '44 px · white',
    look: 'Matte',
    preview: 'from-slate-700 via-slate-800 to-zinc-950',
    accent: 'bg-slate-300',
  },
  {
    name: 'History Archive',
    aspect: '16:9',
    beat: '4 s beats',
    broll: '80% B-roll',
    graphics: 'Medium · maps',
    captions: '44 px · white',
    look: 'Vintage',
    preview: 'from-amber-900 via-stone-800 to-stone-950',
    accent: 'bg-amber-300',
  },
  {
    name: 'YouTube Explainer',
    aspect: '16:9',
    beat: '2.5 s beats',
    broll: '60% B-roll',
    graphics: 'High',
    captions: '46 px · lime word',
    look: 'Punchy',
    preview: 'from-fuchsia-700 via-purple-800 to-indigo-950',
    accent: 'bg-lime-300',
  },
  {
    name: 'Fast Shorts',
    aspect: '9:16',
    beat: '1.8 s beats',
    broll: '55% B-roll',
    graphics: 'Medium',
    captions: '64 px · upper',
    look: 'Punchy',
    preview: 'from-rose-600 via-fuchsia-800 to-purple-950',
    accent: 'bg-yellow-300',
  },
  {
    name: 'Podcast Clips',
    aspect: '9:16',
    beat: '4 s beats',
    broll: '15% B-roll',
    graphics: 'Low',
    captions: '60 px · white',
    look: 'None',
    preview: 'from-emerald-800 via-teal-900 to-slate-950',
    accent: 'bg-emerald-300',
  },
  {
    name: 'Cinematic Story',
    aspect: '16:9',
    beat: '4.5 s beats',
    broll: '75% B-roll',
    graphics: 'Low',
    captions: '40 px · fade',
    look: 'Teal-orange',
    preview: 'from-cyan-800 via-sky-900 to-slate-950',
    accent: 'bg-orange-300',
  },
  {
    name: 'Business / Finance',
    aspect: '16:9',
    beat: '3 s beats',
    broll: '55% B-roll',
    graphics: 'High · stats',
    captions: '44 px · pill',
    look: 'Cool',
    preview: 'from-blue-700 via-indigo-900 to-slate-950',
    accent: 'bg-sky-300',
  },
  {
    name: 'Minimal',
    aspect: '16:9',
    beat: '5 s beats',
    broll: '30% B-roll',
    graphics: 'Low',
    captions: '42 px · white',
    look: 'None',
    preview: 'from-neutral-600 via-neutral-800 to-neutral-950',
    accent: 'bg-neutral-200',
  },
]

export function StylesPage() {
  const toast = useToast()
  const phaseNote = () =>
    toast({
      title: 'Style Studio arrives in Phase 10',
      description: 'Presets are read-only for now. Duplicating, editing and reference learning come next.',
    })

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Look &amp; feel</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Styles</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-content-muted">
            A style is a full editing recipe: pacing, captions, motion, graphics, grade and sound.
            Every rule stays editable per project.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={phaseNote}>
            <Upload aria-hidden className="h-4 w-4" />
            Import .json
          </Button>
          <Button onClick={phaseNote}>
            <Plus aria-hidden className="h-4 w-4" />
            New style
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {presets.map((preset) => (
          <article
            key={preset.name}
            className="group overflow-hidden rounded-xl border border-line/80 bg-panel transition duration-200 hover:border-line-bright hover:shadow-panel"
          >
            <div className={cn('relative h-32 overflow-hidden bg-gradient-to-br', preset.preview)}>
              <div aria-hidden className="absolute inset-0 bg-grid opacity-25" />
              <div aria-hidden className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />

              <div aria-hidden className="absolute left-4 top-3.5 flex items-center gap-1">
                <span className={cn('h-1 w-6 rounded-full opacity-90', preset.accent)} />
                <span className="h-1 w-2.5 rounded-full bg-white/25" />
                <span className="h-1 w-1.5 rounded-full bg-white/15" />
              </div>

              <span className="absolute right-3 top-3 rounded border border-white/10 bg-black/35 px-1.5 py-0.5 font-mono text-[9px] text-white/80 backdrop-blur">
                {preset.aspect}
              </span>

              <div
                aria-hidden
                className={cn(
                  'absolute inset-x-6 bottom-4 space-y-1.5',
                  preset.aspect === '9:16' && 'inset-x-[35%] bottom-6',
                )}
              >
                <div className="mx-auto h-[7px] w-full rounded-[2px] bg-white/85 shadow" />
                <div className="mx-auto h-[7px] w-3/4 rounded-[2px] bg-white/55" />
              </div>
            </div>

            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-sm font-bold text-white">{preset.name}</h2>
                <span className="shrink-0 rounded-full border border-line bg-void/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-content-faint">
                  Built-in
                </span>
              </div>

              <p className="mt-1.5 font-mono text-[10px] text-content-faint">
                {preset.beat} · {preset.broll} · {preset.graphics}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="rounded-md border border-line/70 bg-void/40 px-2 py-1 text-[10px] text-content-muted">
                  {preset.captions}
                </span>
                <span className="rounded-md border border-line/70 bg-void/40 px-2 py-1 text-[10px] text-content-muted">
                  {preset.look}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-line/60 pt-3">
                <Button size="sm" variant="secondary" className="flex-1" onClick={phaseNote}>
                  <Copy aria-hidden className="h-3.5 w-3.5" />
                  Duplicate
                </Button>
                <Button size="sm" variant="ghost" onClick={phaseNote} aria-label={`Preview ${preset.name}`}>
                  <Eye aria-hidden className="h-3.5 w-3.5" />
                  Preview
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="relative mt-6 overflow-hidden rounded-2xl border border-dashed border-line-bright/70 bg-panel/40 p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-accent/[0.12] blur-[70px]"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent-soft">
              <Sparkles aria-hidden className="h-5 w-5" />
            </span>
            <div>
              <p className="eyebrow">Learn from reference</p>
              <h2 className="mt-1 text-lg font-extrabold tracking-tight text-white">
                Teach AutoEdit a style from any video
              </h2>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-content-muted">
                Upload a reference clip up to three minutes. AutoEdit measures cut frequency, caption
                treatment, grade and aspect, then writes a style you can review.
              </p>
            </div>
          </div>
          <Button variant="secondary" className="shrink-0" onClick={phaseNote}>
            <Upload aria-hidden className="h-4 w-4" />
            Upload reference
          </Button>
        </div>
      </section>
    </div>
  )
}
