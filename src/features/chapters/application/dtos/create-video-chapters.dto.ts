export type CreateVideoChaptersInputDTO = {
  videoId: string;
};

export type CreateVideoChaptersOutputDTO = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};
