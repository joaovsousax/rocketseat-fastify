import { isNull } from "drizzle-orm";
import { pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { videos } from "@features/videos/infra/storage/tables";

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

export type VideoChapterRow = typeof videoChapters.$inferSelect;
