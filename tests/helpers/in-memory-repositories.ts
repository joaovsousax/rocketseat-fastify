import { DrizzleQueryError } from "drizzle-orm";
import type { Chapter } from "@features/chapters/domain/chapter";
import type { ChaptersRepository } from "@features/chapters/domain/repository";
import type { Transcription } from "@features/transcriptions/domain/transcription";
import type { TranscriptionsRepository } from "@features/transcriptions/domain/repository";
import type { Video } from "@features/videos/domain/video";
import type { VideosRepository } from "@features/videos/domain/repository";
import type { User } from "@features/users/domain/user";
import type { UsersRepository } from "@features/users/domain/repository";

type StoredChapter = {
  chapter: Chapter;
  deletedAt: Date | null;
};

type StoredTranscription = {
  transcription: Transcription;
  deletedAt: Date | null;
};

/**
 * Erro equivalente a uma violação de unicidade do PostgreSQL (SQLSTATE 23505).
 * Usado para simular a constraint parcial de capítulos/transcrições ativos.
 */
export function createUniqueViolationError() {
  return new DrizzleQueryError(
    "insert into video_chapters (id) values ($1)",
    ["chapter-id"],
    Object.assign(new Error("duplicate key value violates unique constraint"), {
      code: "23505",
    }),
  );
}

export class InMemoryVideosRepository implements VideosRepository {
  private readonly videos = new Map<string, Video>();

  async createVideo(video: Video): Promise<Video> {
    this.videos.set(video.id, video);

    return video;
  }

  async getVideos(): Promise<Video[]> {
    return [...this.videos.values()].sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    );
  }

  async getVideoById(id: string): Promise<Video | undefined> {
    return this.videos.get(id);
  }

  seed(...videos: Video[]): void {
    for (const video of videos) {
      this.videos.set(video.id, video);
    }
  }

  clear(): void {
    this.videos.clear();
  }

  get size(): number {
    return this.videos.size;
  }
}

export class InMemoryChaptersRepository implements ChaptersRepository {
  private readonly chapters = new Map<string, StoredChapter>();

  async getChaptersByVideoId(videoId: string): Promise<Chapter | undefined> {
    for (const stored of this.chapters.values()) {
      if (stored.chapter.videoId === videoId && stored.deletedAt === null) {
        return stored.chapter;
      }
    }

    return undefined;
  }

  async createChapters(chapter: Chapter): Promise<Chapter> {
    const activeChapters = await this.getChaptersByVideoId(chapter.videoId);

    if (activeChapters) {
      throw createUniqueViolationError();
    }

    this.chapters.set(chapter.id, { chapter, deletedAt: null });

    return chapter;
  }

  async deleteChapters(videoId: string): Promise<Chapter | undefined> {
    for (const stored of this.chapters.values()) {
      if (stored.chapter.videoId === videoId && stored.deletedAt === null) {
        stored.deletedAt = new Date();

        return stored.chapter;
      }
    }

    return undefined;
  }

  seed(chapter: Chapter, options: { deletedAt?: Date | null } = {}): void {
    this.chapters.set(chapter.id, {
      chapter,
      deletedAt: options.deletedAt ?? null,
    });
  }

  clear(): void {
    this.chapters.clear();
  }

  get size(): number {
    return this.chapters.size;
  }
}

export class InMemoryTranscriptionsRepository
  implements TranscriptionsRepository
{
  private readonly transcriptions = new Map<string, StoredTranscription>();

  async getTranscriptionByVideoId(
    videoId: string,
  ): Promise<Transcription | undefined> {
    for (const stored of this.transcriptions.values()) {
      if (
        stored.transcription.videoId === videoId &&
        stored.deletedAt === null
      ) {
        return stored.transcription;
      }
    }

    return undefined;
  }

  async createTranscription(
    transcription: Transcription,
  ): Promise<Transcription> {
    const activeTranscription = await this.getTranscriptionByVideoId(
      transcription.videoId,
    );

    if (activeTranscription) {
      throw createUniqueViolationError();
    }

    this.transcriptions.set(transcription.id, {
      transcription,
      deletedAt: null,
    });

    return transcription;
  }

  async deleteTranscription(
    videoId: string,
  ): Promise<Transcription | undefined> {
    for (const stored of this.transcriptions.values()) {
      if (
        stored.transcription.videoId === videoId &&
        stored.deletedAt === null
      ) {
        stored.deletedAt = new Date();

        return stored.transcription;
      }
    }

    return undefined;
  }

  seed(
    transcription: Transcription,
    options: { deletedAt?: Date | null } = {},
  ): void {
    this.transcriptions.set(transcription.id, {
      transcription,
      deletedAt: options.deletedAt ?? null,
    });
  }

  clear(): void {
    this.transcriptions.clear();
  }

  get size(): number {
    return this.transcriptions.size;
  }
}

export class InMemoryUsersRepository implements UsersRepository {
  private readonly users = new Map<string, User>();

  async createUser(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return undefined;
  }

  seed(...users: User[]): void {
    for (const user of users) {
      this.users.set(user.id, user);
    }
  }

  clear(): void {
    this.users.clear();
  }

  get size(): number {
    return this.users.size;
  }
}

export function createInMemoryRepositories() {
  return {
    videosRepository: new InMemoryVideosRepository(),
    chaptersRepository: new InMemoryChaptersRepository(),
    transcriptionsRepository: new InMemoryTranscriptionsRepository(),
    usersRepository: new InMemoryUsersRepository(),
  };
}
