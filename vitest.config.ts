import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({ resolve: { alias: { "@": path.resolve(import.meta.dirname, "src"), "server-only": path.resolve(import.meta.dirname, "tests/empty.ts") } }, test: { include: process.env.QA ? ["qa/*.ts"] : ["tests/**/*.test.{ts,tsx}"] } });
