import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EntityAlreadyExistsError,
  EntityNotFoundError,
} from "@shared/exceptions";
import type { TranscriptionsRepository } from "../domain/repository";
import { Transcription } from "../domain/transcription";
import { Video } from "@features/videos/domain/video";
import {
  createInMemoryRepositories,
  createUniqueViolationError,
} from "../../../../tests/helpers/in-memory-repositories";
import { createFakeTranscriber } from "../../../../tests/helpers/transcriber";
import { CreateVideoTranscriptionUseCase } from "./create-video-transcription-use-case";
import { DeleteVideoTranscriptionUseCase } from "./delete-video-transcription-use-case";
import { GetVideoTranscriptionUseCase } from "./get-video-transcription-use-case";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

function makeVideo(id = "video-id") {
  return Video.toEntity({
    id,
    createdBy: "user-id",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    videoUrl: VIDEO_URL,
    videoId: "dQw4w9WgXcQ",
  });
}

function makeTranscription(videoId = "video-id") {
  return Transcription.toEntity({
    id: "transcription-id",
    videoId,
    content: "Transcrição em pt-BR.",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  });
}

describe("CreateVideoTranscriptionUseCase", () => {
  it("transcribes and persists content for an existing video", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);

    const fake = createFakeTranscriber("# Transcrição\n\n- Conteúdo");
    const useCase = new CreateVideoTranscriptionUseCase({
      ...repositories,
      transcriber: fake.transcriber,
    });

    const output = await useCase.execute({ videoId: video.id });

    assert.equal(output.videoId, video.id);
    assert.equal(output.content, "# Transcrição\n\n- Conteúdo");
    assert.deepEqual(fake.calls, [VIDEO_URL]);

    const persisted =
      await repositories.transcriptionsRepository.getTranscriptionByVideoId(
        video.id,
      );

    assert.equal(persisted?.id, output.id);
  });

  it("throws EntityNotFoundError when the video does not exist", async () => {
    const repositories = createInMemoryRepositories();
    const fake = createFakeTranscriber();
    const useCase = new CreateVideoTranscriptionUseCase({
      ...repositories,
      transcriber: fake.transcriber,
    });

    await assert.rejects(
      () => useCase.execute({ videoId: "missing" }),
      (error: unknown) => {
        assert.ok(error instanceof EntityNotFoundError);
        assert.equal(error.message, "Video not found.");

        return true;
      },
    );
    assert.deepEqual(fake.calls, []);
  });

  it("throws EntityAlreadyExistsError when an active transcription exists", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.transcriptionsRepository.seed(makeTranscription(video.id));

    const fake = createFakeTranscriber();
    const useCase = new CreateVideoTranscriptionUseCase({
      ...repositories,
      transcriber: fake.transcriber,
    });

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      (error: unknown) => {
        assert.ok(error instanceof EntityAlreadyExistsError);
        assert.equal(error.message, "Video already has a transcription.");

        return true;
      },
    );
    assert.deepEqual(fake.calls, []);
  });

  it("maps a database unique violation to EntityAlreadyExistsError", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);

    const transcriptionsRepository: TranscriptionsRepository = {
      getTranscriptionByVideoId: async () => undefined,
      createTranscription: async () => {
        throw createUniqueViolationError();
      },
      deleteTranscription: async () => undefined,
    };

    const useCase = new CreateVideoTranscriptionUseCase({
      videosRepository: repositories.videosRepository,
      transcriptionsRepository,
      transcriber: createFakeTranscriber().transcriber,
    });

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      EntityAlreadyExistsError,
    );
  });

  it("rethrows unexpected repository errors", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);

    const transcriptionsRepository: TranscriptionsRepository = {
      getTranscriptionByVideoId: async () => undefined,
      createTranscription: async () => {
        throw new Error("database exploded");
      },
      deleteTranscription: async () => undefined,
    };

    const useCase = new CreateVideoTranscriptionUseCase({
      videosRepository: repositories.videosRepository,
      transcriptionsRepository,
      transcriber: createFakeTranscriber().transcriber,
    });

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      /database exploded/,
    );
  });
});

describe("GetVideoTranscriptionUseCase", () => {
  it("returns the active transcription of an existing video", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.transcriptionsRepository.seed(makeTranscription(video.id));

    const useCase = new GetVideoTranscriptionUseCase(repositories);
    const output = await useCase.execute({ videoId: video.id });

    assert.equal(output.videoId, video.id);
    assert.equal(output.content, "Transcrição em pt-BR.");
  });

  it("throws EntityNotFoundError when the video does not exist", async () => {
    const repositories = createInMemoryRepositories();
    const useCase = new GetVideoTranscriptionUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: "missing" }),
      /Video not found\./,
    );
  });

  it("throws EntityNotFoundError when the video has no active transcription", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.transcriptionsRepository.seed(makeTranscription(video.id), {
      deletedAt: new Date(),
    });

    const useCase = new GetVideoTranscriptionUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      /Transcription not found\./,
    );
  });
});

describe("DeleteVideoTranscriptionUseCase", () => {
  it("soft deletes the active transcription", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.transcriptionsRepository.seed(makeTranscription(video.id));

    const useCase = new DeleteVideoTranscriptionUseCase(repositories);
    await useCase.execute({ videoId: video.id });

    assert.equal(
      await repositories.transcriptionsRepository.getTranscriptionByVideoId(
        video.id,
      ),
      undefined,
    );
  });

  it("throws EntityNotFoundError when the video does not exist", async () => {
    const repositories = createInMemoryRepositories();
    const useCase = new DeleteVideoTranscriptionUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: "missing" }),
      /Video not found\./,
    );
  });

  it("throws EntityNotFoundError when there is no active transcription", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);

    const useCase = new DeleteVideoTranscriptionUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      /Transcription not found\./,
    );
  });
});
