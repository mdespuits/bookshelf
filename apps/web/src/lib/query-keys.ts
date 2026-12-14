import type { ReadingStatus } from '@bookshelf/shared'

export const queryKeys = {
  me: ['me'] as const,
  users: ['users'] as const,
  user: (id: number) => ['users', id] as const,
  entries: (userId: number) => ['entries', userId] as const,
  entriesFiltered: (userId: number, filter: { status?: ReadingStatus; bookId?: number }) =>
    ['entries', userId, filter] as const,
  books: (q: string) => ['books', 'search', q] as const,
  book: (id: number) => ['books', id] as const,
  authors: (q: string) => ['authors', 'search', q] as const,
  author: (id: number) => ['authors', id] as const,
  seriesSearch: (q: string) => ['series', 'search', q] as const,
  series: (id: number) => ['series', id] as const,
}
