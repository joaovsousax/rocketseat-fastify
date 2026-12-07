import "@shared/env";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined.");
}

export const client = postgres(connectionString, {
  onnotice: process.env.NODE_ENV === "test" ? false : undefined,
});

export const db = drizzle(client, { schema });

export type Database = typeof db;

export async function closeDb() {
  await client.end();
}
