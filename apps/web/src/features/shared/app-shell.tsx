import { Link, useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { signOut, useSession } from '~/lib/auth-client'
import { useAssetEvents } from '~/lib/ws-client'
import { ThemeToggle } from './theme-toggle'

export function AppShell({ children }: { children: ReactNode }) {
  const { data: session } = useSession()
  const navigate = useNavigate()
  useAssetEvents(session?.user?.id ?? null)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <Link to="/library" className="text-base font-semibold tracking-tight">
          Asset Locker
        </Link>
        <div className="flex items-center gap-2 text-sm text-muted">
          {session?.user ? <span className="hidden sm:inline">{session.user.email}</span> : null}
          <ThemeToggle />
          {session?.user ? (
            <button
              type="button"
              onClick={async () => {
                await signOut()
                await navigate({ to: '/login' })
              }}
              className="rounded-md px-2 py-1 hover:bg-muted/10"
            >
              Sign out
            </button>
          ) : null}
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  )
}
