import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  conflictResponseSchema,
  videoChaptersResponseSchema,
  videoChaptersSchema,
} from "./schemas";

const VALID_CHAPTERS = {
  id: "chapter-id",
  videoId: "video-id",
  content: "00:00 Introdução\n05:00 Conteúdo",
  createdAt: new Date("2024-01-01T00:00:00.000Z"),
  updatedAt: new Date("2024-01-02T00:00:00.000Z"),
};

describe("videoChaptersSchema", () => {
  it("parses the chapters contract", () => {
    assert.deepEqual(videoChaptersSchema.parse(VALID_CHAPTERS), VALID_CHAPTERS);
  });

  it("rejects missing fields and invalid types", () => {
    assert.throws(() => videoChaptersSchema.parse({}));
    assert.throws(() =>
      videoChaptersSchema.parse({ ...VALID_CHAPTERS, id: 123 }),
    );
  });
});

describe("videoChaptersResponseSchema", () => {
  it("parses the chapters response contract", () => {
    const parsed = videoChaptersResponseSchema.parse(VALID_CHAPTERS);

    assert.equal(parsed.videoId, "video-id");
    assert.equal(parsed.content, VALID_CHAPTERS.content);
  });
});

describe("chapters conflictResponseSchema", () => {
  it("accepts the expected conflict message", () => {
    assert.deepEqual(
      conflictResponseSchema.parse({ message: "Video already has chapters." }),
      { message: "Video already has chapters." },
    );
  });

  it("rejects any other message", () => {
    assert.throws(() =>
      conflictResponseSchema.parse({ message: "Another conflict." }),
    );
  });
});
