import {
  Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException,
  Param, ParseIntPipe, Patch, Post, Query, BadRequestException,
} from '@nestjs/common';
import { EntityManager } from '@mikro-orm/libsql';
import type { FilterQuery } from '@mikro-orm/core';
import type { z } from 'zod';
import {
  applyStatusDates,
  entryCreateSchema,
  entryUpdateSchema,
  readingStatusSchema,
  todayIso,
  type EntryDto,
} from '@bookshelf/shared';
import { CurrentUser } from '../common/decorators.js';
import { toEntryDto } from '../common/dto.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { Book, ReadingEntry, User } from '../entities/index.js';

const ENTRY_POPULATE = ['book', 'book.authors', 'book.series', 'book.series.author'] as const;

function assertOwnerOrAdmin(me: User, ownerId: number) {
  if (me.id !== ownerId && !me.isAdmin) throw new ForbiddenException("You can only change your own books");
}

@Controller()
export class EntriesController {
  constructor(private readonly em: EntityManager) {}

  /** A user's shelf. Anyone may view their own; admins may view anyone's. */
  @Get('users/:userId/entries')
  async list(
    @CurrentUser() me: User,
    @Param('userId', ParseIntPipe) userId: number,
    @Query('status') status?: string,
    @Query('bookId') bookId?: string,
  ): Promise<EntryDto[]> {
    assertOwnerOrAdmin(me, userId);
    const where: FilterQuery<ReadingEntry> = { user: userId };
    if (status) {
      const parsed = readingStatusSchema.safeParse(status);
      if (!parsed.success) throw new BadRequestException('Unknown status');
      where.status = parsed.data;
    }
    if (bookId) where.book = Number(bookId);
    const entries = await this.em.find(ReadingEntry, where, {
      populate: ENTRY_POPULATE,
      orderBy: [{ dateFinished: 'desc' }, { dateStarted: 'desc' }, { updatedAt: 'desc' }],
    });
    return entries.map(toEntryDto);
  }

  @Post('users/:userId/entries')
  async create(
    @CurrentUser() me: User,
    @Param('userId', ParseIntPipe) userId: number,
    @Body(new ZodValidationPipe(entryCreateSchema)) body: z.output<typeof entryCreateSchema>,
  ): Promise<EntryDto> {
    assertOwnerOrAdmin(me, userId);
    const owner = await this.em.findOne(User, { id: userId });
    if (!owner) throw new NotFoundException('User not found');
    const book = await this.em.findOne(Book, { id: body.bookId });
    if (!book) throw new NotFoundException('Book not found');
    if (await this.em.count(ReadingEntry, { user: owner, book })) {
      throw new ConflictException('That book is already on this shelf');
    }
    const data = applyStatusDates(body, todayIso());
    const entry = this.em.create(ReadingEntry, {
      user: owner,
      book,
      status: data.status,
      dateStarted: data.dateStarted ?? null,
      dateFinished: data.dateFinished ?? null,
      rating: data.rating ?? null,
      notes: data.notes ?? null,
    });
    await this.em.flush();
    await this.em.populate(entry, ENTRY_POPULATE);
    return toEntryDto(entry);
  }

  @Patch('entries/:id')
  async update(
    @CurrentUser() me: User,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(entryUpdateSchema)) body: z.output<typeof entryUpdateSchema>,
  ): Promise<EntryDto> {
    const entry = await this.em.findOne(ReadingEntry, { id }, { populate: ENTRY_POPULATE });
    if (!entry) throw new NotFoundException('Entry not found');
    assertOwnerOrAdmin(me, entry.user.id);

    const merged = {
      status: body.status ?? entry.status,
      dateStarted: body.dateStarted !== undefined ? body.dateStarted : entry.dateStarted,
      dateFinished: body.dateFinished !== undefined ? body.dateFinished : entry.dateFinished,
    };
    // Only auto-stamp dates when the status actually changes.
    const next = body.status && body.status !== entry.status ? applyStatusDates(merged, todayIso()) : merged;
    if (next.dateStarted && next.dateFinished && next.dateStarted > next.dateFinished) {
      throw new BadRequestException('Finish date must be on or after the start date');
    }
    entry.status = next.status;
    entry.dateStarted = next.dateStarted ?? null;
    entry.dateFinished = next.dateFinished ?? null;
    if (body.rating !== undefined) entry.rating = body.rating;
    if (body.notes !== undefined) entry.notes = body.notes;
    await this.em.flush();
    return toEntryDto(entry);
  }

  @Delete('entries/:id')
  @HttpCode(204)
  async remove(@CurrentUser() me: User, @Param('id', ParseIntPipe) id: number): Promise<void> {
    const entry = await this.em.findOne(ReadingEntry, { id });
    if (!entry) throw new NotFoundException('Entry not found');
    assertOwnerOrAdmin(me, entry.user.id);
    await this.em.remove(entry).flush();
  }
}
