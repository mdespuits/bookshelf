import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  applyStatusDates,
  todayIso,
  type EntryCreateInput,
  type EntryDto,
  type EntryUpdateInput,
  type ReadingStatus,
} from '@bookshelf/shared'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'

/** All of a user's entries; screens filter by status client-side so tab switches are instant. */
export function useEntries(userId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.entries(userId ?? 0),
    queryFn: () => api.get<EntryDto[]>(`/users/${userId}/entries`),
    enabled: !!userId,
  })
}

export function groupByStatus(entries: EntryDto[] = []): Record<ReadingStatus, EntryDto[]> {
  const groups: Record<ReadingStatus, EntryDto[]> = { reading: [], want: [], finished: [], dnf: [] }
  for (const e of entries) groups[e.status].push(e)
  return groups
}

/** The entry for one book on one user's shelf, if any. */
export function useEntryForBook(userId: number | undefined, bookId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.entriesFiltered(userId ?? 0, { bookId }),
    queryFn: async () =>
      (await api.get<EntryDto[]>(`/users/${userId}/entries`, { bookId }))[0] ?? null,
    enabled: !!userId && !!bookId,
  })
}

export function useAddEntry(userId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: EntryCreateInput) => api.post<EntryDto>(`/users/${userId}/entries`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.entries(userId) }),
  })
}

/**
 * Update an entry. Status/date changes are applied optimistically to the shelf
 * (including the auto-stamped dates) and rolled back if the server says no.
 */
export function useUpdateEntry(userId: number) {
  const qc = useQueryClient()
  const key = queryKeys.entries(userId)
  return useMutation({
    mutationFn: ({ id, ...input }: EntryUpdateInput & { id: number }) => api.patch<EntryDto>(`/entries/${id}`, input),
    onMutate: async ({ id, ...input }) => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<EntryDto[]>(key)
      qc.setQueryData<EntryDto[]>(key, (list) =>
        list?.map((e) => {
          if (e.id !== id) return e
          const merged = { ...e, ...input, status: input.status ?? e.status } as EntryDto
          return input.status && input.status !== e.status ? applyStatusDates(merged, todayIso()) : merged
        }),
      )
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['entries', userId] }),
  })
}

export function useRemoveEntry(userId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/entries/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['entries', userId] }),
  })
}
