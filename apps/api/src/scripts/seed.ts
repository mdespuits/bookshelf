import { MikroORM } from '@mikro-orm/libsql';
import { createOrmConfig } from '../mikro-orm.config.js';
import { DatabaseSeeder } from '../seeders/DatabaseSeeder.js';

/**
 * Creates the first admin from SEED_USERNAME / SEED_PASSWORD when the database has no users.
 * Runs after migrations during Vercel production builds; does nothing once anyone exists.
 */
async function main() {
  if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') {
    console.log(`Skipping seed for VERCEL_ENV=${process.env.VERCEL_ENV}.`);
    return;
  }
  if (!process.env.SEED_USERNAME || !process.env.SEED_PASSWORD) {
    console.log('SEED_USERNAME / SEED_PASSWORD not set, skipping seed.');
    return;
  }
  const orm = await MikroORM.init(createOrmConfig({ preferTs: false }));
  try {
    await new DatabaseSeeder().run(orm.em.fork());
  } finally {
    await orm.close(true);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
