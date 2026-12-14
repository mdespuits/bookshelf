import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { EntityManager } from '@mikro-orm/libsql';
import { ADMIN_ONLY, IS_PUBLIC, type AuthedRequest } from '../common/decorators.js';
import { User } from '../entities/index.js';
import { SESSION_COOKIE } from './auth.constants.js';

/**
 * Global guard: every route needs a valid session cookie unless marked @Public().
 * The user is re-loaded from the database on every request, so removing someone's
 * admin flag (or their account) takes effect immediately.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly em: EntityManager,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token: string | undefined = req.cookies?.[SESSION_COOKIE];
    if (!token) throw new UnauthorizedException('Please log in');

    let userId: number;
    try {
      const payload = await this.jwt.verifyAsync<{ sub: number }>(token);
      userId = payload.sub;
    } catch {
      throw new UnauthorizedException('Your session has expired, please log in again');
    }

    const user = await this.em.findOne(User, { id: userId });
    if (!user) throw new UnauthorizedException('Please log in');
    req.user = user;

    if (this.reflector.getAllAndOverride<boolean>(ADMIN_ONLY, targets) && !user.isAdmin) {
      throw new ForbiddenException('Admins only');
    }
    return true;
  }
}
