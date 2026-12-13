import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  errorResponseSchema,
  notFoundResponseSchema,
  validationErrorResponseSchema,
} from "./http-schema";

describe("validationErrorResponseSchema", () => {
  it("parses a validation error response", () => {
    const payload = {
      message: "Validation error.",
      errors: [{ field: "url", message: "Invalid URL" }],
    };

    assert.deepEqual(validationErrorResponseSchema.parse(payload), payload);
  });

  it("rejects an unexpected message", () => {
    assert.throws(() =>
      validationErrorResponseSchema.parse({
        message: "Other error.",
        errors: [],
      }),
    );
  });
});

describe("notFoundResponseSchema", () => {
  it("parses a not found response", () => {
    assert.deepEqual(notFoundResponseSchema.parse({ message: "Video not found." }), {
      message: "Video not found.",
    });
  });

  it("rejects a non-string message", () => {
    assert.throws(() => notFoundResponseSchema.parse({ message: 404 }));
  });
});

describe("errorResponseSchema", () => {
  it("parses a minimal error response", () => {
    assert.deepEqual(errorResponseSchema.parse({ message: "Internal error." }), {
      message: "Internal error.",
    });
  });

  it("parses database error details", () => {
    const payload = {
      message: "Database query error.",
      query: "select * from videos",
      params: ["video-id"],
      cause: {
        message: "duplicate key",
        code: "23505",
        detail: "Key already exists",
        constraint: "videos_pkey",
        table: "videos",
        column: "id",
      },
    };

    assert.deepEqual(errorResponseSchema.parse(payload), payload);
  });

  it("rejects a non-string query and invalid cause", () => {
    assert.throws(() =>
      errorResponseSchema.parse({ message: "Error.", query: 123 }),
    );
    assert.throws(() =>
      errorResponseSchema.parse({ message: "Error.", cause: { code: "23505" } }),
    );
  });
});
