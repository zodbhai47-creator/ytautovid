import type { GraphicItem, GraphicTemplate } from '@/types/timeline'

export interface GraphicSample {
  template: GraphicTemplate
  label: string
  detail: string
  box: GraphicItem['box']
  props: GraphicItem['props']
  animIn: GraphicItem['animIn']
  animOut: GraphicItem['animOut']
}

export const GRAPHIC_SAMPLES: GraphicSample[] = [
  {
    template: 'lowerThird',
    label: 'Lower third',
    detail: 'Name · role · featured tag',
    box: { x: 0.055, y: 0.62, w: 0.43, h: 0.19 },
    props: { title: 'Maya Chen', subtitle: 'Historian · Author', tag: 'FEATURED' },
    animIn: 'slide-up',
    animOut: 'fade',
  },
  {
    template: 'kineticTitle',
    label: 'Kinetic title',
    detail: 'Word-by-word stagger with one highlighted word',
    box: { x: 0.1, y: 0.24, w: 0.8, h: 0.31 },
    props: { text: 'The city that changed everything', highlight: 'changed', kicker: 'ORIGINS' },
    animIn: 'none',
    animOut: 'fade',
  },
  {
    template: 'chapterTitle',
    label: 'Chapter title',
    detail: 'Chapter marker with a growing accent rail',
    box: { x: 0.08, y: 0.3, w: 0.6, h: 0.32 },
    props: { label: 'Chapter 03', title: 'A new frontier', subtitle: '1900 — 1920' },
    animIn: 'slide-left',
    animOut: 'slide-down',
  },
  {
    template: 'quoteCard',
    label: 'Quote card',
    detail: 'Pull quote with attribution',
    box: { x: 0.1, y: 0.17, w: 0.55, h: 0.43 },
    props: {
      quote: 'The streets were never quiet; they were arguing with the future.',
      author: 'Maya Chen',
    },
    animIn: 'fade',
    animOut: 'fade',
  },
  {
    template: 'statCounter',
    label: 'Stat counter',
    detail: 'Counts up with easeOutCubic',
    box: { x: 0.08, y: 0.23, w: 0.35, h: 0.28 },
    props: { value: 87, suffix: '%', label: 'of residents saw the change', kicker: 'BY 1920' },
    animIn: 'slide-up',
    animOut: 'fade',
  },
  {
    template: 'bulletList',
    label: 'Bullet list',
    detail: 'Staggered list rows',
    box: { x: 0.55, y: 0.17, w: 0.38, h: 0.49 },
    props: {
      title: 'Three forces',
      items: ['Steel and rail', 'A million new arrivals', 'A city rewriting itself'],
    },
    animIn: 'slide-left',
    animOut: 'fade',
  },
  {
    template: 'timeline',
    label: 'Timeline',
    detail: 'Dated milestones along a growing line',
    box: { x: 0.07, y: 0.31, w: 0.86, h: 0.27 },
    props: {
      title: 'A century in five moments',
      items: [
        '1901|First line opens',
        '1920|The boom',
        '1955|The great rebuild',
        '1989|A new skyline',
        '2026|The next chapter',
      ],
    },
    animIn: 'wipe',
    animOut: 'fade',
  },
  {
    template: 'barCompare',
    label: 'Bar compare',
    detail: 'Animated horizontal comparison',
    box: { x: 0.5, y: 0.17, w: 0.43, h: 0.47 },
    props: {
      title: 'Where the money went',
      items: ['Housing|48', 'Industry|31', 'Parks|12', 'Transit|9'],
      suffix: '%',
      highlight: 'Housing',
    },
    animIn: 'slide-left',
    animOut: 'fade',
  },
  {
    template: 'callout',
    label: 'Callout',
    detail: 'Pointer bubble with pulsing marker',
    box: { x: 0.56, y: 0.57, w: 0.3, h: 0.19 },
    props: { title: 'Look closer', text: 'The old station clock still keeps the city’s time.' },
    animIn: 'slide-up',
    animOut: 'fade',
  },
  {
    template: 'progressBar',
    label: 'Progress bar',
    detail: 'Animated percentage fill',
    box: { x: 0.08, y: 0.11, w: 0.5, h: 0.13 },
    props: { label: 'Restoration', value: 72, suffix: '%' },
    animIn: 'fade',
    animOut: 'fade',
  },
  {
    template: 'highlightBox',
    label: 'Highlight box',
    detail: 'Corner brackets with a breathing glow',
    box: { x: 0.57, y: 0.21, w: 0.28, h: 0.34 },
    props: { label: 'Train hall' },
    animIn: 'wipe',
    animOut: 'wipe',
  },
  {
    template: 'splitScreen',
    label: 'Split screen',
    detail: 'Two-sided framing with a VS badge',
    box: { x: 0.04, y: 0.09, w: 0.92, h: 0.7 },
    props: {
      left: '1900',
      right: '2026',
      leftSub: 'Horse and steam',
      rightSub: 'Glass and light',
    },
    animIn: 'fade',
    animOut: 'fade',
  },
  {
    template: 'dateStamp',
    label: 'Date stamp',
    detail: 'Archive-style date badge',
    box: { x: 0.07, y: 0.1, w: 0.3, h: 0.1 },
    props: { date: 'OCT 20, 2026', label: 'Filed' },
    animIn: 'slide-left',
    animOut: 'fade',
  },
  {
    template: 'sourceTag',
    label: 'Source tag',
    detail: 'Credit line with license',
    box: { x: 0.63, y: 0.83, w: 0.32, h: 0.09 },
    props: { source: 'City archive', license: 'CC BY 4.0', author: 'Maya Chen' },
    animIn: 'fade',
    animOut: 'fade',
  },
  {
    template: 'subscribeCta',
    label: 'Subscribe CTA',
    detail: 'Accent pill with a play glyph',
    box: { x: 0.64, y: 0.12, w: 0.28, h: 0.12 },
    props: { label: 'Subscribe for more', handle: '@autoedit.studio' },
    animIn: 'slide-up',
    animOut: 'fade',
  },
]

export const MAP_SAMPLES = [
  { label: 'Mercator · Europe → Asia', detail: 'China highlight · London → Beijing' },
  { label: 'Natural Earth · Americas', detail: 'USA highlight · New York → Los Angeles' },
  { label: 'Globe · Atlantic', detail: 'Brazil highlight · Lisbon → São Paulo' },
]
