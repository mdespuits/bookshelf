import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/app-shell'
import { BackLink } from '@/components/back-link'
import { BookCover } from '@/components/book-cover'
import { DateStamp } from '@/components/date-stamp'
import { ErrorState, ListSkeleton } from '@/components/states'
import { useMe } from '@/hooks/use-auth'
import { useSeries } from '@/hooks/use-catalog'
import { useEntries } from '@/hooks/use-entries'
import { formatPosition, STATUS_WORDS } from '@/lib/format'

export function SeriesPage() {
  const id = Number(useParams().id)
  const { data: me } = useMe()
  const { data: series, isPending, error } = useSeries(id)
  const { data: entries } = useEntries(me?.id)
  const mine = useMemo(() => new Map(entries?.map((e) => [e.book.id, e])), [entries])

  if (error) return <><BackLink /><ErrorState error={error} /></>
  if (isPending) return <ListSkeleton />

  const read = series.books.filter((b) => mine.get(b.id)?.status === 'finished').length
  // The first book in order that hasn't been finished: what to read next.
  const upNext = series.books.find((b) => mine.get(b.id)?.status !== 'finished')

  return (
    <>
      <PageHeader
        back={<BackLink />}
        title={series.name}
        description={
          <>
            {series.author && <>By <Link to={`/authors/${series.author.id}`} className="font-medium text-cloth underline-offset-4 hover:underline">{series.author.name}</Link>. </>}
            You’ve finished {read} of {series.books.length}.
          </>
        }
      />
      <ol className="divide-y">
        {series.books.map((book) => {
          const entry = mine.get(book.id)
          return (
            <li key={book.id}>
              <Link to={`/books/${book.id}`} className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3 hover:bg-accent/60">
                <span className="w-7 shrink-0 text-right text-xl font-bold text-muted-foreground tabular-nums">
                  {book.seriesPosition != null ? formatPosition(book.seriesPosition) : '–'}
                </span>
                <BookCover book={book} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{book.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {entry?.status === 'finished' && entry.dateFinished ? (
                      <DateStamp date={entry.dateFinished} kind="finished" />
                    ) : entry ? (
                      STATUS_WORDS[entry.status]
                    ) : null}
                    {book === upNext && (
                      <span className="rounded-full bg-marigold-soft px-2.5 py-0.5 font-medium text-foreground">Up next</span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </>
  )
}
