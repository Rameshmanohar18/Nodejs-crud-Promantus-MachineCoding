import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["01-integration-testing/tests/**/*.test.js"],
    setupFiles: ["./01-integration-testing/tests/setup.js"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
