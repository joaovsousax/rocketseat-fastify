export type CreateVideoTranscriptionInputDTO = {
  videoId: string;
};

export type CreateVideoTranscriptionOutputDTO = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};
