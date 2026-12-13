import { nanoid } from "nanoid";

export type TranscriptionProps = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

type CreateTranscriptionProps = {
  videoId: string;
  content: string;
};

export class Transcription {
  readonly id: string;
  readonly videoId: string;
  readonly content: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: TranscriptionProps) {
    this.id = props.id;
    this.videoId = props.videoId;
    this.content = props.content;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create({ videoId, content }: CreateTranscriptionProps): Transcription {
    const now = new Date();

    return new Transcription({
      id: nanoid(),
      videoId,
      content,
      createdAt: now,
      updatedAt: now,
    });
  }

  static toEntity(props: TranscriptionProps): Transcription {
    return new Transcription(props);
  }
}
