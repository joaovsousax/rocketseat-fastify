/**
 * Schema barrel for Drizzle CLI/migrations and shared DB access.
 * The source of truth for each table lives in its domain slice.
 */
export { videos } from "../../../features/videos/infra/storage/table";
export type { VideoRow } from "../../../features/videos/infra/storage/table";

export { videoTranscriptions } from "../../../features/transcriptions/infra/storage/table";
export type { VideoTranscriptionRow } from "../../../features/transcriptions/infra/storage/table";

export { videoChapters } from "../../../features/chapters/infra/storage/table";
export type { VideoChapterRow } from "../../../features/chapters/infra/storage/table";
