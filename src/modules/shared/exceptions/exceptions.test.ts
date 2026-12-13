import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ApplicationError,
  EntityAlreadyExistsError,
  EntityNotFoundError,
} from "./index";

describe("ApplicationError", () => {
  it("is an Error with the subclass name", () => {
    const error = new ApplicationError("something went wrong");

    assert.ok(error instanceof Error);
    assert.equal(error.name, "ApplicationError");
    assert.equal(error.message, "something went wrong");
  });

  it("preserves the subclass name in derived errors", () => {
    assert.equal(new EntityNotFoundError("Video").name, "EntityNotFoundError");
    assert.equal(
      new EntityAlreadyExistsError().name,
      "EntityAlreadyExistsError",
    );
  });
});

describe("EntityNotFoundError", () => {
  it("builds a standardized not found message", () => {
    assert.equal(new EntityNotFoundError("Video").message, "Video not found.");
  });
});

describe("EntityAlreadyExistsError", () => {
  it("uses the default message when none is provided", () => {
    assert.equal(
      new EntityAlreadyExistsError().message,
      "Entity already exists.",
    );
  });

  it("uses a custom message when provided", () => {
    assert.equal(
      new EntityAlreadyExistsError("Video already has chapters.").message,
      "Video already has chapters.",
    );
  });
});
