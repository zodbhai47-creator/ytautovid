import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Clapperboard, Map as MapIcon, MousePointer2, Sparkles } from 'lucide-react'
import { Player } from '@/components/Player'
import { createSampleTimeline, SAMPLE_CLIPS } from '@/lib/hm/sampleTimeline'
import {
  createGraphicsSampleTimeline,
  GRAPHIC_SECONDS,
  MAP_SECONDS,
} from '@/lib/hm/sampleGraphicsTimeline'
import { GRAPHIC_SAMPLES, MAP_SAMPLES } from '@/lib/hm/sampleGraphicsData'
import { SampleFrameSource } from '@/lib/hm/sampleSource'
import { GRAPHIC_LABELS } from '@/lib/hm/graphics'

type Lab = 'motion' | 'graphics'

function rangeLabel(index: number, seconds: number): string {
  const start = index * seconds
  return `${start.toFixed(0)}–${(start + seconds).toFixed(0)}s`
}

export function RenderLabPage() {
  const [lab, setLab] = useState<Lab>('motion')
  const motionTimeline = useMemo(() => createSampleTimeline(), [])
  const graphicsTimeline = useMemo(() => createGraphicsSampleTimeline(), [])
  const timeline = lab === 'motion' ? motionTimeline : graphicsTimeline
  const sources = useMemo(() => new SampleFrameSource(), [])

  useEffect(() => () => sources.destroy(), [sources])

  return (
    <div className="min-h-screen bg-void text-content">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-content-faint transition hover:text-white"
            >
              <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
              Dashboard
            </Link>
            <p className="eyebrow mt-4">Phase 6 · graphics, maps + export source</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white">Render lab</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-content-muted">
              One canvas function drives preview and export. The motion timeline shows every camera
              move and transition; the graphics timeline adds every template plus three map scenes.
              No uploads required.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-success/25 bg-success/[0.07] px-3 py-1.5 text-[10px] font-semibold text-success">
            <Clapperboard aria-hidden className="h-3.5 w-3.5" />
            renderFrame(ctx, timeline, t, sources)
          </div>
        </header>

        <div className="mt-6 inline-flex rounded-lg border border-line/80 bg-panel/55 p-1">
          <button
            type="button"
            onClick={() => setLab('motion')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              lab === 'motion' ? 'bg-accent/20 text-white' : 'text-content-muted hover:text-white'
            }`}
          >
            Motion lab · {motionTimeline.duration.toFixed(0)}s
          </button>
          <button
            type="button"
            onClick={() => setLab('graphics')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              lab === 'graphics' ? 'bg-accent/20 text-white' : 'text-content-muted hover:text-white'
            }`}
          >
            Graphics + maps · {graphicsTimeline.duration.toFixed(0)}s
          </button>
        </div>

        <div className="mt-4">
          <Player key={lab} timeline={timeline} sources={sources} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-content-faint">
          <span className="rounded border border-line bg-panel/70 px-2 py-1 font-mono">J reverse −2×</span>
          <span className="rounded border border-line bg-panel/70 px-2 py-1 font-mono">K pause</span>
          <span className="rounded border border-line bg-panel/70 px-2 py-1 font-mono">L play 1×</span>
          <span className="rounded border border-line bg-panel/70 px-2 py-1 font-mono">Space toggle</span>
          <span className="inline-flex items-center gap-1">
            <MousePointer2 aria-hidden className="h-3 w-3" />
            Scrub or use the keyboard
          </span>
        </div>

        {lab === 'motion' ? (
          <>
            <section className="mt-8">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Shot list</p>
                  <h2 className="mt-1 text-lg font-bold text-white">10 clips · every transition</h2>
                </div>
                <p className="font-mono text-[10px] text-content-faint">
                  {timeline.duration.toFixed(1)}s · {timeline.fps} fps · {timeline.width}×{timeline.height}
                </p>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                {SAMPLE_CLIPS.map((clip, index) => (
                  <div key={clip.label} className="rounded-xl border border-line/70 bg-panel/55 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] text-content-faint">
                        {String(index + 1).padStart(2, '0')}
                      </p>
                      <span className="rounded border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] text-accent-soft">
                        {clip.transition}
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-bold text-white">{clip.label}</p>
                    <p className="mt-1 font-mono text-[9px] text-content-faint">{clip.motion}</p>
                  </div>
                ))}
              </div>
            </section>
            <section className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                ['Deterministic', 'Every camera move is a pure function of t. Shake uses sine/cosine, not randomness.'],
                ['One source of truth', 'The canvas reads Timeline JSON directly. Captions hard-cut with an active-word colour.'],
                ['Preview-ready', 'Videos are pooled per asset; the next two upcoming clips preload before they appear.'],
              ].map(([title, body]) => (
                <div key={title} className="rounded-xl border border-line/70 bg-panel/40 p-4">
                  <p className="text-xs font-bold text-white">{title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-content-muted">{body}</p>
                </div>
              ))}
            </section>
          </>
        ) : (
          <>
            <section className="mt-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Graphics</p>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {GRAPHIC_SAMPLES.length} templates · staggered in 2 s slots
                  </h2>
                </div>
                <p className="font-mono text-[10px] text-content-faint">
                  maps start at {GRAPHIC_SECONDS * GRAPHIC_SAMPLES.length}s
                </p>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {GRAPHIC_SAMPLES.map((sample, index) => (
                  <div key={sample.template} className="rounded-xl border border-line/70 bg-panel/55 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] text-content-faint">
                        {String(index + 1).padStart(2, '0')} · {rangeLabel(index, GRAPHIC_SECONDS)}
                      </p>
                      <span className="rounded border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] text-accent-soft">
                        {sample.animIn}
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-bold text-white">{GRAPHIC_LABELS[sample.template]}</p>
                    <p className="mt-1 text-[10px] leading-relaxed text-content-muted">{sample.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-8">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Maps</p>
                  <h2 className="mt-1 flex items-center gap-2 text-lg font-bold text-white">
                    <MapIcon aria-hidden className="h-4 w-4 text-accent" />
                    3 projections · bundled Natural Earth
                  </h2>
                </div>
                <p className="font-mono text-[10px] text-content-faint">keyframes are item-local</p>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {MAP_SAMPLES.map((sample, index) => (
                  <div key={sample.label} className="rounded-xl border border-line/70 bg-panel/55 p-3">
                    <p className="font-mono text-[10px] text-content-faint">
                      {String(index + 1).padStart(2, '0')} · {rangeLabel(index, MAP_SECONDS)}
                    </p>
                    <p className="mt-2 text-xs font-bold text-white">{sample.label}</p>
                    <p className="mt-1 text-[10px] leading-relaxed text-content-muted">{sample.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                ['Pure overlays', 'All templates read local time and easeOutCubic; no random state between frames.'],
                ['Map camera', 'Mercator, Natural Earth and orthographic globes interpolate centre and zoom.'],
                ['Export source', 'ExportSource decodes with MediaBunny and pre-warms frames before renderFrame.'],
              ].map(([title, body]) => (
                <div key={title} className="rounded-xl border border-line/70 bg-panel/40 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-white">
                    <Sparkles aria-hidden className="h-3.5 w-3.5 text-accent" />
                    {title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-content-muted">{body}</p>
                </div>
              ))}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
