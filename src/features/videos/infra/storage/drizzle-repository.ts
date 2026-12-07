import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { Database } from "@shared/db/index";
import type { Video, VideosRepository } from "../../repository";
import { videos, type VideoRow } from "./table";

export class DrizzleVideosRepository implements VideosRepository {
  constructor(private readonly db: Database) {}

  async createVideo(
    videoUrl: string,
    videoId: string,
    userId: string,
  ): Promise<VideoRow> {
    const now = new Date();

    const [video] = await this.db
      .insert(videos)
      .values({
        id: nanoid(),
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
        videoUrl,
        videoId,
      })
      .returning();

    return video!;
  }

  async getVideos(): Promise<Video[]> {
    return this.db
      .select({
        id: videos.id,
        createdBy: videos.createdBy,
        createdAt: videos.createdAt,
        updatedAt: videos.updatedAt,
        videoUrl: videos.videoUrl,
        videoId: videos.videoId,
      })
      .from(videos)
      .orderBy(desc(videos.createdAt));
  }

  async getVideoById(id: string): Promise<Video | undefined> {
    const [video] = await this.db
      .select({
        id: videos.id,
        createdBy: videos.createdBy,
        createdAt: videos.createdAt,
        updatedAt: videos.updatedAt,
        videoUrl: videos.videoUrl,
        videoId: videos.videoId,
      })
      .from(videos)
      .where(eq(videos.id, id))
      .limit(1);

    return video;
  }
}
