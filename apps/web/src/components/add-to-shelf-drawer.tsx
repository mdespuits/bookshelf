import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import type { BookDto, ReadingStatus } from '@bookshelf/shared'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { useAddEntry } from '@/hooks/use-entries'
import { authorNames, STATUS_WORDS } from '@/lib/format'
import { StatusPicker } from './status-picker'

export function AddToShelfDrawer({ book, userId, onClose }: { book: BookDto | null; userId: number; onClose: () => void }) {
  const [status, setStatus] = useState<ReadingStatus>('reading')
  const add = useAddEntry(userId)
  const navigate = useNavigate()

  const save = () => {
    if (!book) return
    add.mutate(
      { bookId: book.id, status },
      {
        onSuccess: () => {
          toast.success(`Added ${book.title}`, { description: STATUS_WORDS[status] })
          onClose()
          navigate('/', { state: { tab: status === 'dnf' ? 'finished' : status } })
        },
        onError: (err) => toast.error(err.message),
      },
    )
  }

  return (
    <Drawer open={!!book} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-w-lg">
        {book && (
          <>
            <DrawerHeader className="text-left">
              <DrawerTitle className="text-xl leading-snug">{book.title}</DrawerTitle>
              <DrawerDescription>{authorNames(book)}</DrawerDescription>
            </DrawerHeader>
            <div className="px-4">
              <p className="mb-2 text-sm font-medium">Put it on your shelf as</p>
              <StatusPicker value={status} onChange={setStatus} />
            </div>
            <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button size="touch" onClick={save} disabled={add.isPending}>
                {add.isPending ? 'Adding…' : 'Add to my shelf'}
              </Button>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  )
}
