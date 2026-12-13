export type GetVideoChaptersInputDTO = {
  videoId: string;
};

export type GetVideoChaptersOutputDTO = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};
