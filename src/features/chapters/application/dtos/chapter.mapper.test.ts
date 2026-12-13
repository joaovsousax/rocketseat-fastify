import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Chapter } from "../../domain/chapter";
import { toChapterOutputDTO } from "./chapter.mapper";

describe("toChapterOutputDTO", () => {
  it("maps a chapter entity to the output contract", () => {
    const chapter = Chapter.toEntity({
      id: "chapter-id",
      videoId: "video-id",
      content: "00:00 Introdução",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
    });

    assert.deepEqual(toChapterOutputDTO(chapter), {
      id: "chapter-id",
      videoId: "video-id",
      content: "00:00 Introdução",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
    });
  });
});
