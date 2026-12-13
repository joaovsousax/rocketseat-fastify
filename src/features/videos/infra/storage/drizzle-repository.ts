import { desc, eq } from "drizzle-orm";
import type { Database } from "@shared/db/index";
import { Video } from "../../domain/video";
import type { VideosRepository } from "../../domain/repository";
import { videos } from "./tables";

export class DrizzleVideosRepository implements VideosRepository {
  constructor(private readonly db: Database) {}

  async createVideo(video: Video): Promise<Video> {
    const [row] = await this.db
      .insert(videos)
      .values({
        id: video.id,
        createdBy: video.createdBy,
        createdAt: video.createdAt,
        updatedAt: video.updatedAt,
        videoUrl: video.videoUrl,
        videoId: video.videoId,
      })
      .returning();

    return Video.toEntity({
      id: row!.id,
      createdBy: row!.createdBy,
      createdAt: row!.createdAt,
      updatedAt: row!.updatedAt,
      videoUrl: row!.videoUrl,
      videoId: row!.videoId,
    });
  }

  async getVideos(): Promise<Video[]> {
    const rows = await this.db
      .select()
      .from(videos)
      .orderBy(desc(videos.createdAt));

    return rows.map((row) =>
      Video.toEntity({
        id: row.id,
        createdBy: row.createdBy,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        videoUrl: row.videoUrl,
        videoId: row.videoId,
      }),
    );
  }

  async getVideoById(id: string): Promise<Video | undefined> {
    const [row] = await this.db
      .select()
      .from(videos)
      .where(eq(videos.id, id))
      .limit(1);

    if (!row) {
      return undefined;
    }

    return Video.toEntity({
      id: row.id,
      createdBy: row.createdBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      videoUrl: row.videoUrl,
      videoId: row.videoId,
    });
  }
}
