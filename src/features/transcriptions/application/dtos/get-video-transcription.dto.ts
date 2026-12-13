export type GetVideoTranscriptionInputDTO = {
  videoId: string;
};

export type GetVideoTranscriptionOutputDTO = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};
