import type { BookDto, ReadingStatus } from '@bookshelf/shared'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-14" -> "14 Dec 2026" (no time zones involved). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

export function authorNames(book: Pick<BookDto, 'authors'>): string {
  const names = book.authors.map((a) => a.name)
  if (names.length <= 2) return names.join(' and ')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** "Book 2 of Percy Jackson" style line, or null. */
export function seriesLine(book: Pick<BookDto, 'series' | 'seriesPosition'>): string | null {
  if (!book.series) return null
  return book.seriesPosition != null
    ? `Book ${formatPosition(book.seriesPosition)} of ${book.series.name}`
    : `Part of ${book.series.name}`
}

export function formatPosition(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '')
}

/** Short words for the status, as a kid would say them. */
export const STATUS_WORDS: Record<ReadingStatus, string> = {
  reading: 'Reading now',
  want: 'Want to read',
  finished: 'Finished',
  dnf: 'Stopped reading',
}

export function possessive(name: string): string {
  return name.endsWith('s') ? `${name}’` : `${name}’s`
}
