import './load-env.js';
import { defineConfig } from '@mikro-orm/libsql';
import { Migrator } from '@mikro-orm/migrations';
import { SeedManager } from '@mikro-orm/seeder';
import { ENTITIES } from './entities/index.js';

function databaseUrl(): string {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return url;
  // Vercel functions have a read-only file system, so a local file database can't work there.
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    throw new Error('TURSO_DATABASE_URL is not set. Add it (and TURSO_AUTH_TOKEN) in the Vercel project settings.');
  }
  return 'file:local.db';
}

export function createOrmConfig(overrides: Parameters<typeof defineConfig>[0] = {}) {
  return defineConfig({
    entities: ENTITIES,
    dbName: databaseUrl(),
    password: process.env.TURSO_AUTH_TOKEN || undefined,
    extensions: [Migrator, SeedManager],
    migrations: {
      path: 'dist/migrations',
      pathTs: 'src/migrations',
      snapshot: false,
    },
    seeder: {
      path: 'dist/seeders',
      pathTs: 'src/seeders',
      defaultSeeder: 'DatabaseSeeder',
    },
    debug: process.env.MIKRO_ORM_DEBUG === 'true',
    ...overrides,
  });
}

export default createOrmConfig();
