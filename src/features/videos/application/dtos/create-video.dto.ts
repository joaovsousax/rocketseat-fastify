export type CreateVideoInputDTO = {
  videoUrl: string;
  userId: string;
};

export type CreateVideoOutputDTO = {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  videoUrl: string;
  videoId: string;
};
