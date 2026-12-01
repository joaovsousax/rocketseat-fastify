import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { DrizzleError, DrizzleQueryError } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import { closeTestDatabase } from "../helpers/database";

describe("Videos API error handler (integration)", () => {
  let app: FastifyInstance;

  before(async () => {
    app = await buildApp({ logger: false, registerDocs: false });

    app.get("/__test__/unexpected", async () => {
      throw new Error("Unexpected failure");
    });

    app.get("/__test__/client-error", async () => {
      const error = new Error("I'm a teapot") as Error & {
        statusCode: number;
      };
      error.statusCode = 418;

      throw error;
    });

    app.get("/__test__/drizzle-query-error", async () => {
      const cause = Object.assign(new Error("connection refused"), {
        code: "ECONNREFUSED",
        detail: "connection details",
        constraint_name: "videos_pkey",
        table_name: "videos",
        column_name: "id",
      });

      throw new DrizzleQueryError("select * from videos", ["video-id"], cause);
    });

    app.get("/__test__/drizzle-error", async () => {
      throw new DrizzleError({
        message: "Database exploded",
        cause: new Error("root cause"),
      });
    });

    await app.ready();
  });

  after(async () => {
    await app.close();
    await closeTestDatabase();
  });

  it("returns 500 for unexpected errors", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/__test__/unexpected",
    });

    assert.equal(response.statusCode, 500);
    assert.deepEqual(response.json(), { message: "Unexpected failure" });
  });

  it("preserves 4xx errors thrown by handlers", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/__test__/client-error",
    });

    assert.equal(response.statusCode, 418);
    assert.deepEqual(response.json(), { message: "I'm a teapot" });
  });

  it("maps DrizzleQueryError details into the response", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/__test__/drizzle-query-error",
    });

    assert.equal(response.statusCode, 500);

    const body = response.json();

    assert.equal(body.message, "Database query error.");
    assert.equal(body.query, "select * from videos");
    assert.deepEqual(body.params, ["video-id"]);
    assert.deepEqual(body.cause, {
      message: "connection refused",
      code: "ECONNREFUSED",
      detail: "connection details",
      constraint: "videos_pkey",
      table: "videos",
      column: "id",
    });
  });

  it("returns a database error response for DrizzleError", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/__test__/drizzle-error",
    });

    assert.equal(response.statusCode, 500);

    const body = response.json();

    assert.equal(body.message, "Database error.");
    assert.deepEqual(body.cause, { message: "root cause" });
  });
});
