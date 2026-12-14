import { PageHeader } from '@/components/app-shell'
import { Shelf } from '@/components/shelf'
import { useMe } from '@/hooks/use-auth'
import { useEntries } from '@/hooks/use-entries'

export function MyBooksPage() {
  const { data: me } = useMe()
  const { data: entries } = useEntries(me?.id)
  if (!me) return null
  const year = String(new Date().getFullYear())
  const thisYear = entries?.filter((e) => e.status === 'finished' && e.dateFinished?.startsWith(year)).length

  return (
    <>
      <PageHeader
        title={`Hi, ${me.displayName}`}
        description={
          thisYear === undefined ? ' ' : thisYear === 0 ? `No books finished in ${year} yet.` : `${thisYear} ${thisYear === 1 ? 'book' : 'books'} finished in ${year}.`
        }
      />
      <Shelf user={me} isMe />
    </>
  )
}
