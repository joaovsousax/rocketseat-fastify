import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  conflictResponseSchema,
  videoTranscriptionResponseSchema,
  videoTranscriptionSchema,
} from "./schemas";

const VALID_TRANSCRIPTION = {
  id: "transcription-id",
  videoId: "video-id",
  content: "# Título\n\n- Tópico",
  createdAt: new Date("2024-01-01T00:00:00.000Z"),
  updatedAt: new Date("2024-01-02T00:00:00.000Z"),
};

describe("videoTranscriptionSchema", () => {
  it("parses the transcription contract", () => {
    assert.deepEqual(
      videoTranscriptionSchema.parse(VALID_TRANSCRIPTION),
      VALID_TRANSCRIPTION,
    );
  });

  it("rejects missing fields and invalid types", () => {
    assert.throws(() => videoTranscriptionSchema.parse({}));
    assert.throws(() =>
      videoTranscriptionSchema.parse({ ...VALID_TRANSCRIPTION, videoId: 1 }),
    );
  });
});

describe("videoTranscriptionResponseSchema", () => {
  it("parses the transcription response contract", () => {
    const parsed = videoTranscriptionResponseSchema.parse(VALID_TRANSCRIPTION);

    assert.equal(parsed.id, "transcription-id");
    assert.equal(parsed.content, VALID_TRANSCRIPTION.content);
  });
});

describe("transcriptions conflictResponseSchema", () => {
  it("accepts the expected conflict message", () => {
    assert.deepEqual(
      conflictResponseSchema.parse({
        message: "Video already has a transcription.",
      }),
      { message: "Video already has a transcription." },
    );
  });

  it("rejects any other message", () => {
    assert.throws(() =>
      conflictResponseSchema.parse({ message: "Another conflict." }),
    );
  });
});
