import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BackLink } from '@/components/back-link'
import { AddToShelfDrawer } from '@/components/add-to-shelf-drawer'
import { BookCover } from '@/components/book-cover'
import { DateStamp } from '@/components/date-stamp'
import { EntryDrawer } from '@/components/entry-drawer'
import { StarRating } from '@/components/star-rating'
import { ErrorState, ListSkeleton } from '@/components/states'
import { useMe } from '@/hooks/use-auth'
import { useBook } from '@/hooks/use-catalog'
import { useEntryForBook } from '@/hooks/use-entries'
import { formatPosition, STATUS_WORDS } from '@/lib/format'

export function BookDetailPage() {
  const id = Number(useParams().id)
  const { data: me } = useMe()
  const { data: book, isPending, error } = useBook(id)
  const { data: entry } = useEntryForBook(me?.id, id)
  const [editingEntry, setEditingEntry] = useState(false)
  const [adding, setAdding] = useState(false)

  if (error) return <><BackLink /><ErrorState error={error} /></>
  if (isPending || !me) return <ListSkeleton rows={1} />

  const canEdit = me.isAdmin || book.createdById === me.id

  return (
    <article>
      <div className="mb-4 flex items-center justify-between">
        <div className="-ml-2"><BackLink /></div>
        {canEdit && (
          <Button asChild variant="ghost" size="touch" data-icon="inline-start">
            <Link to={`/books/${id}/edit`}>
              <Pencil aria-hidden />
              Edit book
            </Link>
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <BookCover book={book} size="lg" />
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-balance md:text-4xl">{book.title}</h1>
          <p className="mt-2 text-lg">
            {book.authors.map((a, i) => (
              <span key={a.id}>
                {i > 0 && (i === book.authors.length - 1 ? ' and ' : ', ')}
                <Link to={`/authors/${a.id}`} className="font-medium text-cloth underline-offset-4 hover:underline">{a.name}</Link>
              </span>
            ))}
          </p>
          {book.series && (
            <p className="mt-1 text-muted-foreground">
              {book.seriesPosition != null ? `Book ${formatPosition(book.seriesPosition)} of ` : 'Part of '}
              <Link to={`/series/${book.series.id}`} className="font-medium text-cloth underline-offset-4 hover:underline">{book.series.name}</Link>
            </p>
          )}
          {book.pageCount && <p className="mt-1 text-muted-foreground">{book.pageCount} pages</p>}
        </div>
      </div>

      <section aria-labelledby="my-copy" className="mt-8 rounded-2xl bg-card p-5 shadow-[0_1px_0_var(--border)]">
        <h2 id="my-copy" className="text-lg font-semibold">On your shelf</h2>
        {entry ? (
          <>
            <p className="mt-1 text-muted-foreground">{STATUS_WORDS[entry.status]}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {entry.dateStarted && (
                <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  Started <DateStamp date={entry.dateStarted} kind="started" />
                </span>
              )}
              {entry.dateFinished && entry.status === 'finished' && (
                <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  Finished <DateStamp date={entry.dateFinished} kind="finished" />
                </span>
              )}
              <StarRating value={entry.rating} />
            </div>
            {entry.notes && <p className="mt-3 max-w-prose whitespace-pre-line">{entry.notes}</p>}
            <Button variant="outline" size="touch" className="mt-4" onClick={() => setEditingEntry(true)}>
              Update
            </Button>
          </>
        ) : (
          <>
            <p className="mt-1 text-muted-foreground">Not on your shelf yet.</p>
            <Button size="touch" className="mt-4" onClick={() => setAdding(true)}>Add to my shelf</Button>
          </>
        )}
      </section>

      <EntryDrawer entry={editingEntry ? (entry ?? null) : null} userId={me.id} onClose={() => setEditingEntry(false)} />
      <AddToShelfDrawer book={adding ? book : null} userId={me.id} onClose={() => setAdding(false)} />
    </article>
  )
}
