import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { applyStatusDates, todayIso, type EntryDto, type ReadingStatus } from '@bookshelf/shared'
import { Button } from '@/components/ui/button'
import {
  Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle,
} from '@/components/ui/drawer'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useRemoveEntry, useUpdateEntry } from '@/hooks/use-entries'
import { authorNames, formatDate } from '@/lib/format'
import { StarRating } from './star-rating'
import { StatusPicker } from './status-picker'

interface Draft {
  status: ReadingStatus
  dateStarted: string | null
  dateFinished: string | null
  rating: number | null
  notes: string
}

const toDraft = (e: EntryDto): Draft => ({
  status: e.status,
  dateStarted: e.dateStarted,
  dateFinished: e.dateFinished,
  rating: e.rating,
  notes: e.notes ?? '',
})

/** Bottom sheet for changing where a book is on someone's shelf. */
export function EntryDrawer({
  entry,
  userId,
  onClose,
  onFinished,
}: {
  entry: EntryDto | null
  userId: number
  onClose: () => void
  /** Called after a book is moved to Finished, so the list can play the stamp. */
  onFinished?: (entryId: number) => void
}) {
  const update = useUpdateEntry(userId)
  const remove = useRemoveEntry(userId)
  const [draft, setDraft] = useState<Draft | null>(entry ? toDraft(entry) : null)

  useEffect(() => {
    if (entry) setDraft(toDraft(entry))
  }, [entry])

  const setStatus = (status: ReadingStatus) => {
    if (!draft || !entry) return
    // Show the dates that will be filled in, so nothing changes by surprise after saving.
    const next = status !== entry.status ? applyStatusDates({ ...draft, status }, todayIso()) : { ...draft, status }
    setDraft(next)
  }

  const datesBackwards = !!draft?.dateStarted && !!draft.dateFinished && draft.dateStarted > draft.dateFinished
  const showStart = draft && draft.status !== 'want'
  const showFinish = draft && (draft.status === 'finished' || draft.status === 'dnf')

  const save = () => {
    if (!entry || !draft) return
    update.mutate(
      {
        id: entry.id,
        status: draft.status,
        dateStarted: showStart ? draft.dateStarted : null,
        dateFinished: showFinish ? draft.dateFinished : null,
        rating: draft.rating,
        notes: draft.notes.trim() || null,
      },
      {
        onSuccess: (saved) => {
          if (saved.status === 'finished' && entry.status !== 'finished') {
            toast.success(`Finished ${saved.book.title}`, {
              description: saved.dateFinished ? `Stamped ${formatDate(saved.dateFinished)}` : undefined,
            })
            onFinished?.(saved.id)
          } else {
            toast.success('Changes saved')
          }
        },
        onError: (err) => toast.error(err.message),
      },
    )
    onClose()
  }

  const removeEntry = () => {
    if (!entry) return
    remove.mutate(entry.id, {
      onSuccess: () => toast.success(`Removed ${entry.book.title} from the shelf`),
      onError: (err) => toast.error(err.message),
    })
    onClose()
  }

  return (
    <Drawer open={!!entry} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="mx-auto max-w-lg">
        {entry && draft && (
          <>
            <DrawerHeader className="text-left">
              <DrawerTitle className="text-xl leading-snug">{entry.book.title}</DrawerTitle>
              <DrawerDescription>{authorNames(entry.book)}</DrawerDescription>
            </DrawerHeader>

            <div className="max-h-[60dvh] space-y-6 overflow-y-auto px-4 pb-2">
              <StatusPicker value={draft.status} onChange={setStatus} />

              {(showStart || showFinish) && (
                <div className="grid grid-cols-2 gap-3">
                  {showStart && (
                    <Field>
                      <FieldLabel htmlFor="date-started">Started</FieldLabel>
                      <Input
                        id="date-started"
                        type="date"
                        max={todayIso()}
                        value={draft.dateStarted ?? ''}
                        onChange={(e) => setDraft({ ...draft, dateStarted: e.target.value || null })}
                      />
                    </Field>
                  )}
                  {showFinish && (
                    <Field data-invalid={datesBackwards || undefined}>
                      <FieldLabel htmlFor="date-finished">{draft.status === 'dnf' ? 'Stopped' : 'Finished'}</FieldLabel>
                      <Input
                        id="date-finished"
                        type="date"
                        max={todayIso()}
                        aria-invalid={datesBackwards || undefined}
                        value={draft.dateFinished ?? ''}
                        onChange={(e) => setDraft({ ...draft, dateFinished: e.target.value || null })}
                      />
                    </Field>
                  )}
                  {datesBackwards && (
                    <p role="alert" className="col-span-2 text-sm text-destructive">
                      The finish date is before the start date. Change one of them.
                    </p>
                  )}
                </div>
              )}

              {(draft.status === 'finished' || draft.status === 'dnf') && (
                <div>
                  <p className="mb-1 text-sm font-medium">How good was it?</p>
                  <StarRating value={draft.rating} onChange={(rating) => setDraft({ ...draft, rating })} />
                </div>
              )}

              <Field>
                <FieldLabel htmlFor="notes">Notes</FieldLabel>
                <Textarea
                  id="notes"
                  placeholder="Favourite part, who recommended it…"
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                />
              </Field>

              <div className="flex items-center justify-between">
                <Button asChild variant="link" className="h-11 px-0 text-[0.95rem]">
                  <Link to={`/books/${entry.book.id}`} onClick={onClose}>
                    View book details
                  </Link>
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="touch" className="text-destructive hover:text-destructive">
                      Remove from shelf
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove {entry.book.title}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        It comes off this shelf along with its dates and notes. The book stays in the library.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep it</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={removeEntry}>
                        Remove from shelf
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>

            <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button size="touch" onClick={save} disabled={datesBackwards}>
                Save changes
              </Button>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  )
}
