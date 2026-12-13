export type GetVideoByIdInputDTO = {
  id: string;
};

export type GetVideoByIdOutputDTO = {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  videoUrl: string;
  videoId: string;
};
