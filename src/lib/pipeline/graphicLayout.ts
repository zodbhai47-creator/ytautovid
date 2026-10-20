import type { Aspect, GraphicItem, GraphicTemplate, Rect } from '@/types/timeline'

export type GraphicBoxKey =
  | 'kineticTitle'
  | 'chapterTitle'
  | 'lowerThird'
  | 'statCounter'
  | 'dateStamp'
  | 'quoteCard'
  | 'subscribeCta'

export const GRAPHIC_BOXES: Record<Aspect, Record<GraphicBoxKey, Rect>> = {
  '16:9': {
    kineticTitle: { x: 0.1, y: 0.2, w: 0.76, h: 0.31 },
    chapterTitle: { x: 0.08, y: 0.28, w: 0.64, h: 0.29 },
    lowerThird: { x: 0.055, y: 0.6, w: 0.47, h: 0.18 },
    statCounter: { x: 0.08, y: 0.2, w: 0.36, h: 0.27 },
    dateStamp: { x: 0.07, y: 0.1, w: 0.3, h: 0.1 },
    quoteCard: { x: 0.1, y: 0.16, w: 0.56, h: 0.43 },
    subscribeCta: { x: 0.61, y: 0.08, w: 0.31, h: 0.11 },
  },
  '9:16': {
    kineticTitle: { x: 0.07, y: 0.15, w: 0.86, h: 0.24 },
    chapterTitle: { x: 0.07, y: 0.19, w: 0.86, h: 0.21 },
    lowerThird: { x: 0.06, y: 0.54, w: 0.84, h: 0.14 },
    statCounter: { x: 0.07, y: 0.17, w: 0.7, h: 0.18 },
    dateStamp: { x: 0.06, y: 0.08, w: 0.46, h: 0.075 },
    quoteCard: { x: 0.06, y: 0.15, w: 0.86, h: 0.32 },
    subscribeCta: { x: 0.47, y: 0.06, w: 0.47, h: 0.075 },
  },
  '1:1': {
    kineticTitle: { x: 0.08, y: 0.17, w: 0.84, h: 0.28 },
    chapterTitle: { x: 0.08, y: 0.22, w: 0.78, h: 0.27 },
    lowerThird: { x: 0.06, y: 0.56, w: 0.7, h: 0.16 },
    statCounter: { x: 0.07, y: 0.18, w: 0.55, h: 0.23 },
    dateStamp: { x: 0.06, y: 0.09, w: 0.36, h: 0.09 },
    quoteCard: { x: 0.08, y: 0.16, w: 0.7, h: 0.39 },
    subscribeCta: { x: 0.56, y: 0.08, w: 0.36, h: 0.1 },
  },
  '4:5': {
    kineticTitle: { x: 0.07, y: 0.15, w: 0.86, h: 0.25 },
    chapterTitle: { x: 0.07, y: 0.2, w: 0.82, h: 0.22 },
    lowerThird: { x: 0.06, y: 0.55, w: 0.78, h: 0.15 },
    statCounter: { x: 0.07, y: 0.17, w: 0.66, h: 0.2 },
    dateStamp: { x: 0.06, y: 0.08, w: 0.4, h: 0.08 },
    quoteCard: { x: 0.07, y: 0.15, w: 0.8, h: 0.34 },
    subscribeCta: { x: 0.5, y: 0.07, w: 0.43, h: 0.085 },
  },
}

export const GRAPHIC_ENTER: Record<
  GraphicTemplate,
  { animIn: GraphicItem['animIn']; animOut: GraphicItem['animOut'] }
> = {
  kineticTitle: { animIn: 'none', animOut: 'fade' },
  chapterTitle: { animIn: 'slide-left', animOut: 'slide-down' },
  lowerThird: { animIn: 'slide-up', animOut: 'fade' },
  statCounter: { animIn: 'slide-up', animOut: 'fade' },
  dateStamp: { animIn: 'slide-left', animOut: 'fade' },
  quoteCard: { animIn: 'fade', animOut: 'fade' },
  bulletList: { animIn: 'slide-left', animOut: 'fade' },
  timeline: { animIn: 'wipe', animOut: 'fade' },
  barCompare: { animIn: 'slide-left', animOut: 'fade' },
  callout: { animIn: 'slide-up', animOut: 'fade' },
  progressBar: { animIn: 'fade', animOut: 'fade' },
  highlightBox: { animIn: 'wipe', animOut: 'wipe' },
  splitScreen: { animIn: 'fade', animOut: 'fade' },
  sourceTag: { animIn: 'fade', animOut: 'fade' },
  subscribeCta: { animIn: 'slide-up', animOut: 'fade' },
}
