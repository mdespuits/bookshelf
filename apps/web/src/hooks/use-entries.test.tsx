import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { todayIso, type EntryDto } from '@bookshelf/shared'
import { queryKeys } from '@/lib/query-keys'
import { groupByStatus, useUpdateEntry } from './use-entries'

const entry = (over: Partial<EntryDto> = {}): EntryDto => ({
  id: 1, userId: 5, status: 'want', dateStarted: null, dateFinished: null, rating: null, notes: null,
  updatedAt: '2026-12-14T00:00:00Z',
  book: { id: 9, title: 'Holes', authors: [], series: null, seriesPosition: null, pageCount: null, coverUrl: null, createdById: 5 },
  ...over,
})

function setup(initial: EntryDto[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  qc.setQueryData(queryKeys.entries(5), initial)
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  return { qc, ...renderHook(() => useUpdateEntry(5), { wrapper }) }
}

afterEach(() => vi.restoreAllMocks())

describe('useUpdateEntry', () => {
  it('optimistically moves the book to Reading with today as the start date', async () => {
    let resolve!: (r: Response) => void
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise((r) => { resolve = r }))
    const { qc, result } = setup([entry()])

    act(() => result.current.mutate({ id: 1, status: 'reading' }))
    await waitFor(() =>
      expect(qc.getQueryData<EntryDto[]>(queryKeys.entries(5))![0]).toMatchObject({ status: 'reading', dateStarted: todayIso() }),
    )
    resolve(new Response(JSON.stringify(entry({ status: 'reading', dateStarted: todayIso() })), { status: 200 }))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('rolls back when the server rejects the change', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ message: 'Nope' }), { status: 403 }))
    const { qc, result } = setup([entry()])
    act(() => result.current.mutate({ id: 1, status: 'finished' }))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(qc.getQueryData<EntryDto[]>(queryKeys.entries(5))![0].status).toBe('want')
  })
})

describe('groupByStatus', () => {
  it('buckets entries by status', () => {
    const g = groupByStatus([entry(), entry({ id: 2, status: 'reading' }), entry({ id: 3, status: 'reading' })])
    expect(g.reading).toHaveLength(2)
    expect(g.want).toHaveLength(1)
    expect(g.finished).toHaveLength(0)
  })
})
