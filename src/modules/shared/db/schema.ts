/**
 * Schema barrel for Drizzle CLI/migrations and shared DB access.
 * The source of truth for each table lives in its domain slice.
 */
export { videos } from "../../../features/videos/table";
export type { VideoRow } from "../../../features/videos/table";

export { videoTranscriptions } from "../../../features/transcriptions/table";
export type { VideoTranscriptionRow } from "../../../features/transcriptions/table";

export { videoChapters } from "../../../features/chapters/table";
export type { VideoChapterRow } from "../../../features/chapters/table";
