import { Body, Controller, Get, HttpCode, Post, Res, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { EntityManager } from '@mikro-orm/libsql';
import type { Response } from 'express';
import { loginSchema, type LoginInput, type UserDto } from '@bookshelf/shared';
import { CurrentUser, Public } from '../common/decorators.js';
import { toUserDto } from '../common/dto.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { User } from '../entities/index.js';
import { SESSION_COOKIE, SESSION_MAX_AGE_MS } from './auth.constants.js';
import { verifyPassword } from './passwords.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly em: EntityManager,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserDto> {
    const user = await this.em.findOne(User, { username: body.username });
    // Same message for unknown user and wrong password.
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new UnauthorizedException('Wrong username or password');
    }
    const token = await this.jwt.signAsync({ sub: user.id });
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: SESSION_MAX_AGE_MS,
      path: '/',
    });
    return toUserDto(user);
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  @Get('me')
  me(@CurrentUser() user: User): UserDto {
    return toUserDto(user);
  }
}
