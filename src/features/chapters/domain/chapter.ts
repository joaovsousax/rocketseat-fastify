import { nanoid } from "nanoid";

export type ChapterProps = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

type CreateChapterProps = {
  videoId: string;
  content: string;
};

export class Chapter {
  readonly id: string;
  readonly videoId: string;
  readonly content: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: ChapterProps) {
    this.id = props.id;
    this.videoId = props.videoId;
    this.content = props.content;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create({ videoId, content }: CreateChapterProps): Chapter {
    const now = new Date();

    return new Chapter({
      id: nanoid(),
      videoId,
      content,
      createdAt: now,
      updatedAt: now,
    });
  }

  static toEntity(props: ChapterProps): Chapter {
    return new Chapter(props);
  }
}
