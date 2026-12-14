import type { AuthorDto, BookDto, EntryDto, SeriesDto, UserDto } from '@bookshelf/shared';
import type { Author, Book, ReadingEntry, Series, User } from '../entities/index.js';

export const toUserDto = (u: User): UserDto => ({
  id: u.id,
  username: u.username,
  displayName: u.displayName,
  isAdmin: u.isAdmin,
});

export const toAuthorDto = (a: Author): AuthorDto => ({ id: a.id, name: a.name });

export const toSeriesDto = (s: Series): SeriesDto => {
  const author = s.author?.isInitialized() ? s.author.getEntity() : null;
  return { id: s.id, name: s.name, author: author ? toAuthorDto(author) : null };
};

/** Expects `authors` and `series` to be populated. */
export const toBookDto = (b: Book): BookDto => ({
  id: b.id,
  title: b.title,
  authors: b.authors.isInitialized() ? b.authors.getItems().map(toAuthorDto) : [],
  series: b.series?.isInitialized() ? toSeriesDto(b.series.getEntity()) : null,
  seriesPosition: b.seriesPosition ?? null,
  pageCount: b.pageCount ?? null,
  coverUrl: b.coverUrl ?? null,
  createdById: b.createdBy ? Number(b.createdBy.id) : null,
});

/** Expects `book.authors` and `book.series` to be populated. */
export const toEntryDto = (e: ReadingEntry): EntryDto => ({
  id: e.id,
  userId: e.user.id,
  status: e.status,
  dateStarted: e.dateStarted ?? null,
  dateFinished: e.dateFinished ?? null,
  rating: e.rating ?? null,
  notes: e.notes ?? null,
  book: toBookDto(e.book.getEntity()),
  updatedAt: e.updatedAt.toISOString(),
});

export const BOOK_POPULATE = ['authors', 'series', 'series.author'] as const;
