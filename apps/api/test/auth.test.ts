import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestCtx } from './helpers.js';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createTestApp(); });
afterAll(async () => { await ctx.app.close(); });

describe('auth', () => {
  it('rejects unauthenticated requests', async () => {
    await request(ctx.app.getHttpServer()).get('/api/books').expect(401);
  });

  it('rejects a wrong password with a generic message', async () => {
    const res = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'sam', password: 'nope' })
      .expect(401);
    expect(res.body.message).toBe('Wrong username or password');
  });

  it('sets an httpOnly session cookie and returns the user', async () => {
    const res = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'SAM', password: 'password1' })
      .expect(200);
    expect(res.body).toMatchObject({ username: 'sam', isAdmin: false });
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toMatch(/bookshelf_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
  });

  it('returns the current user from /me', async () => {
    const res = await ctx.agents.sam.get('/api/auth/me').expect(200);
    expect(res.body.username).toBe('sam');
  });

  it('logout clears the session', async () => {
    const agent = request.agent(ctx.app.getHttpServer());
    await agent.post('/api/auth/login').send({ username: 'alex', password: 'password1' }).expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('lets users change their own password only with the current one', async () => {
    await ctx.agents.alex.patch('/api/users/me').send({ newPassword: 'newpass1' }).expect(400);
    await ctx.agents.alex.patch('/api/users/me').send({ currentPassword: 'wrong', newPassword: 'newpass1' }).expect(400);
    await ctx.agents.alex.patch('/api/users/me').send({ currentPassword: 'password1', newPassword: 'newpass1' }).expect(200);
    await request(ctx.app.getHttpServer())
      .post('/api/auth/login').send({ username: 'alex', password: 'newpass1' }).expect(200);
  });
});
