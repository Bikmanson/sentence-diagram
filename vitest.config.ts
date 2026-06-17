import { defineConfig } from 'vitest/config';

// Tests run against the pure parser/layout layers (plain data in/out), so a
// Node environment is sufficient — no DOM or Konva needed.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
});
