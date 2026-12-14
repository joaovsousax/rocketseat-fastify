/**
 * Schema barrel for Drizzle CLI/migrations and shared DB access.
 * The source of truth for each table lives in its domain slice.
 */

export {
  users,
  refreshTokens,
  sessions,
} from "../../../features/users/infra/storage/tables";
export type {
  UserRow,
  RefreshTokenRow,
  SessionRow,
} from "../../../features/users/infra/storage/tables";

export { videos } from "../../../features/videos/infra/storage/tables";
export type { VideoRow } from "../../../features/videos/infra/storage/tables";

export { videoTranscriptions } from "../../../features/transcriptions/infra/storage/tables";
export type { VideoTranscriptionRow } from "../../../features/transcriptions/infra/storage/tables";

export { videoChapters } from "../../../features/chapters/infra/storage/tables";
export type { VideoChapterRow } from "../../../features/chapters/infra/storage/tables";
