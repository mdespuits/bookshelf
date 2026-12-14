import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { todayIso } from '@bookshelf/shared';
import { createTestApp, type TestCtx } from './helpers.js';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createTestApp(); });
afterAll(async () => { await ctx.app.close(); });

describe('catalog', () => {
  it('re-uses authors regardless of case and spacing', async () => {
    const a = await ctx.agents.sam.post('/api/authors').send({ name: 'Rick Riordan' }).expect(201);
    const b = await ctx.agents.alex.post('/api/authors').send({ name: '  rick   RIORDAN ' }).expect(201);
    expect(b.body.id).toBe(a.body.id);
    expect(b.body.name).toBe('Rick Riordan');
  });

  it('creates a book with a new series and links existing authors by name', async () => {
    const res = await ctx.agents.sam.post('/api/books').send({
      title: 'The Lightning Thief',
      newAuthorNames: ['rick riordan'],
      newSeriesName: 'Percy Jackson and the Olympians',
      seriesPosition: 1,
      pageCount: 377,
    }).expect(201);
    expect(res.body.authors).toEqual([{ id: expect.any(Number), name: 'Rick Riordan' }]);
    expect(res.body.series).toMatchObject({ name: 'Percy Jackson and the Olympians', author: { name: 'Rick Riordan' } });
    const authors = await ctx.agents.sam.get('/api/authors?q=riordan').expect(200);
    expect(authors.body).toHaveLength(1);
  });

  it('flags a duplicate book instead of creating it twice', async () => {
    const res = await ctx.agents.alex.post('/api/books')
      .send({ title: 'the lightning thief', newAuthorNames: ['Rick Riordan'] })
      .expect(409);
    expect(res.body.existingBookId).toEqual(expect.any(Number));
  });

  it('lists a series in reading order', async () => {
    const series = (await ctx.agents.sam.get('/api/series?q=percy').expect(200)).body[0];
    await ctx.agents.sam.post('/api/books').send({
      title: 'The Sea of Monsters', authorIds: [series.author.id], seriesId: series.id, seriesPosition: 2,
    }).expect(201);
    const detail = await ctx.agents.sam.get(`/api/series/${series.id}`).expect(200);
    expect(detail.body.books.map((b: { title: string }) => b.title)).toEqual(['The Lightning Thief', 'The Sea of Monsters']);
  });

  it('searches books by title, author or series', async () => {
    for (const q of ['lightning', 'riordan', 'olympians']) {
      const res = await ctx.agents.alex.get(`/api/books?q=${q}`).expect(200);
      expect(res.body.length).toBeGreaterThan(0);
    }
  });

  it('only the creator or an admin can edit a book', async () => {
    const book = (await ctx.agents.sam.get('/api/books?q=lightning').expect(200)).body[0];
    await ctx.agents.alex.patch(`/api/books/${book.id}`).send({ pageCount: 400 }).expect(403);
    await ctx.agents.sam.patch(`/api/books/${book.id}`).send({ pageCount: 380 }).expect(200);
    const res = await ctx.agents.parent.patch(`/api/books/${book.id}`).send({ title: 'The Lightning Thief (PJO #1)' }).expect(200);
    expect(res.body).toMatchObject({ pageCount: 380, title: 'The Lightning Thief (PJO #1)' });
  });

  it('requires at least one author', async () => {
    await ctx.agents.sam.post('/api/books').send({ title: 'No author' }).expect(400);
  });
});

describe('reading entries', () => {
  let bookId: number;
  let entryId: number;

  beforeAll(async () => {
    bookId = (await ctx.agents.sam.post('/api/books')
      .send({ title: 'Wonder', newAuthorNames: ['R. J. Palacio'] }).expect(201)).body.id;
  });

  it('adding as "reading" stamps today as the start date', async () => {
    const res = await ctx.agents.sam.post(`/api/users/${ctx.ids.sam}/entries`)
      .send({ bookId, status: 'reading' }).expect(201);
    entryId = res.body.id;
    expect(res.body).toMatchObject({ status: 'reading', dateStarted: todayIso(), dateFinished: null });
  });

  it('cannot add the same book twice to one shelf', async () => {
    await ctx.agents.sam.post(`/api/users/${ctx.ids.sam}/entries`).send({ bookId, status: 'want' }).expect(409);
  });

  it('finishing stamps the finish date but keeps the start date', async () => {
    await ctx.agents.sam.patch(`/api/entries/${entryId}`).send({ dateStarted: '2026-12-01' }).expect(200);
    const res = await ctx.agents.sam.patch(`/api/entries/${entryId}`).send({ status: 'finished', rating: 5 }).expect(200);
    expect(res.body).toMatchObject({ status: 'finished', dateStarted: '2026-12-01', dateFinished: todayIso(), rating: 5 });
  });

  it('rejects a finish date before the start date', async () => {
    await ctx.agents.sam.patch(`/api/entries/${entryId}`).send({ dateFinished: '2026-11-01' }).expect(400);
  });

  it('a non-admin cannot read or change another user\'s shelf', async () => {
    await ctx.agents.alex.get(`/api/users/${ctx.ids.sam}/entries`).expect(403);
    await ctx.agents.alex.patch(`/api/entries/${entryId}`).send({ rating: 1 }).expect(403);
    await ctx.agents.alex.delete(`/api/entries/${entryId}`).expect(403);
    await ctx.agents.alex.post(`/api/users/${ctx.ids.sam}/entries`).send({ bookId, status: 'want' }).expect(403);
  });

  it('an admin can read and edit anyone\'s shelf', async () => {
    const list = await ctx.agents.parent.get(`/api/users/${ctx.ids.sam}/entries?status=finished`).expect(200);
    expect(list.body).toHaveLength(1);
    await ctx.agents.parent.patch(`/api/entries/${entryId}`).send({ notes: 'Loved it' }).expect(200);
    const other = await ctx.agents.parent.post(`/api/users/${ctx.ids.alex}/entries`).send({ bookId, status: 'want' }).expect(201);
    expect(other.body.userId).toBe(ctx.ids.alex);
  });

  it('filters by status and book', async () => {
    const mine = await ctx.agents.sam.get(`/api/users/${ctx.ids.sam}/entries?bookId=${bookId}`).expect(200);
    expect(mine.body).toHaveLength(1);
    await ctx.agents.sam.get(`/api/users/${ctx.ids.sam}/entries?status=bogus`).expect(400);
  });

  it('owner can remove an entry', async () => {
    await ctx.agents.sam.delete(`/api/entries/${entryId}`).expect(204);
    const list = await ctx.agents.sam.get(`/api/users/${ctx.ids.sam}/entries`).expect(200);
    expect(list.body).toHaveLength(0);
  });
});
