export type TransportAction = 'toggle' | 'play' | 'pause' | 'back' | 'forward'

type TransportHandler = (action: TransportAction) => void

let active: TransportHandler | null = null

/** The editor registers one Player; timeline shortcuts forward transport keys here. */
export function registerPlayerTransport(handler: TransportHandler): () => void {
  active = handler
  return () => {
    if (active === handler) active = null
  }
}

export function sendPlayerTransport(action: TransportAction): boolean {
  if (!active) return false
  active(action)
  return true
}
