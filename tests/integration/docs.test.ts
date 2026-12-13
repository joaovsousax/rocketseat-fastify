import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildInMemoryApp } from "../helpers/app";

describe("API documentation (integration)", () => {
  let app: FastifyInstance;

  before(async () => {
    const context = await buildInMemoryApp({ registerDocs: true });
    app = context.app;
  });

  after(async () => {
    await app.close();
  });

  it("serves the OpenAPI spec with the registered routes", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/docs/openapi.json",
    });

    assert.equal(response.statusCode, 200);

    const spec = response.json();

    assert.equal(spec.openapi, "3.1.0");
    assert.equal(spec.info.title, "Videos API");
    assert.ok(spec.paths["/api/v2/video"]);
    assert.ok(spec.paths["/api/v1/videos/{id}/chapters"]);
    assert.ok(spec.paths["/api/v1/videos/{id}/transcriptions"]);
  });
});
