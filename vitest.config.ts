import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    exclude: [
      "node_modules/",
      "express-react-starter/",
      "scripts/",
      "dist/",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        "tests/",
        "scripts/",
        "express-react-starter/",
        "dist/",
      ],
    },
  },
});
