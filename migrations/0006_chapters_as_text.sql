UPDATE "video_chapters" SET "deleted_at" = now(), "updated_at" = now() WHERE "deleted_at" is null;--> statement-breakpoint
ALTER TABLE "video_chapters" ADD COLUMN "content" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "video_chapters" ALTER COLUMN "content" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "video_chapters" DROP COLUMN "chapters";
