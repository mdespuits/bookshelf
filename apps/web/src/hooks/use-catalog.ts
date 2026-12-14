import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  AuthorDetailDto,
  AuthorDto,
  BookDto,
  BookInput,
  BookUpdateInput,
  SeriesDetailDto,
  SeriesDto,
} from '@bookshelf/shared'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'

export function useBookSearch(q: string) {
  return useQuery({
    queryKey: queryKeys.books(q.trim()),
    queryFn: () => api.get<BookDto[]>('/books', { q: q.trim() }),
    placeholderData: keepPreviousData,
  })
}

export function useBook(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.book(id ?? 0),
    queryFn: () => api.get<BookDto>(`/books/${id}`),
    enabled: !!id,
  })
}

export function useAuthorSearch(q: string) {
  return useQuery({
    queryKey: queryKeys.authors(q.trim()),
    queryFn: () => api.get<AuthorDto[]>('/authors', { q: q.trim() }),
    placeholderData: keepPreviousData,
  })
}

export function useAuthor(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.author(id ?? 0),
    queryFn: () => api.get<AuthorDetailDto>(`/authors/${id}`),
    enabled: !!id,
  })
}

export function useSeriesSearch(q: string) {
  return useQuery({
    queryKey: queryKeys.seriesSearch(q.trim()),
    queryFn: () => api.get<SeriesDto[]>('/series', { q: q.trim() }),
    placeholderData: keepPreviousData,
  })
}

export function useSeries(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.series(id ?? 0),
    queryFn: () => api.get<SeriesDetailDto>(`/series/${id}`),
    enabled: !!id,
  })
}

/** Invalidate everything a book change can show up in. */
function invalidateCatalog(qc: ReturnType<typeof useQueryClient>) {
  for (const key of [['books'], ['authors'], ['series'], ['entries']]) void qc.invalidateQueries({ queryKey: key })
}

export function useCreateBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: BookInput) => api.post<BookDto>('/books', input),
    onSuccess: (book) => {
      qc.setQueryData(queryKeys.book(book.id), book)
      invalidateCatalog(qc)
    },
  })
}

export function useUpdateBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: BookUpdateInput & { id: number }) => api.patch<BookDto>(`/books/${id}`, input),
    onSuccess: (book) => {
      qc.setQueryData(queryKeys.book(book.id), book)
      invalidateCatalog(qc)
    },
  })
}
