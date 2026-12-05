CREATE TABLE "video_chapters" (
	"id" text PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"chapters" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "video_chapters" ADD CONSTRAINT "video_chapters_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "video_chapters_active_video_id_idx" ON "video_chapters" USING btree ("video_id") WHERE "video_chapters"."deleted_at" is null;