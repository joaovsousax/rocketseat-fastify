export type VideoOutputDTO = {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  videoUrl: string;
  videoId: string;
};

export type ListVideosOutputDTO = VideoOutputDTO[];
