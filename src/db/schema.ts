import { isNull } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const videos = pgTable("videos", {
  id: text("id").primaryKey(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  videoUrl: text("video_url").notNull(),
  videoId: text("video_id").notNull(),
  youtubeUrl: text("youtube_url").notNull(),
  youtubeId: text("youtube_id").notNull(),
});

export const videoTranscriptions = pgTable(
  "video_transcriptions",
  {
    id: text("id").primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // A vídeo só pode ter uma transcrição ativa; transcrições excluídas
    // (soft delete) não bloqueiam a geração de uma nova.
    uniqueIndex("video_transcriptions_active_video_id_idx")
      .on(table.videoId)
      .where(isNull(table.deletedAt)),
  ],
);

export const videoChapters = pgTable(
  "video_chapters",
  {
    id: text("id").primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // Um vídeo só pode ter um conjunto de capítulos ativo; capítulos
    // excluídos (soft delete) não bloqueiam uma nova geração.
    uniqueIndex("video_chapters_active_video_id_idx")
      .on(table.videoId)
      .where(isNull(table.deletedAt)),
  ],
);

export type VideoRow = typeof videos.$inferSelect;
export type VideoTranscriptionRow = typeof videoTranscriptions.$inferSelect;
export type VideoChapterRow = typeof videoChapters.$inferSelect;

