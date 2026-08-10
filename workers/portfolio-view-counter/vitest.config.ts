import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Ignore Finder/iCloud duplicate copies that break discovery/hangs.
    exclude: ["**/node_modules/**", "**/dist/**", "**/* [0-9].ts", "**/* [0-9].test.ts"],
  },
  resolve: {
    alias: {
      // Allow portfolio knowledge import from worker tests
      "@": path.resolve(__dirname, "../../src"),
    },
  },
});
