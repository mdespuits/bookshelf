import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Plus } from 'lucide-react'
import type { EntryDto, UserDto } from '@bookshelf/shared'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { groupByStatus, useEntries } from '@/hooks/use-entries'
import { BookRow } from './book-row'
import { DateStamp } from './date-stamp'
import { EntryDrawer } from './entry-drawer'
import { StarRating } from './star-rating'
import { EmptyState, ErrorState, ListSkeleton } from './states'

/** A person's shelf: reading now / want to read / finished. Used for "My books" and an admin viewing someone. */
export function Shelf({ user, isMe }: { user: UserDto; isMe: boolean }) {
  const { data: entries, isPending, error } = useEntries(user.id)
  const [openId, setOpenId] = useState<number | null>(null)
  const [justFinished, setJustFinished] = useState<number | null>(null)
  const groups = useMemo(() => groupByStatus(entries), [entries])
  const open = entries?.find((e) => e.id === openId) ?? null

  const location = useLocation()
  const [tab, setTab] = useState<string | null>((location.state as { tab?: string } | null)?.tab ?? null)
  // Start on the tab that has something in it.
  const activeTab = tab ?? (groups.reading.length || !entries?.length ? 'reading' : groups.want.length ? 'want' : 'finished')

  if (error) return <ErrorState error={error} />
  if (isPending) return <ListSkeleton />

  const finishedCount = groups.finished.length + groups.dnf.length
  const addAction = isMe && (
    <Button asChild size="touch" data-icon="inline-start">
      <Link to="/add">
        <Plus aria-hidden />
        Add a book
      </Link>
    </Button>
  )

  return (
    <>
      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList className="mb-2 h-12 w-full gap-1 p-1">
          <ShelfTab value="reading" label="Reading" count={groups.reading.length} />
          <ShelfTab value="want" label="Want to read" count={groups.want.length} />
          <ShelfTab value="finished" label="Finished" count={finishedCount} />
        </TabsList>

        <TabsContent value="reading">
          {groups.reading.length ? (
            <EntryList entries={groups.reading} onOpen={setOpenId} justFinished={justFinished} />
          ) : (
            <EmptyState title="Nothing on the go" action={addAction}>
              {isMe ? 'Add the book you’re reading now and today becomes its start date.' : `${user.displayName} isn’t reading anything right now.`}
            </EmptyState>
          )}
        </TabsContent>

        <TabsContent value="want">
          {groups.want.length ? (
            <EntryList entries={groups.want} onOpen={setOpenId} justFinished={justFinished} />
          ) : (
            <EmptyState title="No books lined up" action={addAction}>
              {isMe ? 'Heard about a good one? Save it here so you don’t forget.' : `${user.displayName} hasn’t saved any books for later.`}
            </EmptyState>
          )}
        </TabsContent>

        <TabsContent value="finished">
          {finishedCount ? (
            <FinishedByYear entries={groups.finished} dnf={groups.dnf} onOpen={setOpenId} justFinished={justFinished} />
          ) : (
            <EmptyState title="No finished books yet">
              When a book is done, mark it finished and it gets stamped with the date.
            </EmptyState>
          )}
        </TabsContent>
      </Tabs>

      <EntryDrawer
        entry={open}
        userId={user.id}
        onClose={() => setOpenId(null)}
        onFinished={(id) => {
          setJustFinished(id)
          setTab('finished')
        }}
      />
    </>
  )
}

function ShelfTab({ value, label, count }: { value: string; label: string; count: number }) {
  return (
    <TabsTrigger value={value} className="h-10 flex-1 gap-1.5 px-1 text-[0.85rem] sm:text-[0.95rem]">
      {label}
      <span className="text-muted-foreground tabular-nums">{count}</span>
    </TabsTrigger>
  )
}

function EntryList({ entries, onOpen, justFinished }: {
  entries: EntryDto[]
  onOpen: (id: number) => void
  justFinished: number | null
}) {
  return (
    <ul className="divide-y">
      {entries.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            onClick={() => onOpen(e.id)}
            aria-label={`Update ${e.book.title}`}
            className="-mx-3 block w-[calc(100%+1.5rem)] rounded-xl px-3 text-left transition-colors hover:bg-accent/60 active:bg-accent"
          >
            <BookRow book={e.book}>
              <EntryMeta entry={e} land={e.id === justFinished} />
            </BookRow>
          </button>
        </li>
      ))}
    </ul>
  )
}

function EntryMeta({ entry, land }: { entry: EntryDto; land: boolean }) {
  if (entry.status === 'want') return null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {entry.status === 'finished' && entry.dateFinished && (
        <DateStamp date={entry.dateFinished} kind="finished" land={land} />
      )}
      {entry.status === 'reading' && entry.dateStarted && (
        <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          Started <DateStamp date={entry.dateStarted} kind="started" />
        </span>
      )}
      {entry.status === 'dnf' && <span className="text-sm text-muted-foreground">Stopped reading</span>}
      <StarRating value={entry.rating} />
    </div>
  )
}

function FinishedByYear({ entries, dnf, onOpen, justFinished }: {
  entries: EntryDto[]
  dnf: EntryDto[]
  onOpen: (id: number) => void
  justFinished: number | null
}) {
  const years = useMemo(() => {
    const map = new Map<string, EntryDto[]>()
    for (const e of entries) {
      const y = e.dateFinished?.slice(0, 4) ?? 'No date'
      map.set(y, [...(map.get(y) ?? []), e])
    }
    return [...map.entries()]
  }, [entries])

  return (
    <div className="space-y-6">
      {years.map(([year, list]) => (
        <section key={year} aria-labelledby={`year-${year}`}>
          <h2 id={`year-${year}`} className="sticky top-0 z-10 -mx-1 flex items-baseline justify-between bg-background/95 px-1 pt-4 pb-1 backdrop-blur">
            <span className="text-xl font-bold">{year}</span>
            <span className="text-sm text-muted-foreground">
              {list.length} {list.length === 1 ? 'book' : 'books'}
            </span>
          </h2>
          <EntryList entries={list} onOpen={onOpen} justFinished={justFinished} />
        </section>
      ))}
      {dnf.length > 0 && (
        <section aria-labelledby="dnf">
          <h2 id="dnf" className="pt-4 pb-1 text-xl font-bold">Stopped reading</h2>
          <EntryList entries={dnf} onOpen={onOpen} justFinished={justFinished} />
        </section>
      )}
    </div>
  )
}
