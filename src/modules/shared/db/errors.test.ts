import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DrizzleError, DrizzleQueryError } from "drizzle-orm";
import { isUniqueViolation } from "./errors";

function queryError(cause: Error & { code?: string }) {
  return new DrizzleQueryError("insert into videos values ($1)", ["id"], cause);
}

describe("isUniqueViolation", () => {
  it("returns true for DrizzleQueryError caused by PostgreSQL 23505", () => {
    const error = queryError(
      Object.assign(new Error("duplicate key"), { code: "23505" }),
    );

    assert.equal(isUniqueViolation(error), true);
  });

  it("returns false for other PostgreSQL error codes", () => {
    const error = queryError(
      Object.assign(new Error("foreign key"), { code: "23503" }),
    );

    assert.equal(isUniqueViolation(error), false);
  });

  it("returns false when the cause has no error code", () => {
    assert.equal(isUniqueViolation(queryError(new Error("unknown"))), false);
  });

  it("returns false for non-Drizzle errors", () => {
    assert.equal(isUniqueViolation(new Error("duplicate key")), false);
    assert.equal(isUniqueViolation("23505"), false);
    assert.equal(isUniqueViolation(undefined), false);
  });

  it("returns false for DrizzleError that is not a query error", () => {
    assert.equal(
      isUniqueViolation(new DrizzleError({ message: "database error" })),
      false,
    );
  });
});
