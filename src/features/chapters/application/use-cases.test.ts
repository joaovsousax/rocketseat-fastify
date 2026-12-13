import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EntityAlreadyExistsError,
  EntityNotFoundError,
} from "@shared/exceptions";
import type { ChaptersRepository } from "../domain/repository";
import { Chapter } from "../domain/chapter";
import { Video } from "@features/videos/domain/video";
import { createFakeChapterGenerator } from "../../../../tests/helpers/chapter-generator";
import {
  createInMemoryRepositories,
  createUniqueViolationError,
} from "../../../../tests/helpers/in-memory-repositories";
import { CreateVideoChaptersUseCase } from "./create-video-chapters-use-case";
import { DeleteVideoChaptersUseCase } from "./delete-video-chapters-use-case";
import { GetVideoChaptersUseCase } from "./get-video-chapters-use-case";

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

function makeChapter(videoId = "video-id") {
  return Chapter.toEntity({
    id: "chapter-id",
    videoId,
    content: "00:00 Introdução",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  });
}

describe("CreateVideoChaptersUseCase", () => {
  it("generates and persists chapters for an existing video", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);

    const fake = createFakeChapterGenerator("00:00 Abertura\n05:00 Conteúdo");
    const useCase = new CreateVideoChaptersUseCase({
      ...repositories,
      chapterGenerator: fake.chapterGenerator,
    });

    const output = await useCase.execute({ videoId: video.id });

    assert.equal(output.videoId, video.id);
    assert.equal(output.content, "00:00 Abertura\n05:00 Conteúdo");
    assert.deepEqual(fake.calls, [VIDEO_URL]);

    const persisted = await repositories.chaptersRepository.getChaptersByVideoId(
      video.id,
    );

    assert.equal(persisted?.id, output.id);
  });

  it("throws EntityNotFoundError when the video does not exist", async () => {
    const repositories = createInMemoryRepositories();
    const fake = createFakeChapterGenerator();
    const useCase = new CreateVideoChaptersUseCase({
      ...repositories,
      chapterGenerator: fake.chapterGenerator,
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

  it("throws EntityAlreadyExistsError when active chapters already exist", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.chaptersRepository.seed(makeChapter(video.id));

    const fake = createFakeChapterGenerator();
    const useCase = new CreateVideoChaptersUseCase({
      ...repositories,
      chapterGenerator: fake.chapterGenerator,
    });

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      (error: unknown) => {
        assert.ok(error instanceof EntityAlreadyExistsError);
        assert.equal(error.message, "Video already has chapters.");

        return true;
      },
    );
    assert.deepEqual(fake.calls, []);
  });

  it("maps a database unique violation to EntityAlreadyExistsError", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);

    const chaptersRepository: ChaptersRepository = {
      getChaptersByVideoId: async () => undefined,
      createChapters: async () => {
        throw createUniqueViolationError();
      },
      deleteChapters: async () => undefined,
    };

    const useCase = new CreateVideoChaptersUseCase({
      videosRepository: repositories.videosRepository,
      chaptersRepository,
      chapterGenerator: createFakeChapterGenerator().chapterGenerator,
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

    const chaptersRepository: ChaptersRepository = {
      getChaptersByVideoId: async () => undefined,
      createChapters: async () => {
        throw new Error("database exploded");
      },
      deleteChapters: async () => undefined,
    };

    const useCase = new CreateVideoChaptersUseCase({
      videosRepository: repositories.videosRepository,
      chaptersRepository,
      chapterGenerator: createFakeChapterGenerator().chapterGenerator,
    });

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      /database exploded/,
    );
  });
});

describe("GetVideoChaptersUseCase", () => {
  it("returns the active chapters of an existing video", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.chaptersRepository.seed(makeChapter(video.id));

    const useCase = new GetVideoChaptersUseCase(repositories);
    const output = await useCase.execute({ videoId: video.id });

    assert.equal(output.videoId, video.id);
    assert.equal(output.content, "00:00 Introdução");
  });

  it("throws EntityNotFoundError when the video does not exist", async () => {
    const repositories = createInMemoryRepositories();
    const useCase = new GetVideoChaptersUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: "missing" }),
      /Video not found\./,
    );
  });

  it("throws EntityNotFoundError when the video has no active chapters", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.chaptersRepository.seed(makeChapter(video.id), {
      deletedAt: new Date(),
    });

    const useCase = new GetVideoChaptersUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      /Chapters not found\./,
    );
  });
});

describe("DeleteVideoChaptersUseCase", () => {
  it("soft deletes the active chapters", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);
    repositories.chaptersRepository.seed(makeChapter(video.id));

    const useCase = new DeleteVideoChaptersUseCase(repositories);
    await useCase.execute({ videoId: video.id });

    assert.equal(
      await repositories.chaptersRepository.getChaptersByVideoId(video.id),
      undefined,
    );
  });

  it("throws EntityNotFoundError when the video does not exist", async () => {
    const repositories = createInMemoryRepositories();
    const useCase = new DeleteVideoChaptersUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: "missing" }),
      /Video not found\./,
    );
  });

  it("throws EntityNotFoundError when there are no active chapters", async () => {
    const repositories = createInMemoryRepositories();
    const video = makeVideo();
    repositories.videosRepository.seed(video);

    const useCase = new DeleteVideoChaptersUseCase(repositories);

    await assert.rejects(
      () => useCase.execute({ videoId: video.id }),
      /Chapters not found\./,
    );
  });
});
