import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';

/** Shared between main.ts, the Vercel entry and tests. */
export function configureApp(app: INestApplication) {
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  return app;
}
