import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { User } from '../entities/index.js';
import { hashPassword } from '../auth/passwords.js';

/** Creates the first user (an admin) from SEED_* env vars, if no users exist yet. */
export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    if (await em.count(User, {})) {
      console.log('Users already exist, skipping seed.');
      return;
    }
    const username = process.env.SEED_USERNAME?.trim().toLowerCase();
    const password = process.env.SEED_PASSWORD;
    if (!username || !password) throw new Error('Set SEED_USERNAME and SEED_PASSWORD to seed the first user');
    em.create(User, {
      username,
      displayName: process.env.SEED_DISPLAY_NAME ?? username,
      passwordHash: await hashPassword(password),
      isAdmin: true,
    });
    await em.flush();
    console.log(`Created admin user "${username}".`);
  }
}
