import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths let the same build run on any host and inside an Android app.
  base: './',
  // An uncommon port, so the game does not meet other projects on the same computer.
  server: { port: 5310 },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  test: { include: ['tests/**/*.test.ts'] },
});
