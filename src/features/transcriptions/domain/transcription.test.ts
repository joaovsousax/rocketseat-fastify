import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Transcription } from "./transcription";

describe("Transcription", () => {
  it("creates a transcription with generated id and shared timestamps", () => {
    const before = Date.now();

    const transcription = Transcription.create({
      videoId: "video-id",
      content: "Transcrição em pt-BR.",
    });

    const after = Date.now();

    assert.equal(transcription.videoId, "video-id");
    assert.equal(transcription.content, "Transcrição em pt-BR.");
    assert.equal(typeof transcription.id, "string");
    assert.ok(transcription.id.length > 0);
    assert.equal(transcription.createdAt, transcription.updatedAt);
    assert.ok(transcription.createdAt.getTime() >= before);
    assert.ok(transcription.createdAt.getTime() <= after);
  });

  it("rehydrates an existing transcription through toEntity", () => {
    const props = {
      id: "transcription-id",
      videoId: "video-id",
      content: "# Título\n\n- Tópico",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
    };

    const transcription = Transcription.toEntity(props);

    assert.ok(transcription instanceof Transcription);
    assert.deepEqual(
      {
        id: transcription.id,
        videoId: transcription.videoId,
        content: transcription.content,
        createdAt: transcription.createdAt,
        updatedAt: transcription.updatedAt,
      },
      props,
    );
  });
});
