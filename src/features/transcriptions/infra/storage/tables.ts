import { isNull } from "drizzle-orm";
import { pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { videos } from "@features/videos/infra/storage/tables";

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

export type VideoTranscriptionRow = typeof videoTranscriptions.$inferSelect;
