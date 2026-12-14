import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/libsql';
import type { z } from 'zod';
import {
  authorInputSchema,
  bookInputSchema,
  bookUpdateSchema,
  seriesInputSchema,
  type AuthorDetailDto,
  type AuthorDto,
  type AuthorInput,
  type BookDto,
  type SeriesDetailDto,
  type SeriesDto,
} from '@bookshelf/shared';
import { CurrentUser } from '../common/decorators.js';
import { toAuthorDto, toBookDto, toSeriesDto } from '../common/dto.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { Author, User } from '../entities/index.js';
import { CatalogService } from './catalog.service.js';

@Controller('authors')
export class AuthorsController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly em: EntityManager,
  ) {}

  @Get()
  async search(@Query('q') q?: string): Promise<AuthorDto[]> {
    return (await this.catalog.searchAuthors(q)).map(toAuthorDto);
  }

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number): Promise<AuthorDetailDto> {
    const { author, books } = await this.catalog.getAuthorWithBooks(id);
    return { ...toAuthorDto(author), books: books.map(toBookDto) };
  }

  /** Idempotent: an existing author with the same name is returned instead of a duplicate. */
  @Post()
  async create(@Body(new ZodValidationPipe(authorInputSchema)) body: AuthorInput): Promise<AuthorDto> {
    const author: Author = await this.catalog.findOrCreateAuthor(body.name);
    await this.em.flush();
    return toAuthorDto(author);
  }

  @Patch(':id')
  async rename(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(authorInputSchema)) body: AuthorInput,
  ): Promise<AuthorDto> {
    return toAuthorDto(await this.catalog.renameAuthor(id, body.name));
  }
}

@Controller('series')
export class SeriesController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly em: EntityManager,
  ) {}

  @Get()
  async search(@Query('q') q?: string): Promise<SeriesDto[]> {
    return (await this.catalog.searchSeries(q)).map(toSeriesDto);
  }

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number): Promise<SeriesDetailDto> {
    const { series, books } = await this.catalog.getSeriesWithBooks(id);
    return { ...toSeriesDto(series), books: books.map(toBookDto) };
  }

  @Post()
  async create(@Body(new ZodValidationPipe(seriesInputSchema)) body: z.output<typeof seriesInputSchema>): Promise<SeriesDto> {
    const author = body.authorId ? await this.em.findOne(Author, { id: body.authorId }) : null;
    const series = await this.catalog.findOrCreateSeries(body.name, author);
    await this.em.flush();
    await this.em.populate(series, ['author']);
    return toSeriesDto(series);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(seriesInputSchema.partial())) body: { name?: string; authorId?: number | null },
  ): Promise<SeriesDto> {
    return toSeriesDto(await this.catalog.updateSeries(id, body));
  }
}

@Controller('books')
export class BooksController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  async search(@Query('q') q?: string): Promise<BookDto[]> {
    return (await this.catalog.searchBooks(q)).map(toBookDto);
  }

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number): Promise<BookDto> {
    return toBookDto(await this.catalog.getBook(id));
  }

  @Post()
  async create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(bookInputSchema)) body: z.output<typeof bookInputSchema>,
  ): Promise<BookDto> {
    return toBookDto(await this.catalog.createBook(body, user));
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(bookUpdateSchema)) body: z.output<typeof bookUpdateSchema>,
  ): Promise<BookDto> {
    return toBookDto(await this.catalog.updateBook(id, body, user));
  }
}
