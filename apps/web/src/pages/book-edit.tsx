import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app-shell'
import { BackLink } from '@/components/back-link'
import { BookForm, bookToFormValues, formValuesToPayload } from '@/components/book-form'
import { ErrorState, ListSkeleton } from '@/components/states'
import { useBook, useUpdateBook } from '@/hooks/use-catalog'

export function EditBookPage() {
  const id = Number(useParams().id)
  const { data: book, isPending, error } = useBook(id)
  const update = useUpdateBook()
  const navigate = useNavigate()

  return (
    <>
      <PageHeader title="Edit book" back={<BackLink fallback={`/books/${id}`} />} />
      {error ? (
        <ErrorState error={error} />
      ) : isPending ? (
        <ListSkeleton rows={1} />
      ) : (
        <BookForm
          initial={bookToFormValues(book)}
          submitLabel="Save changes"
          pending={update.isPending}
          error={update.error}
          onSubmit={(values) =>
            update.mutate(
              { id, ...formValuesToPayload(values) },
              {
                onSuccess: () => {
                  toast.success('Changes saved')
                  navigate(`/books/${id}`)
                },
              },
            )
          }
        />
      )}
    </>
  )
}
