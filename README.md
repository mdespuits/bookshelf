# Bookshelf

A small, mobile-first reading tracker for the family. Everyone keeps their own shelf
(want to read, reading now, finished) with start and finish dates. Admins can see and
edit everyone's shelf and manage accounts.

## Stack

- `apps/web`: Vite, React, Tailwind v4, shadcn/ui, React Router, TanStack Query
- `apps/api`: NestJS, MikroORM on libSQL (Turso)
- `packages/shared`: Zod schemas and types used by both
- Turborepo + pnpm workspaces, Vitest everywhere

## Local development

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # then edit the values
pnpm --filter @bookshelf/api db:migrate
pnpm --filter @bookshelf/api db:seed     # creates the first admin from SEED_* vars
pnpm dev                                 # web on :5173, API on :3100
pnpm test
```

## Deployment (Vercel)

Two Vercel projects from this repo:

| Project | Root directory | Notes |
|---|---|---|
| API | `apps/api` | NestJS function. Needs `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `JWT_SECRET`. |
| Web | `apps/web` | Static Vite build. `vercel.json` rewrites `/api/*` to the API project so cookies stay same-origin. |

Migrations run automatically during every production build of the API
(`apps/api/src/scripts/migrate.ts`, wired up in `apps/api/vercel.json`). Preview builds skip them.

To create the first admin in Turso, run the seed from your machine:

```bash
cd apps/api
TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... SEED_USERNAME=... SEED_PASSWORD=... npx mikro-orm seeder:run
```
