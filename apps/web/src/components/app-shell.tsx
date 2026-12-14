import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { BookOpen, CircleUser, Plus, Users } from 'lucide-react'
import { useMe } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

type Item = { to: string; label: string; icon: typeof BookOpen; end?: boolean }

function useNavItems(): Item[] {
  const { data: me } = useMe()
  return [
    { to: '/', label: 'My books', icon: BookOpen, end: true },
    { to: '/add', label: 'Add book', icon: Plus },
    ...(me?.isAdmin ? [{ to: '/people', label: 'People', icon: Users }] : []),
    { to: '/settings', label: 'Me', icon: CircleUser },
  ]
}

export function AppShell() {
  const items = useNavItems()
  return (
    <div className="min-h-dvh md:flex">
      {/* Side rail on tablets and up */}
      <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-1 border-r px-3 py-6 md:flex">
        <Wordmark className="mb-6 px-3" />
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex h-11 items-center gap-3 rounded-lg px-3 text-[0.95rem] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                isActive && 'bg-cloth-soft text-cloth hover:bg-cloth-soft hover:text-cloth',
              )
            }
          >
            <item.icon className="size-5" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-10 md:pt-10 md:pb-16">
        <Outlet />
      </main>

      {/* Bottom tab bar on phones */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto flex max-w-md">
          {items.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium text-muted-foreground',
                    isActive && 'text-cloth',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', isActive && 'bg-cloth-soft')}>
                      <item.icon className="size-5" aria-hidden />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-lg font-bold tracking-tight text-cloth', className)}>
      <img src="/favicon.svg" alt="" className="size-7" />
      Bookshelf
    </span>
  )
}

export function PageHeader({ title, description, action, back }: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  back?: ReactNode
}) {
  return (
    <header className="mb-6">
      {back && <div className="-ml-2 mb-2">{back}</div>}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-balance md:text-4xl">{title}</h1>
          {description && <p className="mt-1.5 text-[0.95rem] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}
