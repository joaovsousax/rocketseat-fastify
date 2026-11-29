import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "./index";
import { videos, type VideoRow } from "./schema";

type BaseVideo = Pick<
  VideoRow,
  "id" | "createdBy" | "createdAt" | "updatedAt" | "content"
>;

export type LegacyVideo = BaseVideo &
  Pick<VideoRow, "youtubeUrl" | "youtubeId">;

export type Video = BaseVideo & Pick<VideoRow, "videoUrl" | "videoId">;

/**
 * Writes both the legacy YouTube columns and the video columns so that
 * both API versions can read the data regardless of when it was created.
 */
export async function createVideo(
  videoUrl: string,
  videoId: string,
  userId: string,
): Promise<VideoRow> {
  const now = new Date();

  const [video] = await db
    .insert(videos)
    .values({
      id: nanoid(),
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
      content: "Fake video content",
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
export async function getLegacyVideos(): Promise<LegacyVideo[]> {
  return db
    .select({
      id: videos.id,
      createdBy: videos.createdBy,
      createdAt: videos.createdAt,
      updatedAt: videos.updatedAt,
      content: videos.content,
      youtubeUrl: videos.youtubeUrl,
      youtubeId: videos.youtubeId,
    })
    .from(videos)
    .orderBy(desc(videos.createdAt));
}

/**
 * v2 contract: only exposes the video columns.
 */
export async function getVideos(): Promise<Video[]> {
  return db
    .select({
      id: videos.id,
      createdBy: videos.createdBy,
      createdAt: videos.createdAt,
      updatedAt: videos.updatedAt,
      content: videos.content,
      videoUrl: videos.videoUrl,
      videoId: videos.videoId,
    })
    .from(videos)
    .orderBy(desc(videos.createdAt));
}

/**
 * v1 contract: only exposes the legacy YouTube columns.
 */
export async function getLegacyVideoById(
  id: string,
): Promise<LegacyVideo | undefined> {
  const [video] = await db
    .select({
      id: videos.id,
      createdBy: videos.createdBy,
      createdAt: videos.createdAt,
      updatedAt: videos.updatedAt,
      content: videos.content,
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
export async function getVideoById(
  id: string,
): Promise<Video | undefined> {
  const [video] = await db
    .select({
      id: videos.id,
      createdBy: videos.createdBy,
      createdAt: videos.createdAt,
      updatedAt: videos.updatedAt,
      content: videos.content,
      videoUrl: videos.videoUrl,
      videoId: videos.videoId,
    })
    .from(videos)
    .where(eq(videos.id, id))
    .limit(1);

  return video;
}
