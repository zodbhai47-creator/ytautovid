import type { Project } from '@/types/timeline'

export interface StatusMeta {
  label: string
  dot: string
  text: string
  border: string
}

export const PROJECT_STATUS: Record<Project['status'], StatusMeta> = {
  draft: {
    label: 'Draft',
    dot: 'bg-warning',
    text: 'text-warning',
    border: 'border-warning/30 bg-warning/10',
  },
  generating: {
    label: 'Generating',
    dot: 'bg-accent animate-pulse',
    text: 'text-accent-soft',
    border: 'border-accent/40 bg-accent/10',
  },
  ready: {
    label: 'Ready',
    dot: 'bg-success',
    text: 'text-success',
    border: 'border-success/30 bg-success/10',
  },
  error: {
    label: 'Needs attention',
    dot: 'bg-danger',
    text: 'text-danger',
    border: 'border-danger/40 bg-danger/10',
  },
}
