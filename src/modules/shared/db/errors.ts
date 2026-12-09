import { DrizzleQueryError } from "drizzle-orm";

type DatabaseErrorCause = {
  code?: string;
};

/** Identifica violações de unicidade do PostgreSQL (SQLSTATE 23505). */
export function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof DrizzleQueryError)) {
    return false;
  }

  const cause = error.cause as DatabaseErrorCause | undefined;

  return cause?.code === "23505";
}
