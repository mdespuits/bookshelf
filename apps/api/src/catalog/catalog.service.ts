import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/libsql';
import { QueryOrder } from '@mikro-orm/core';
import type { z } from 'zod';
import type { bookInputSchema, bookUpdateSchema } from '@bookshelf/shared';
import { Author, Book, Series, User, nameKey } from '../entities/index.js';
import { BOOK_POPULATE } from '../common/dto.js';

type BookInput = z.output<typeof bookInputSchema>;
type BookUpdate = z.output<typeof bookUpdateSchema>;

const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

@Injectable()
export class CatalogService {
  constructor(private readonly em: EntityManager) {}

  // ---------- authors ----------
  searchAuthors(q?: string) {
    return this.em.find(
      Author,
      q ? { nameKey: { $like: like(nameKey(q)) } } : {},
      { orderBy: { name: 'asc' }, limit: 25 },
    );
  }

  /** Returns the existing author with the same (case-insensitive) name, or creates one. */
  async findOrCreateAuthor(name: string): Promise<Author> {
    const key = nameKey(name);
    const existing = await this.em.findOne(Author, { nameKey: key });
    if (existing) return existing;
    return this.em.create(Author, { name: name.trim().replace(/\s+/g, ' '), nameKey: key });
  }

  async renameAuthor(id: number, name: string): Promise<Author> {
    const author = await this.em.findOne(Author, { id });
    if (!author) throw new NotFoundException('Author not found');
    const key = nameKey(name);
    const clash = await this.em.findOne(Author, { nameKey: key, id: { $ne: id } });
    if (clash) throw new ConflictException(`There is already an author called "${clash.name}"`);
    author.name = name.trim();
    author.nameKey = key;
    await this.em.flush();
    return author;
  }

  async getAuthorWithBooks(id: number) {
    const author = await this.em.findOne(Author, { id });
    if (!author) throw new NotFoundException('Author not found');
    const books = await this.em.find(
      Book,
      { authors: { id } },
      { populate: BOOK_POPULATE, orderBy: { series: { name: 'asc' }, seriesPosition: QueryOrder.ASC_NULLS_LAST, title: 'asc' } },
    );
    return { author, books };
  }

  // ---------- series ----------
  searchSeries(q?: string) {
    return this.em.find(
      Series,
      q ? { nameKey: { $like: like(nameKey(q)) } } : {},
      { orderBy: { name: 'asc' }, limit: 25, populate: ['author'] },
    );
  }

  async findOrCreateSeries(name: string, author?: Author | null): Promise<Series> {
    const key = nameKey(name);
    const existing = await this.em.findOne(Series, { nameKey: key });
    if (existing) return existing;
    return this.em.create(Series, { name: name.trim(), nameKey: key, author: author ?? null });
  }

  async updateSeries(id: number, data: { name?: string; authorId?: number | null }): Promise<Series> {
    const series = await this.em.findOne(Series, { id }, { populate: ['author'] });
    if (!series) throw new NotFoundException('Series not found');
    if (data.name) {
      const key = nameKey(data.name);
      const clash = await this.em.findOne(Series, { nameKey: key, id: { $ne: id } });
      if (clash) throw new ConflictException(`There is already a series called "${clash.name}"`);
      series.name = data.name.trim();
      series.nameKey = key;
    }
    if (data.authorId !== undefined) {
      this.em.assign(series, { author: data.authorId ?? null });
    }
    await this.em.flush();
    await this.em.populate(series, ['author']);
    return series;
  }

  async getSeriesWithBooks(id: number) {
    const series = await this.em.findOne(Series, { id }, { populate: ['author'] });
    if (!series) throw new NotFoundException('Series not found');
    const books = await this.em.find(
      Book,
      { series: { id } },
      { populate: BOOK_POPULATE, orderBy: { seriesPosition: QueryOrder.ASC_NULLS_LAST, title: 'asc' } },
    );
    return { series, books };
  }

  // ---------- books ----------
  searchBooks(q?: string) {
    const where = q
      ? { $or: [{ title: { $like: like(q.trim()) } }, { authors: { nameKey: { $like: like(nameKey(q)) } } }, { series: { nameKey: { $like: like(nameKey(q)) } } }] }
      : {};
    return this.em.find(Book, where, { populate: BOOK_POPULATE, orderBy: { title: 'asc' }, limit: 30 });
  }

  async getBook(id: number): Promise<Book> {
    const book = await this.em.findOne(Book, { id }, { populate: BOOK_POPULATE });
    if (!book) throw new NotFoundException('Book not found');
    return book;
  }

  private async resolveAuthors(authorIds: number[], newAuthorNames: string[]): Promise<Author[]> {
    const byId = authorIds.length ? await this.em.find(Author, { id: { $in: authorIds } }) : [];
    if (byId.length !== new Set(authorIds).size) throw new BadRequestException('Unknown author');
    const ordered = authorIds.map((id) => byId.find((a) => a.id === id)!);
    for (const name of newAuthorNames) ordered.push(await this.findOrCreateAuthor(name));
    // de-duplicate while keeping order
    return [...new Map(ordered.map((a) => [a.nameKey, a])).values()];
  }

  private async resolveSeries(
    seriesId: number | null | undefined,
    newSeriesName: string | undefined,
    firstAuthor: Author | undefined,
  ): Promise<Series | null | undefined> {
    if (newSeriesName) return this.findOrCreateSeries(newSeriesName, firstAuthor);
    if (seriesId === null) return null;
    if (seriesId === undefined) return undefined;
    const series = await this.em.findOne(Series, { id: seriesId });
    if (!series) throw new BadRequestException('Unknown series');
    return series;
  }

  async createBook(input: BookInput, user: User): Promise<Book> {
    const authors = await this.resolveAuthors(input.authorIds, input.newAuthorNames);

    // Same title by one of the same authors? Point the user at the existing book instead.
    const existingAuthorIds = authors.map((a) => a.id).filter((id): id is number => !!id);
    if (existingAuthorIds.length) {
      const dupe = await this.em.findOne(Book, {
        title: { $like: input.title.trim().replace(/[\\%_]/g, (c) => `\\${c}`) },
        authors: { id: { $in: existingAuthorIds } },
      });
      if (dupe) {
        throw new ConflictException({
          statusCode: 409,
          message: `"${dupe.title}" is already in the library`,
          existingBookId: dupe.id,
        });
      }
    }

    const series = await this.resolveSeries(input.seriesId, input.newSeriesName, authors[0]);
    const book = this.em.create(Book, {
      title: input.title.trim(),
      series: series ?? null,
      seriesPosition: series ? (input.seriesPosition ?? null) : null,
      pageCount: input.pageCount ?? null,
      coverUrl: input.coverUrl ?? null,
      createdBy: user,
    });
    book.authors.set(authors);
    await this.em.flush();
    return this.getBook(book.id);
  }

  async updateBook(id: number, input: BookUpdate, user: User): Promise<Book> {
    const book = await this.getBook(id);
    if (!user.isAdmin && book.createdBy?.id !== user.id) {
      throw new ForbiddenException('Only the person who added this book (or an admin) can edit it');
    }
    if (input.title !== undefined) book.title = input.title.trim();
    if (input.authorIds !== undefined || input.newAuthorNames !== undefined) {
      const authors = await this.resolveAuthors(input.authorIds ?? [], input.newAuthorNames ?? []);
      if (!authors.length) throw new BadRequestException('A book needs at least one author');
      book.authors.set(authors);
    }
    const series = await this.resolveSeries(input.seriesId, input.newSeriesName, book.authors.getItems()[0]);
    if (series !== undefined) book.series = series as never;
    if (input.seriesPosition !== undefined) book.seriesPosition = input.seriesPosition;
    if (!book.series) book.seriesPosition = null;
    if (input.pageCount !== undefined) book.pageCount = input.pageCount;
    if (input.coverUrl !== undefined) book.coverUrl = input.coverUrl;
    await this.em.flush();
    this.em.clear();
    return this.getBook(id);
  }
}
