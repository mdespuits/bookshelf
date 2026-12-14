import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC (not esbuild) so NestJS gets the decorator metadata it uses for dependency injection.
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['test/**/*.test.ts'],
    env: {
      TURSO_DATABASE_URL: ':memory:',
      JWT_SECRET: 'test-secret',
    },
  },
});
