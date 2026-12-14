import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { EntriesController } from './entries/entries.controller.js';
import { UsersController } from './users/users.controller.js';
import ormConfig from './mikro-orm.config.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [MikroOrmModule.forRoot(ormConfig), AuthModule, CatalogModule],
  controllers: [HealthController, UsersController, EntriesController],
})
export class AppModule {}
