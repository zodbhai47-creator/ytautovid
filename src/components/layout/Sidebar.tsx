import { NavLink } from 'react-router-dom'
import {
  Clapperboard,
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  Palette,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
}

const primaryNav: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/library', label: 'Library', icon: FolderOpen },
  { to: '/styles', label: 'Styles', icon: Palette },
  { to: '/settings', label: 'Settings', icon: Settings2 },
]

export interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <aside
      aria-label="Primary"
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-line/70 bg-[#0a0a10] transition-transform duration-200 lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="flex h-16 items-center justify-between px-5">
        <NavLink to="/" className="group flex items-center gap-2.5" onClick={onClose}>
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-accent/40 bg-accent/10 shadow-glow-sm">
            <Clapperboard aria-hidden className="h-[18px] w-[18px] text-accent-soft" />
          </span>
          <span className="leading-none">
            <span className="block text-[15px] font-extrabold tracking-tight text-white">
              AutoEdit
            </span>
            <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.28em] text-content-faint">
              Studio
            </span>
          </span>
        </NavLink>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-content-muted transition hover:bg-white/5 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="px-3 pt-4">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-content-faint">
          Workspace
        </p>
        <nav className="space-y-1">
          {primaryNav.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition duration-150',
                    isActive
                      ? 'bg-accent/10 text-white'
                      : 'text-content-muted hover:bg-white/[0.04] hover:text-content',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span
                        aria-hidden
                        className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-accent shadow-glow-sm"
                      />
                    ) : null}
                    <Icon
                      aria-hidden
                      className={cn('h-[18px] w-[18px]', isActive ? 'text-accent-soft' : 'text-content-faint')}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="mt-6 px-3">
        <div className="flex items-center gap-2 rounded-lg border border-line/60 bg-panel/50 px-3 py-2.5">
          <Sparkles aria-hidden className="h-4 w-4 shrink-0 text-accent-soft" />
          <p className="text-[11px] leading-snug text-content-muted">
            <span className="font-semibold text-content">AI director</span> plans every cut.
          </p>
        </div>
      </div>

      <div className="mt-auto space-y-3 p-3">
        <div className="rounded-xl border border-line/70 bg-panel/60 p-3">
          <div className="flex items-center gap-2">
            <HardDrive aria-hidden className="h-3.5 w-3.5 text-content-faint" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-content-muted">Local-first</p>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-content-faint">
            Projects, uploads and exports stay in this browser.
          </p>
          <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full w-[2%] rounded-full bg-accent/80" />
          </div>
          <p className="mt-1.5 font-mono text-[10px] text-content-faint">Quota available</p>
        </div>

        <p className="px-1 font-mono text-[10px] text-content-faint">v0.1.0 · Phase 10</p>
      </div>
    </aside>
  )
}
