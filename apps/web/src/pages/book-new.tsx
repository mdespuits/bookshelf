import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app-shell'
import { BackLink } from '@/components/back-link'
import { BookForm, bookToFormValues, formValuesToPayload, type BookFormValues } from '@/components/book-form'
import { useMe } from '@/hooks/use-auth'
import { useCreateBook } from '@/hooks/use-catalog'
import { useAddEntry } from '@/hooks/use-entries'

export function NewBookPage() {
  const [params] = useSearchParams()
  const { data: me } = useMe()
  const create = useCreateBook()
  const addEntry = useAddEntry(me?.id ?? 0)
  const navigate = useNavigate()

  const submit = async (values: BookFormValues) => {
    const book = await create.mutateAsync(formValuesToPayload(values)).catch(() => null)
    if (!book) return
    if (values.shelfStatus && me) {
      await addEntry.mutateAsync({ bookId: book.id, status: values.shelfStatus }).catch(() => null)
      toast.success(`Added ${book.title}`)
      navigate('/', { state: { tab: values.shelfStatus === 'dnf' ? 'finished' : values.shelfStatus } })
    } else {
      toast.success(`Added ${book.title} to the library`)
      navigate(`/books/${book.id}`)
    }
  }

  return (
    <>
      <PageHeader title="New book" back={<BackLink fallback="/add" />} />
      <BookForm
        initial={bookToFormValues(undefined, params.get('title') ?? '')}
        submitLabel="Add book"
        pending={create.isPending || addEntry.isPending}
        error={create.error}
        onSubmit={submit}
      />
    </>
  )
}
