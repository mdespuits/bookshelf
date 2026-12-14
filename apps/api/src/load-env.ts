import { existsSync } from 'node:fs';

// Local dev convenience: load apps/api/.env when present (Vercel injects env vars directly).
if (existsSync('.env') && !process.env.VITEST) process.loadEnvFile('.env');
