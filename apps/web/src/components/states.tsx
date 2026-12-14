import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/lib/api'

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="divide-y">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-4 py-4">
          <Skeleton className="h-24 w-16 rounded-[4px]" />
          <div className="flex-1 space-y-2 pt-1">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-input px-6 py-10 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <p className="mx-auto mt-1.5 max-w-xs text-[0.95rem] text-muted-foreground">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ error }: { error: unknown }) {
  const message =
    error instanceof ApiError
      ? error.status === 404
        ? 'This page doesn’t exist. It may have been removed.'
        : error.message
      : 'Couldn’t reach the server. Check your connection and try again.'
  return (
    <div role="alert" className="rounded-xl bg-destructive/8 px-5 py-4 text-[0.95rem] text-destructive">
      {message}
    </div>
  )
}
