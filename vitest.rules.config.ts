import { defineConfig } from 'vitest/config';

// Security-rules tests run in Node against the Firestore emulator
// (started by `npm run test:rules` via `firebase emulators:exec`).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/rules/**/*.test.ts'],
    testTimeout: 20000,
    fileParallelism: false,
  },
});
