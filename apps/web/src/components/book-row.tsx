import type { ReactNode } from 'react'
import type { BookDto } from '@bookshelf/shared'
import { authorNames, seriesLine } from '@/lib/format'
import { BookCover } from './book-cover'

/** One book in a list: cover, title, author, series, plus whatever the caller puts underneath. */
export function BookRow({ book, children, aside }: { book: BookDto; children?: ReactNode; aside?: ReactNode }) {
  const series = seriesLine(book)
  return (
    <div className="flex gap-4 py-4">
      <BookCover book={book} />
      <div className="min-w-0 flex-1">
        <p className="text-[1.0625rem] leading-snug font-semibold text-balance">{book.title}</p>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">{authorNames(book)}</p>
        {series && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{series}</p>}
        {children && <div className="mt-2.5">{children}</div>}
      </div>
      {aside}
    </div>
  )
}
