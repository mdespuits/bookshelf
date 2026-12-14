import { Module } from '@nestjs/common';
import { AuthorsController, BooksController, SeriesController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';

@Module({
  controllers: [AuthorsController, SeriesController, BooksController],
  providers: [CatalogService],
})
export class CatalogModule {}
