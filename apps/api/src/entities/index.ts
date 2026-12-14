import { defineEntity, p, type InferEntity } from '@mikro-orm/core';
import { READING_STATUSES } from '@bookshelf/shared';

const timestamps = {
  createdAt: p.datetime().onCreate(() => new Date()),
  updatedAt: p.datetime().onCreate(() => new Date()).onUpdate(() => new Date()),
};

export const UserSchema = defineEntity({
  name: 'User',
  tableName: 'users',
  properties: {
    id: p.integer().primary(),
    username: p.string().length(32).unique(),
    displayName: p.string().length(60),
    passwordHash: p.string().hidden(),
    isAdmin: p.boolean().default(false),
    createdAt: p.datetime().onCreate(() => new Date()),
  },
});
export class User extends UserSchema.class {}
UserSchema.setClass(User);

export const AuthorSchema = defineEntity({
  name: 'Author',
  tableName: 'authors',
  properties: {
    id: p.integer().primary(),
    name: p.string().length(120),
    /** lower-cased, whitespace-collapsed name so "J.K. Rowling" and "j.k.  rowling" are one author */
    nameKey: p.string().length(120).unique(),
    books: () => p.manyToMany(Book).mappedBy('authors'),
  },
});
export class Author extends AuthorSchema.class {}
AuthorSchema.setClass(Author);

export const SeriesSchema = defineEntity({
  name: 'Series',
  tableName: 'series',
  properties: {
    id: p.integer().primary(),
    name: p.string().length(160),
    nameKey: p.string().length(160).unique(),
    author: () => p.manyToOne(Author).nullable().ref(),
    books: () => p.oneToMany(Book).mappedBy('series'),
  },
});
export class Series extends SeriesSchema.class {}
SeriesSchema.setClass(Series);

export const BookSchema = defineEntity({
  name: 'Book',
  tableName: 'books',
  properties: {
    id: p.integer().primary(),
    title: p.string().length(300).index(),
    authors: () => p.manyToMany(Author).pivotTable('book_authors').owner().fixedOrder(),
    series: () => p.manyToOne(Series).nullable().ref(),
    seriesPosition: p.float().nullable(),
    pageCount: p.integer().nullable(),
    coverUrl: p.string().length(2000).nullable(),
    createdBy: () => p.manyToOne(User).nullable().ref().deleteRule('set null'),
    ...timestamps,
  },
});
export class Book extends BookSchema.class {}
BookSchema.setClass(Book);

export const ReadingEntrySchema = defineEntity({
  name: 'ReadingEntry',
  tableName: 'reading_entries',
  uniques: [{ properties: ['user', 'book'] }],
  properties: {
    id: p.integer().primary(),
    user: () => p.manyToOne(User).ref().deleteRule('cascade'),
    book: () => p.manyToOne(Book).ref().deleteRule('cascade'),
    status: p.enum([...READING_STATUSES]).index(),
    /** calendar dates stored as YYYY-MM-DD strings */
    dateStarted: p.string().length(10).nullable(),
    dateFinished: p.string().length(10).nullable(),
    rating: p.integer().nullable(),
    notes: p.text().nullable(),
    ...timestamps,
  },
});
export class ReadingEntry extends ReadingEntrySchema.class {}
ReadingEntrySchema.setClass(ReadingEntry);

export type UserEntity = InferEntity<typeof UserSchema>;

export const ENTITIES = [UserSchema, AuthorSchema, SeriesSchema, BookSchema, ReadingEntrySchema];

export function nameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}
