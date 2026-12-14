import { describe, expect, it } from 'vitest';
import {
  applyStatusDates,
  bookInputSchema,
  createUserSchema,
  entryCreateSchema,
  entryUpdateSchema,
  todayIso,
  type ReadingStatus,
} from './index';

describe('createUserSchema', () => {
  it('lowercases and trims usernames', () => {
    const r = createUserSchema.parse({ username: '  Sam_K ', displayName: 'Sam', password: 'secret1' });
    expect(r.username).toBe('sam_k');
    expect(r.isAdmin).toBe(false);
  });
  it('rejects short passwords and bad usernames', () => {
    expect(createUserSchema.safeParse({ username: 'a', displayName: 'A', password: 'secret1' }).success).toBe(false);
    expect(createUserSchema.safeParse({ username: 'sam', displayName: 'Sam', password: '123' }).success).toBe(false);
  });
});

describe('bookInputSchema', () => {
  it('requires at least one author', () => {
    expect(bookInputSchema.safeParse({ title: 'Holes' }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: 'Holes', newAuthorNames: ['Louis Sachar'] }).success).toBe(true);
  });
  it('turns an empty cover URL into null', () => {
    const r = bookInputSchema.parse({ title: 'Holes', authorIds: [1], coverUrl: '' });
    expect(r.coverUrl).toBeNull();
  });
});

describe('entry schemas', () => {
  it('rejects a finish date before the start date', () => {
    const bad = { bookId: 1, status: 'finished', dateStarted: '2026-05-10', dateFinished: '2026-05-01' };
    expect(entryCreateSchema.safeParse(bad).success).toBe(false);
    expect(entryUpdateSchema.safeParse({ dateStarted: '2026-05-10', dateFinished: '2026-05-01' }).success).toBe(false);
  });
  it('rejects malformed dates', () => {
    expect(entryCreateSchema.safeParse({ bookId: 1, status: 'reading', dateStarted: '5/1/2026' }).success).toBe(false);
  });
});

type Entry = { status: ReadingStatus; dateStarted?: string | null; dateFinished?: string | null };

describe('applyStatusDates', () => {
  const today = '2026-12-14';
  it('stamps start date when reading', () => {
    expect(applyStatusDates<Entry>({ status: 'reading' }, today).dateStarted).toBe(today);
  });
  it('stamps both dates when finished with none set', () => {
    const r = applyStatusDates({ status: 'finished' as const }, today);
    expect(r).toMatchObject({ dateStarted: today, dateFinished: today });
  });
  it('keeps dates that are already set', () => {
    const r = applyStatusDates({ status: 'finished' as const, dateStarted: '2026-12-01' }, today);
    expect(r.dateStarted).toBe('2026-12-01');
  });
  it('leaves want-to-read alone', () => {
    expect(applyStatusDates<Entry>({ status: 'want' }, today).dateStarted).toBeUndefined();
  });
});

describe('todayIso', () => {
  it('formats local date', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
