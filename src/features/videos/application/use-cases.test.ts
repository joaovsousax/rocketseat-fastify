import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EntityNotFoundError } from "@shared/exceptions";
import { InMemoryVideosRepository } from "../../../../tests/helpers/in-memory-repositories";
import { Video } from "../domain/video";
import { CreateVideoUseCase } from "./create-video-use-case";
import { GetVideoByIdUseCase } from "./get-video-by-id-use-case";
import { ListVideosUseCase } from "./list-videos-use-case";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

function makeVideo(overrides: Partial<Parameters<typeof Video.toEntity>[0]> = {}) {
  return Video.toEntity({
    id: "video-id",
    createdBy: "user-id",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    videoUrl: VIDEO_URL,
    videoId: "dQw4w9WgXcQ",
    ...overrides,
  });
}

describe("CreateVideoUseCase", () => {
  it("creates a video and persists it through the repository", async () => {
    const videosRepository = new InMemoryVideosRepository();
    const useCase = new CreateVideoUseCase({ videosRepository });

    const output = await useCase.execute({
      videoUrl: VIDEO_URL,
      userId: "user-id",
    });

    assert.equal(output.createdBy, "user-id");
    assert.equal(output.videoUrl, VIDEO_URL);
    assert.equal(output.videoId, "dQw4w9WgXcQ");
    assert.ok(output.id);

    const persisted = await videosRepository.getVideoById(output.id);

    assert.ok(persisted);
    assert.equal(persisted.videoUrl, VIDEO_URL);
    assert.equal(videosRepository.size, 1);
  });
});

describe("GetVideoByIdUseCase", () => {
  it("returns the video output contract when the video exists", async () => {
    const videosRepository = new InMemoryVideosRepository();
    videosRepository.seed(makeVideo({ id: "video-1" }));

    const useCase = new GetVideoByIdUseCase({ videosRepository });
    const output = await useCase.execute({ id: "video-1" });

    assert.equal(output.id, "video-1");
    assert.equal(output.videoId, "dQw4w9WgXcQ");
  });

  it("throws EntityNotFoundError when the video does not exist", async () => {
    const useCase = new GetVideoByIdUseCase({
      videosRepository: new InMemoryVideosRepository(),
    });

    await assert.rejects(
      () => useCase.execute({ id: "missing" }),
      (error: unknown) => {
        assert.ok(error instanceof EntityNotFoundError);
        assert.equal(error.message, "Video not found.");

        return true;
      },
    );
  });
});

describe("ListVideosUseCase", () => {
  it("maps all repository videos, newest first", async () => {
    const videosRepository = new InMemoryVideosRepository();
    videosRepository.seed(
      makeVideo({
        id: "older",
        createdAt: new Date("2024-01-01T00:00:00.000Z"),
      }),
      makeVideo({
        id: "newer",
        createdAt: new Date("2024-02-01T00:00:00.000Z"),
      }),
    );

    const useCase = new ListVideosUseCase({ videosRepository });
    const output = await useCase.execute();

    assert.deepEqual(
      output.map((video) => video.id),
      ["newer", "older"],
    );
    assert.deepEqual(Object.keys(output[0]!).sort(), [
      "createdAt",
      "createdBy",
      "id",
      "updatedAt",
      "videoId",
      "videoUrl",
    ]);
  });

  it("returns an empty list when there are no videos", async () => {
    const useCase = new ListVideosUseCase({
      videosRepository: new InMemoryVideosRepository(),
    });

    assert.deepEqual(await useCase.execute(), []);
  });
});
