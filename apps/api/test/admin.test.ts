import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestCtx } from './helpers.js';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createTestApp(); });
afterAll(async () => { await ctx.app.close(); });

describe('admin flag', () => {
  it('only admins can create users', async () => {
    const body = { username: 'jamie', displayName: 'Jamie', password: 'password1' };
    await ctx.agents.sam.post('/api/users').send(body).expect(403);
    const res = await ctx.agents.parent.post('/api/users').send(body).expect(201);
    expect(res.body).toMatchObject({ username: 'jamie', isAdmin: false });
    await ctx.agents.parent.post('/api/users').send(body).expect(409);
  });

  it('admins can promote a user, who then gets admin access', async () => {
    await ctx.agents.sam.post('/api/users').send({ username: 'user1', displayName: 'X', password: 'password1' }).expect(403);
    await ctx.agents.parent.patch(`/api/users/${ctx.ids.sam}`).send({ isAdmin: true }).expect(200);
    await ctx.agents.sam.post('/api/users').send({ username: 'user1', displayName: 'X', password: 'password1' }).expect(201);
  });

  it('demoting takes effect immediately, even with an existing session', async () => {
    await ctx.agents.parent.patch(`/api/users/${ctx.ids.sam}`).send({ isAdmin: false }).expect(200);
    await ctx.agents.sam.post('/api/users').send({ username: 'user2', displayName: 'X', password: 'password1' }).expect(403);
  });

  it('refuses to remove the last admin', async () => {
    const res = await ctx.agents.parent.patch(`/api/users/${ctx.ids.parent}`).send({ isAdmin: false }).expect(409);
    expect(res.body.message).toMatch(/at least one admin/);
  });

  it('allows demoting an admin when another admin exists', async () => {
    await ctx.agents.parent.patch(`/api/users/${ctx.ids.alex}`).send({ isAdmin: true }).expect(200);
    await ctx.agents.alex.patch(`/api/users/${ctx.ids.parent}`).send({ isAdmin: false }).expect(200);
    await ctx.agents.parent.post('/api/users').send({ username: 'user3', displayName: 'X', password: 'password1' }).expect(403);
  });

  it('admins can reset a password', async () => {
    await ctx.agents.alex.patch(`/api/users/${ctx.ids.sam}`).send({ password: 'reset123' }).expect(200);
    await request(ctx.app.getHttpServer())
      .post('/api/auth/login').send({ username: 'sam', password: 'reset123' }).expect(200);
  });
});
