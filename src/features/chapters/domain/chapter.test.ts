import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Chapter } from "./chapter";

describe("Chapter", () => {
  it("creates chapters with generated id and shared timestamps", () => {
    const before = Date.now();

    const chapter = Chapter.create({
      videoId: "video-id",
      content: "00:00 Introdução",
    });

    const after = Date.now();

    assert.equal(chapter.videoId, "video-id");
    assert.equal(chapter.content, "00:00 Introdução");
    assert.equal(typeof chapter.id, "string");
    assert.ok(chapter.id.length > 0);
    assert.equal(chapter.createdAt, chapter.updatedAt);
    assert.ok(chapter.createdAt.getTime() >= before);
    assert.ok(chapter.createdAt.getTime() <= after);
  });

  it("rehydrates an existing chapter through toEntity", () => {
    const props = {
      id: "chapter-id",
      videoId: "video-id",
      content: "00:00 Abertura\n05:00 Conteúdo",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
    };

    const chapter = Chapter.toEntity(props);

    assert.ok(chapter instanceof Chapter);
    assert.deepEqual(
      {
        id: chapter.id,
        videoId: chapter.videoId,
        content: chapter.content,
        createdAt: chapter.createdAt,
        updatedAt: chapter.updatedAt,
      },
      props,
    );
  });
});
