import { describe, expect, it } from 'vitest'
import { bookToFormValues, formValuesToPayload, validateBookForm, type BookFormValues } from './book-form'

const base: BookFormValues = { ...bookToFormValues(undefined, 'Holes'), authors: [{ id: 3, name: 'Louis Sachar' }] }

describe('book form', () => {
  it('sends known authors by id and new ones by name', () => {
    const p = formValuesToPayload({ ...base, authors: [{ id: 3, name: 'Louis Sachar' }, { name: 'New Person' }] })
    expect(p).toMatchObject({ title: 'Holes', authorIds: [3], newAuthorNames: ['New Person'], seriesId: null, seriesPosition: null })
  })

  it('sends a new series by name with its position', () => {
    const p = formValuesToPayload({ ...base, series: { name: 'Wayside' }, seriesPosition: '2' })
    expect(p).toMatchObject({ newSeriesName: 'Wayside', seriesId: null, seriesPosition: 2 })
  })

  it('drops the position when there is no series', () => {
    expect(formValuesToPayload({ ...base, seriesPosition: '4' }).seriesPosition).toBeNull()
  })

  it('validates title, author, numbers and cover link', () => {
    expect(validateBookForm(base)).toEqual({})
    const errors = validateBookForm({ ...base, title: ' ', authors: [], pageCount: '12.5', seriesPosition: '-1', coverUrl: 'cover.jpg' })
    expect(Object.keys(errors).sort()).toEqual(['authors', 'coverUrl', 'pageCount', 'seriesPosition', 'title'])
  })
})
