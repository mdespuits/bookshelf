import { MikroORM } from '@mikro-orm/libsql';
import { createOrmConfig } from '../mikro-orm.config.js';

/**
 * Applies pending migrations. Runs during Vercel production builds (see vercel.json),
 * where the Turso credentials are available; skipped for preview builds so a preview
 * can never change the production database.
 */
async function main() {
  if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') {
    console.log(`Skipping migrations for VERCEL_ENV=${process.env.VERCEL_ENV}.`);
    return;
  }
  const orm = await MikroORM.init(createOrmConfig({ preferTs: false }));
  try {
    const applied = await orm.migrator.up();
    console.log(applied.length ? `Applied ${applied.map((m) => m.name).join(', ')}` : 'Database is up to date.');
  } finally {
    await orm.close(true);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
