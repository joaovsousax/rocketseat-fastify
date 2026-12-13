import type { Video } from "../../domain/video";
import type { VideoOutputDTO } from "./list-videos.dto";

export function toVideoOutputDTO(video: Video): VideoOutputDTO {
  return {
    id: video.id,
    createdBy: video.createdBy,
    createdAt: video.createdAt,
    updatedAt: video.updatedAt,
    videoUrl: video.videoUrl,
    videoId: video.videoId,
  };
}
