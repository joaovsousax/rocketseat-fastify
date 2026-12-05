import { defineConfig } from "drizzle-kit";
import "./src/modules/shared/env";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined.");
}

export default defineConfig({
  schema: "./src/modules/shared/db/schema.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString,
  },
});
