import { nanoid } from "nanoid";
import { extractVideoId } from "./youtube";

export type VideoProps = {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  videoUrl: string;
  videoId: string;
};

type CreateVideoProps = {
  videoUrl: string;
  createdBy: string;
};

export class Video {
  readonly id: string;
  readonly createdBy: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly videoUrl: string;
  readonly videoId: string;

  constructor(props: VideoProps) {
    this.id = props.id;
    this.createdBy = props.createdBy;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.videoUrl = props.videoUrl;
    this.videoId = props.videoId;
  }

  static create({ videoUrl, createdBy }: CreateVideoProps): Video {
    const now = new Date();

    return new Video({
      id: nanoid(),
      createdBy,
      createdAt: now,
      updatedAt: now,
      videoUrl,
      videoId: extractVideoId(videoUrl),
    });
  }

  static toEntity(props: VideoProps): Video {
    return new Video(props);
  }
}
