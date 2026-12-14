import { z } from 'zod';

export const READING_STATUSES = ['want', 'reading', 'finished', 'dnf'] as const;
export const readingStatusSchema = z.enum(READING_STATUSES);
export type ReadingStatus = z.infer<typeof readingStatusSchema>;

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  want: 'Want to read',
  reading: 'Reading',
  finished: 'Finished',
  dnf: "Didn't finish",
};

/** Calendar date as YYYY-MM-DD (no time zone games). */
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

// ---------- auth & users ----------
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.-]{3,32}$/, '3–32 letters, numbers, dots, dashes or underscores');
export const passwordSchema = z.string().min(6, 'At least 6 characters').max(200);

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, 'Required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const createUserSchema = z.object({
  username: usernameSchema,
  displayName: trimmed(1, 60),
  password: passwordSchema,
  isAdmin: z.boolean().optional().default(false),
});
export type CreateUserInput = z.input<typeof createUserSchema>;

export const adminUpdateUserSchema = z
  .object({
    displayName: trimmed(1, 60).optional(),
    isAdmin: z.boolean().optional(),
    password: passwordSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;

export const updateMeSchema = z
  .object({
    displayName: trimmed(1, 60).optional(),
    currentPassword: z.string().optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine((v) => !v.newPassword || !!v.currentPassword, {
    message: 'Current password is required to set a new one',
    path: ['currentPassword'],
  });
export type UpdateMeInput = z.infer<typeof updateMeSchema>;

// ---------- catalog ----------
export const authorInputSchema = z.object({ name: trimmed(1, 120) });
export type AuthorInput = z.infer<typeof authorInputSchema>;

export const seriesInputSchema = z.object({
  name: trimmed(1, 160),
  authorId: z.number().int().positive().nullable().optional(),
});
export type SeriesInput = z.infer<typeof seriesInputSchema>;

export const bookInputSchema = z
  .object({
    title: trimmed(1, 300),
    authorIds: z.array(z.number().int().positive()).default([]),
    newAuthorNames: z.array(trimmed(1, 120)).default([]),
    seriesId: z.number().int().positive().nullable().optional(),
    newSeriesName: trimmed(1, 160).optional(),
    seriesPosition: z.number().positive().max(10000).nullable().optional(),
    pageCount: z.number().int().positive().max(100000).nullable().optional(),
    coverUrl: z.url().max(2000).nullable().optional().or(z.literal('').transform(() => null)),
  })
  .refine((b) => b.authorIds.length + b.newAuthorNames.length > 0, {
    message: 'Add at least one author',
    path: ['authorIds'],
  });
export type BookInput = z.input<typeof bookInputSchema>;

export const bookUpdateSchema = z.object({
  title: trimmed(1, 300).optional(),
  authorIds: z.array(z.number().int().positive()).optional(),
  newAuthorNames: z.array(trimmed(1, 120)).optional(),
  seriesId: z.number().int().positive().nullable().optional(),
  newSeriesName: trimmed(1, 160).optional(),
  seriesPosition: z.number().positive().max(10000).nullable().optional(),
  pageCount: z.number().int().positive().max(100000).nullable().optional(),
  coverUrl: z.url().max(2000).nullable().optional().or(z.literal('').transform(() => null)),
});
export type BookUpdateInput = z.input<typeof bookUpdateSchema>;

// ---------- reading entries ----------
const entryFields = {
  status: readingStatusSchema,
  dateStarted: isoDateSchema.nullable().optional(),
  dateFinished: isoDateSchema.nullable().optional(),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
};

const datesInOrder = (e: { dateStarted?: string | null; dateFinished?: string | null }) =>
  !e.dateStarted || !e.dateFinished || e.dateStarted <= e.dateFinished;
const datesMsg = { message: 'Finish date must be on or after the start date', path: ['dateFinished'] };

export const entryCreateSchema = z
  .object({ bookId: z.number().int().positive(), ...entryFields })
  .refine(datesInOrder, datesMsg);
export type EntryCreateInput = z.input<typeof entryCreateSchema>;

export const entryUpdateSchema = z
  .object({ ...entryFields, status: readingStatusSchema.optional() })
  .refine(datesInOrder, datesMsg);
export type EntryUpdateInput = z.input<typeof entryUpdateSchema>;

/**
 * Fill in dates implied by a status change: moving to "reading" stamps the start date,
 * moving to "finished" stamps the finish date (and the start date if it was never set).
 */
export function applyStatusDates<
  T extends { status: ReadingStatus; dateStarted?: string | null; dateFinished?: string | null },
>(entry: T, today: string): T {
  const next = { ...entry };
  if ((next.status === 'reading' || next.status === 'finished') && !next.dateStarted) {
    next.dateStarted = today;
  }
  if (next.status === 'finished' && !next.dateFinished) {
    next.dateFinished = today;
  }
  return next;
}

export function todayIso(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---------- response DTOs ----------
export interface UserDto {
  id: number;
  username: string;
  displayName: string;
  isAdmin: boolean;
}

export interface AuthorDto {
  id: number;
  name: string;
}

export interface SeriesDto {
  id: number;
  name: string;
  author: AuthorDto | null;
}

export interface BookDto {
  id: number;
  title: string;
  authors: AuthorDto[];
  series: SeriesDto | null;
  seriesPosition: number | null;
  pageCount: number | null;
  coverUrl: string | null;
  createdById: number | null;
}

export interface EntryDto {
  id: number;
  userId: number;
  status: ReadingStatus;
  dateStarted: string | null;
  dateFinished: string | null;
  rating: number | null;
  notes: string | null;
  book: BookDto;
  updatedAt: string;
}

export interface SeriesDetailDto extends SeriesDto {
  books: BookDto[];
}

export interface AuthorDetailDto extends AuthorDto {
  books: BookDto[];
}

export interface ApiErrorBody {
  statusCode: number;
  message: string;
  issues?: { path: string; message: string }[];
}
