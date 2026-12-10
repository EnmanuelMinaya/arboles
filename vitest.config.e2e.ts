import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // All e2e files share one database, so they must not run in parallel.
    fileParallelism: false,
    // Module options are read when the module file is imported, so the test
    // values must be in place before any spec loads AppModule.
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ??
        'postgresql://tree_game:tree_game@localhost:5432/tree_game',
      DATABASE_SSL: process.env.DATABASE_SSL ?? 'false',
      JWT_SECRET: 'e2e-test-secret-at-least-32-bytes-long-0123456789',
      GOOGLE_CLIENT_IDS:
        'test-android.apps.googleusercontent.com,test-web.apps.googleusercontent.com',
      AUTH_ACCESS_TTL: '15m',
      AUTH_REFRESH_TTL: '60d',
      // High so the shared app is never throttled; test/auth-throttle.e2e-spec.ts
      // overrides it to 10 before loading its own app.
      AUTH_THROTTLE_LIMIT: '1000',
      AUTH_THROTTLE_TTL: '1m',
    },
  },
});
