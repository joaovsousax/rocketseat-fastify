import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Transcription } from "../../domain/transcription";
import { toTranscriptionOutputDTO } from "./transcription.mapper";

describe("toTranscriptionOutputDTO", () => {
  it("maps a transcription entity to the output contract", () => {
    const transcription = Transcription.toEntity({
      id: "transcription-id",
      videoId: "video-id",
      content: "Transcrição em pt-BR.",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
    });

    assert.deepEqual(toTranscriptionOutputDTO(transcription), {
      id: "transcription-id",
      videoId: "video-id",
      content: "Transcrição em pt-BR.",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
    });
  });
});
