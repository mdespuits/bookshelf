import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ChevronDown, Plus, X } from 'lucide-react'
import type { BookDto, ReadingStatus } from '@bookshelf/shared'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useAuthorSearch, useSeriesSearch } from '@/hooks/use-catalog'
import { ApiError } from '@/lib/api'
import { Picker } from './picker'
import { StatusPicker } from './status-picker'

export interface BookFormValues {
  title: string
  authors: { id?: number; name: string }[]
  series: { id?: number; name: string } | null
  seriesPosition: string
  pageCount: string
  coverUrl: string
  /** Only for new books: where to put it on the adder's shelf. */
  shelfStatus?: ReadingStatus | null
}

export function bookToFormValues(book?: BookDto, title = ''): BookFormValues {
  return {
    title: book?.title ?? title,
    authors: book?.authors ?? [],
    series: book?.series ? { id: book.series.id, name: book.series.name } : null,
    seriesPosition: book?.seriesPosition != null ? String(book.seriesPosition) : '',
    pageCount: book?.pageCount != null ? String(book.pageCount) : '',
    coverUrl: book?.coverUrl ?? '',
    shelfStatus: book ? undefined : 'reading',
  }
}

/** Turns form values into the API payload (ids for known authors/series, names for new ones). */
export function formValuesToPayload(v: BookFormValues) {
  const num = (s: string) => (s.trim() === '' ? null : Number(s))
  return {
    title: v.title.trim(),
    authorIds: v.authors.filter((a) => a.id).map((a) => a.id!),
    newAuthorNames: v.authors.filter((a) => !a.id).map((a) => a.name),
    seriesId: v.series?.id ?? null,
    ...(v.series && !v.series.id ? { newSeriesName: v.series.name } : {}),
    seriesPosition: v.series ? num(v.seriesPosition) : null,
    pageCount: num(v.pageCount),
    coverUrl: v.coverUrl.trim() || null,
  }
}

export function validateBookForm(v: BookFormValues): Partial<Record<'title' | 'authors' | 'seriesPosition' | 'pageCount' | 'coverUrl', string>> {
  const errors: ReturnType<typeof validateBookForm> = {}
  if (!v.title.trim()) errors.title = 'Enter the book’s title.'
  if (!v.authors.length) errors.authors = 'Add at least one author.'
  if (v.seriesPosition && !(Number(v.seriesPosition) > 0)) errors.seriesPosition = 'Use a number like 1, 2 or 2.5.'
  if (v.pageCount && !(Number.isInteger(Number(v.pageCount)) && Number(v.pageCount) > 0)) errors.pageCount = 'Use a whole number.'
  if (v.coverUrl.trim() && !/^https?:\/\/\S+$/i.test(v.coverUrl.trim())) errors.coverUrl = 'Paste a full link starting with https://'
  return errors
}

function useSeriesOptions(q: string) {
  const r = useSeriesSearch(q)
  return { isFetching: r.isFetching, data: r.data?.map((s) => ({ id: s.id, name: s.name, hint: s.author?.name })) }
}

export function BookForm({
  initial,
  submitLabel,
  pending,
  error,
  onSubmit,
}: {
  initial: BookFormValues
  submitLabel: string
  pending: boolean
  error: Error | null
  onSubmit: (values: BookFormValues) => void
}) {
  const [v, setV] = useState(initial)
  const [tried, setTried] = useState(false)
  const errors = validateBookForm(v)
  const show = (k: keyof typeof errors) => (tried ? errors[k] : undefined)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.keys(errors).length === 0) onSubmit(v)
  }

  const dupeId = error instanceof ApiError ? (error.body.existingBookId as number | undefined) : undefined

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-6">
        <Field data-invalid={!!show('title') || undefined}>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input id="title" value={v.title} aria-invalid={!!show('title') || undefined}
            onChange={(e) => setV({ ...v, title: e.target.value })} />
          <FieldError>{show('title')}</FieldError>
        </Field>

        <Field data-invalid={!!show('authors') || undefined}>
          <FieldLabel id="authors-label">{v.authors.length > 1 ? 'Authors' : 'Author'}</FieldLabel>
          {v.authors.length > 0 && (
            <ul aria-labelledby="authors-label" className="flex flex-wrap gap-2">
              {v.authors.map((a) => (
                <li key={a.id ?? `new-${a.name}`} className="inline-flex h-11 items-center gap-1 rounded-lg bg-cloth-soft pr-1 pl-3 text-[0.95rem] text-cloth">
                  {a.name}
                  {!a.id && <span className="text-xs opacity-70">(new)</span>}
                  <button type="button" aria-label={`Remove ${a.name}`} className="flex size-9 items-center justify-center rounded-md hover:bg-cloth/10"
                    onClick={() => setV({ ...v, authors: v.authors.filter((x) => x !== a) })}>
                    <X className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Picker
            placeholder="Search authors"
            useOptions={useAuthorSearch}
            selectedIds={v.authors.flatMap((a) => (a.id ? [a.id] : []))}
            createLabel={(name) => `Add ${name} as a new author`}
            onPick={(o) => {
              const exists = v.authors.some((a) => (o.id ? a.id === o.id : a.name.toLowerCase() === o.name.toLowerCase()))
              if (!exists) setV({ ...v, authors: [...v.authors, o] })
            }}
            trigger={
              <Button type="button" variant="outline" size="touch" data-icon="inline-start" className="self-start">
                <Plus aria-hidden />
                {v.authors.length ? 'Add another author' : 'Choose an author'}
              </Button>
            }
          />
          <FieldError>{show('authors')}</FieldError>
        </Field>

        <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3">
          <Field className="min-w-0">
            <FieldLabel>Series</FieldLabel>
            <div className="flex min-w-0 gap-1">
              <Picker
                placeholder="Search series"
                useOptions={useSeriesOptions}
                selectedIds={v.series?.id ? [v.series.id] : []}
                createLabel={(name) => `Start a new series called ${name}`}
                onPick={(o) => setV({ ...v, series: o })}
                trigger={
                  <Button type="button" variant="outline" size="touch" className="min-w-0 flex-1 justify-between font-normal">
                    <span className="truncate">{v.series ? v.series.name : 'Not part of a series'}</span>
                    <ChevronDown aria-hidden className="text-muted-foreground" />
                  </Button>
                }
              />
              {v.series && (
                <Button type="button" variant="ghost" size="icon-touch" aria-label="Remove series"
                  onClick={() => setV({ ...v, series: null, seriesPosition: '' })}>
                  <X aria-hidden />
                </Button>
              )}
            </div>
          </Field>
          <Field data-invalid={!!show('seriesPosition') || undefined}>
            <FieldLabel htmlFor="position">Book no.</FieldLabel>
            <Input id="position" inputMode="decimal" disabled={!v.series} value={v.seriesPosition}
              aria-invalid={!!show('seriesPosition') || undefined}
              onChange={(e) => setV({ ...v, seriesPosition: e.target.value })} />
          </Field>
          {show('seriesPosition') && <FieldError className="col-span-2">{show('seriesPosition')}</FieldError>}
        </div>

        <Field data-invalid={!!show('pageCount') || undefined}>
          <FieldLabel htmlFor="pages">Pages</FieldLabel>
          <Input id="pages" inputMode="numeric" className="max-w-32" value={v.pageCount}
            aria-invalid={!!show('pageCount') || undefined}
            onChange={(e) => setV({ ...v, pageCount: e.target.value })} />
          <FieldError>{show('pageCount')}</FieldError>
        </Field>

        <Field data-invalid={!!show('coverUrl') || undefined}>
          <FieldLabel htmlFor="cover">Cover picture link</FieldLabel>
          <Input id="cover" type="url" inputMode="url" autoCapitalize="none" value={v.coverUrl}
            aria-invalid={!!show('coverUrl') || undefined}
            onChange={(e) => setV({ ...v, coverUrl: e.target.value })} />
          <FieldDescription>Optional. Without one, the book gets a plain coloured cover.</FieldDescription>
          <FieldError>{show('coverUrl')}</FieldError>
        </Field>

        {v.shelfStatus !== undefined && (
          <Field>
            <FieldLabel>Put it on your shelf as</FieldLabel>
            <StatusPicker value={v.shelfStatus ?? 'reading'} onChange={(s) => setV({ ...v, shelfStatus: s })} />
          </Field>
        )}

        {error && (
          <p role="alert" className="text-[0.95rem] text-destructive">
            {error.message}
            {dupeId && (
              <>
                {' '}
                <Link to={`/books/${dupeId}`} className="font-medium underline underline-offset-4">Open that book</Link>
              </>
            )}
          </p>
        )}

        <Button type="submit" size="touch" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
      </FieldGroup>
    </form>
  )
}
