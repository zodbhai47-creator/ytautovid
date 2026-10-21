import { useNavigate, useLocation } from 'react-router-dom'
import { LogOut, Menu, Search, Settings2 } from 'lucide-react'
import { useAuth } from '@/providers/AuthProvider'
import { useToast } from '@/components/ui'
import { cn } from '@/lib/utils'

const TITLES: Array<{ match: RegExp; title: string }> = [
  { match: /^\/$/, title: 'Dashboard' },
  { match: /^\/library/, title: 'Library' },
  { match: /^\/styles/, title: 'Styles' },
  { match: /^\/settings/, title: 'Settings' },
  { match: /^\/project\//, title: 'Project' },
  { match: /^\/editor\//, title: 'Editor' },
]

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const { logout } = useAuth()
  const title = TITLES.find((entry) => entry.match.test(pathname))?.title ?? 'Studio'

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      toast({ title: 'Signed out locally', description: 'The server session could not be cleared.', variant: 'warning' })
      navigate('/login', { replace: true })
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line/70 bg-void/85 px-4 backdrop-blur-md lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open navigation"
          className="rounded-lg p-1.5 text-content-muted transition hover:bg-white/5 hover:text-white lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-content-faint sm:inline">Studio</span>
          <span aria-hidden className="hidden text-content-faint sm:inline">
            /
          </span>
          <span className="truncate font-semibold text-content">{title}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            toast({
              title: 'Command palette coming soon',
              description: 'Use the sidebar and editor shortcuts for now.',
            })
          }
          className={cn(
            'hidden h-8 items-center gap-2 rounded-lg border border-line bg-panel/60 pl-2.5 pr-2 text-xs text-content-faint transition md:flex',
            'hover:border-line-bright hover:text-content',
          )}
        >
          <Search className="h-3.5 w-3.5" aria-hidden />
          <span>Search</span>
          <span className="kbd ml-2">Ctrl K</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/settings')}
          aria-label="Open settings"
          title="Settings"
          className="rounded-lg p-2 text-content-muted transition hover:bg-white/5 hover:text-white"
        >
          <Settings2 className="h-4 w-4" aria-hidden />
        </button>

        <span aria-hidden className="mx-1 h-5 w-px bg-line" />

        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-[11px] font-extrabold text-accent-soft">
            AE
          </span>
          <div className="hidden leading-tight sm:block">
            <p className="text-xs font-semibold text-content">Private studio</p>
            <p className="text-[10px] text-content-faint">Local workspace</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
            className="ml-1 rounded-lg p-2 text-content-faint transition hover:bg-danger/10 hover:text-danger"
          >
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </header>
  )
}
