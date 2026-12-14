import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/app-shell'
import { BackLink } from '@/components/back-link'
import { BookRow } from '@/components/book-row'
import { ErrorState, ListSkeleton } from '@/components/states'
import { useAuthor } from '@/hooks/use-catalog'

export function AuthorPage() {
  const id = Number(useParams().id)
  const { data: author, isPending, error } = useAuthor(id)
  if (error) return <><BackLink /><ErrorState error={error} /></>
  if (isPending) return <ListSkeleton />
  return (
    <>
      <PageHeader
        back={<BackLink />}
        title={author.name}
        description={`${author.books.length} ${author.books.length === 1 ? 'book' : 'books'} in the family library`}
      />
      <ul className="divide-y">
        {author.books.map((book) => (
          <li key={book.id}>
            <Link to={`/books/${book.id}`} className="-mx-3 block rounded-xl px-3 hover:bg-accent/60">
              <BookRow book={book} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
