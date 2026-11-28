import { randomBytes } from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // A fresh key per run: the rate-limit tests only need the API and the test to agree on it.
    env: { INTERNAL_API_KEY: randomBytes(32).toString('base64url') },
  },
});
