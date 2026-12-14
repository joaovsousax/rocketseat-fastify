import dotenv from "dotenv";

process.env.NODE_ENV = "test";
process.env.DOTENV_QUIET = "true";

dotenv.config({ path: ".env.local" });
dotenv.config();

process.env.JWT_SECRET = "test-jwt-secret-for-unit-tests";

const configuredUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

if (!configuredUrl) {
  throw new Error(
    "DATABASE_URL is required to run integration and E2E tests. Copy .env.example to .env and start the database.",
  );
}

const url = new URL(configuredUrl);

if (!process.env.TEST_DATABASE_URL) {
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ""));

  if (!databaseName) {
    throw new Error(`Could not determine the database name from "${configuredUrl}".`);
  }

  url.pathname = `/${databaseName}_test`;
}

process.env.DATABASE_URL = url.toString();
