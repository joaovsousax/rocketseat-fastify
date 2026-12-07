import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { Database } from "@shared/db/index";
import type {
  LegacyVideo,
  Video,
  VideosRepository,
} from "../../repository";
import { videos, type VideoRow } from "./table";

export class DrizzleVideosRepository implements VideosRepository {
  constructor(private readonly db: Database) {}

  /**
   * Writes both the legacy YouTube columns and the video columns so that
   * both API versions can read the data regardless of when it was created.
   */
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
        youtubeUrl: videoUrl,
        youtubeId: videoId,
        videoUrl,
        videoId,
      })
      .returning();

    return video!;
  }

  /**
   * v1 contract: only exposes the legacy YouTube columns.
   */
  async getLegacyVideos(): Promise<LegacyVideo[]> {
    return this.db
      .select({
        id: videos.id,
        createdBy: videos.createdBy,
        createdAt: videos.createdAt,
        updatedAt: videos.updatedAt,
        youtubeUrl: videos.youtubeUrl,
        youtubeId: videos.youtubeId,
      })
      .from(videos)
      .orderBy(desc(videos.createdAt));
  }

  /**
   * v2 contract: only exposes the video columns.
   */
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

  /**
   * v1 contract: only exposes the legacy YouTube columns.
   */
  async getLegacyVideoById(id: string): Promise<LegacyVideo | undefined> {
    const [video] = await this.db
      .select({
        id: videos.id,
        createdBy: videos.createdBy,
        createdAt: videos.createdAt,
        updatedAt: videos.updatedAt,
        youtubeUrl: videos.youtubeUrl,
        youtubeId: videos.youtubeId,
      })
      .from(videos)
      .where(eq(videos.id, id))
      .limit(1);

    return video;
  }

  /**
   * v2 contract: only exposes the video columns.
   */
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
