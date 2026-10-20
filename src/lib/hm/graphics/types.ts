import type { GraphicItem } from '@/types/timeline'

export type GraphicProps = GraphicItem['props']

export interface PixelBox {
  x: number
  y: number
  w: number
  h: number
}

export interface GraphicTheme {
  accent: string
  ink: string
  muted: string
  faint: string
  panel: string
  panelSoft: string
  stroke: string
  font: string
  mono: string
}

export interface TemplateArgs {
  ctx: CanvasRenderingContext2D
  box: PixelBox
  props: GraphicProps
  local: number
  theme: GraphicTheme
  reveal: number
}

export type TemplateDraw = (args: TemplateArgs) => void
