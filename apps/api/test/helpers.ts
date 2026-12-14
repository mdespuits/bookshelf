import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { MikroORM } from '@mikro-orm/libsql';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { User } from '../src/entities/index.js';
import { hashPassword } from '../src/auth/passwords.js';

export interface TestCtx {
  app: INestApplication;
  orm: MikroORM;
  /** Logged-in supertest agents keyed by username. */
  agents: Record<string, ReturnType<typeof request.agent>>;
  ids: Record<string, number>;
}

/** Boots the real AppModule against an in-memory libSQL DB with three users. */
export async function createTestApp(): Promise<TestCtx> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = configureApp(moduleRef.createNestApplication({ logger: false }));
  await app.init();
  const orm = app.get(MikroORM) as MikroORM;
  await orm.schema.refresh();

  const em = orm.em.fork();
  const people = [
    { username: 'parent', displayName: 'Parent', isAdmin: true },
    { username: 'sam', displayName: 'Sam', isAdmin: false },
    { username: 'alex', displayName: 'Alex', isAdmin: false },
  ];
  const ids: Record<string, number> = {};
  for (const p of people) {
    const u = em.create(User, { ...p, passwordHash: await hashPassword('password1') });
    await em.flush();
    ids[p.username] = u.id;
  }

  const agents: TestCtx['agents'] = {};
  for (const p of people) {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send({ username: p.username, password: 'password1' }).expect(200);
    agents[p.username] = agent;
  }
  return { app, orm, agents, ids };
}
