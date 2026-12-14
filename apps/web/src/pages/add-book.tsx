import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Search } from 'lucide-react'
import type { BookDto } from '@bookshelf/shared'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { PageHeader } from '@/components/app-shell'
import { AddToShelfDrawer } from '@/components/add-to-shelf-drawer'
import { BookRow } from '@/components/book-row'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/states'
import { useMe } from '@/hooks/use-auth'
import { useBookSearch } from '@/hooks/use-catalog'
import { useDebounced } from '@/hooks/use-debounced'
import { useEntries } from '@/hooks/use-entries'
import { STATUS_WORDS } from '@/lib/format'

export function AddBookPage() {
  const { data: me } = useMe()
  const [q, setQ] = useState('')
  const query = useDebounced(q.trim())
  const { data: books, isPending, error } = useBookSearch(query)
  const { data: entries } = useEntries(me?.id)
  const onShelf = useMemo(() => new Map(entries?.map((e) => [e.book.id, e.status])), [entries])
  const [adding, setAdding] = useState<BookDto | null>(null)
  if (!me) return null

  const newBookLink = `/books/new${query ? `?title=${encodeURIComponent(query)}` : ''}`

  return (
    <>
      <PageHeader title="Add a book" description="Someone in the family may have added it already. Search first." />

      <InputGroup className="h-12 bg-card">
        <InputGroupAddon>
          <Search aria-hidden className="size-5" />
        </InputGroupAddon>
        <InputGroupInput
          autoFocus
          type="search"
          enterKeyHint="search"
          aria-label="Search by title, author or series"
          placeholder="Title, author or series"
          className="text-base"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </InputGroup>

      <div className="mt-4">
        {error ? (
          <ErrorState error={error} />
        ) : isPending ? (
          <ListSkeleton />
        ) : books.length === 0 ? (
          <EmptyState
            title={query ? `No books match “${query}”` : 'The library is empty'}
            action={
              <Button asChild size="touch">
                <Link to={newBookLink}>Add a new book</Link>
              </Button>
            }
          >
            {query ? 'Check the spelling, or add it as a new book.' : 'Add the first book and everyone in the family can use it.'}
          </EmptyState>
        ) : (
          <>
            {!query && <p className="mb-1 text-sm text-muted-foreground">Books in the family library</p>}
            <ul className="divide-y">
              {books.map((book) => {
                const status = onShelf.get(book.id)
                return (
                  <li key={book.id}>
                    <BookRow
                      book={book}
                      aside={
                        status ? (
                          <span className="self-center text-right text-sm text-muted-foreground">On your shelf:<br />{STATUS_WORDS[status]}</span>
                        ) : (
                          <Button variant="secondary" size="touch" className="self-center" onClick={() => setAdding(book)}
                            aria-label={`Add ${book.title} to my shelf`}>
                            Add
                          </Button>
                        )
                      }
                    >
                      <Link to={`/books/${book.id}`} className="text-sm font-medium text-cloth underline-offset-4 hover:underline">
                        Details
                      </Link>
                    </BookRow>
                  </li>
                )
              })}
            </ul>
            <div className="mt-6 rounded-xl bg-secondary px-5 py-4">
              <p className="font-medium">Not here?</p>
              <Button asChild variant="link" className="h-11 px-0 text-[0.95rem]">
                <Link to={newBookLink}>{query ? `Add “${query}” as a new book` : 'Add a new book'}</Link>
              </Button>
            </div>
          </>
        )}
      </div>

      <AddToShelfDrawer book={adding} userId={me.id} onClose={() => setAdding(null)} />
    </>
  )
}
