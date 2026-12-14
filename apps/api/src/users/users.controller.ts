import { Body, ConflictException, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/libsql';
import {
  adminUpdateUserSchema,
  createUserSchema,
  updateMeSchema,
  type AdminUpdateUserInput,
  type UpdateMeInput,
  type UserDto,
} from '@bookshelf/shared';
import type { z } from 'zod';
import { AdminOnly, CurrentUser } from '../common/decorators.js';
import { toUserDto } from '../common/dto.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { User } from '../entities/index.js';
import { hashPassword, verifyPassword } from '../auth/passwords.js';

@Controller('users')
export class UsersController {
  constructor(private readonly em: EntityManager) {}

  /** Everyone can see who's in the family (used for display names). */
  @Get()
  async list(): Promise<UserDto[]> {
    const users = await this.em.find(User, {}, { orderBy: { displayName: 'asc' } });
    return users.map(toUserDto);
  }

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number): Promise<UserDto> {
    const user = await this.em.findOne(User, { id });
    if (!user) throw new NotFoundException('User not found');
    return toUserDto(user);
  }

  @AdminOnly()
  @Post()
  async create(@Body(new ZodValidationPipe(createUserSchema)) body: z.output<typeof createUserSchema>): Promise<UserDto> {
    if (await this.em.count(User, { username: body.username })) {
      throw new ConflictException('That username is already taken');
    }
    const user = this.em.create(User, {
      username: body.username,
      displayName: body.displayName,
      passwordHash: await hashPassword(body.password),
      isAdmin: body.isAdmin,
    });
    await this.em.flush();
    return toUserDto(user);
  }

  /** Change your own display name or password. */
  @Patch('me')
  async updateMe(
    @CurrentUser() me: User,
    @Body(new ZodValidationPipe(updateMeSchema)) body: UpdateMeInput,
  ): Promise<UserDto> {
    if (body.displayName) me.displayName = body.displayName;
    if (body.newPassword) {
      if (!(await verifyPassword(body.currentPassword ?? '', me.passwordHash))) {
        throw new BadRequestException('Current password is wrong');
      }
      me.passwordHash = await hashPassword(body.newPassword);
    }
    await this.em.flush();
    return toUserDto(me);
  }

  /** Admins: rename, reset password, or grant/revoke admin. */
  @AdminOnly()
  @Patch(':id')
  async adminUpdate(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(adminUpdateUserSchema)) body: AdminUpdateUserInput,
  ): Promise<UserDto> {
    const user = await this.em.findOne(User, { id });
    if (!user) throw new NotFoundException('User not found');

    if (body.isAdmin === false && user.isAdmin) {
      const admins = await this.em.count(User, { isAdmin: true });
      if (admins <= 1) throw new ConflictException('There must always be at least one admin');
    }
    if (body.displayName !== undefined) user.displayName = body.displayName;
    if (body.isAdmin !== undefined) user.isAdmin = body.isAdmin;
    if (body.password) user.passwordHash = await hashPassword(body.password);
    await this.em.flush();
    return toUserDto(user);
  }
}
