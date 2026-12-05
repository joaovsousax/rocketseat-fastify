import { randomUUID } from "node:crypto";
import path from "node:path";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { closeDb, db } from "../../src/db/index";
import {
  videos,
  videoChapters,
  videoTranscriptions,
  type VideoRow,
  type VideoChapterRow,
  type VideoTranscriptionRow,
} from "../../src/db/schema";

let prepared = false;

function getDatabaseUrl() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined.");
  }

  return new URL(connectionString);
}

function getDatabaseName(url: URL) {
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ""));

  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName)) {
    throw new Error(`Unsafe test database name: "${databaseName}".`);
  }

  return databaseName;
}

/**
 * Creates the test database (when it does not exist yet) and applies all
 * migrations. Safe to call from every test file.
 */
export async function prepareTestDatabase() {
  if (prepared) {
    return;
  }

  const url = getDatabaseUrl();
  const databaseName = getDatabaseName(url);

  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";

  const adminClient = postgres(adminUrl.toString(), { max: 1 });

  try {
    await adminClient.unsafe(`CREATE DATABASE "${databaseName}"`);
  } catch (error) {
    const code = (error as { code?: string }).code;

    if (code !== "42P04") {
      throw error;
    }
  } finally {
    await adminClient.end();
  }

  await migrate(db, {
    migrationsFolder: path.join(process.cwd(), "migrations"),
  });

  prepared = true;
}

export async function resetTestDatabase() {
  await db.execute(
    sql`TRUNCATE TABLE video_chapters, video_transcriptions, videos RESTART IDENTITY CASCADE`,
  );
}

export async function insertVideo(
  overrides: Partial<VideoRow> = {},
): Promise<VideoRow> {
  const now = new Date();
  const youtubeUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

  const values: VideoRow = {
    id: `test-${randomUUID()}`,
    createdBy: "test-user-id",
    createdAt: now,
    updatedAt: now,
    videoUrl: youtubeUrl,
    videoId: "dQw4w9WgXcQ",
    youtubeUrl,
    youtubeId: "dQw4w9WgXcQ",
    ...overrides,
  };

  const [video] = await db.insert(videos).values(values).returning();

  return video!;
}

export async function insertVideoTranscription(
  videoId: string,
  overrides: Partial<VideoTranscriptionRow> = {},
): Promise<VideoTranscriptionRow> {
  const now = new Date();

  const values: VideoTranscriptionRow = {
    id: `test-${randomUUID()}`,
    videoId,
    content: "Transcrição existente.",
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };

  const [transcription] = await db
    .insert(videoTranscriptions)
    .values(values)
    .returning();

  return transcription!;
}

export async function insertVideoChapters(
  videoId: string,
  overrides: Partial<VideoChapterRow> = {},
): Promise<VideoChapterRow> {
  const now = new Date();

  const values: VideoChapterRow = {
    id: `test-${randomUUID()}`,
    videoId,
    content: "00:00 Introdução\n01:00 Desenvolvimento",
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };

  const [chapters] = await db
    .insert(videoChapters)
    .values(values)
    .returning();

  return chapters!;
}

export async function closeTestDatabase() {
  await closeDb();
}
