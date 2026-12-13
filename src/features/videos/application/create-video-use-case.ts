import type { UseCase } from "@shared/types/use-case";
import { Video } from "../domain/video";
import type { VideosRepository } from "../domain/repository";
import type {
  CreateVideoInputDTO,
  CreateVideoOutputDTO,
} from "./dtos/create-video.dto";
import { toVideoOutputDTO } from "./dtos/video.mapper";

type CreateVideoUseCaseDeps = {
  videosRepository: VideosRepository;
};

export class CreateVideoUseCase implements UseCase<
  CreateVideoInputDTO,
  CreateVideoOutputDTO
> {
  private readonly videosRepository: VideosRepository;

  constructor({ videosRepository }: CreateVideoUseCaseDeps) {
    this.videosRepository = videosRepository;
  }

  async execute({
    videoUrl,
    userId,
  }: CreateVideoInputDTO): Promise<CreateVideoOutputDTO> {
    const video = Video.create({
      videoUrl,
      createdBy: userId,
    });

    const created = await this.videosRepository.createVideo(video);

    return toVideoOutputDTO(created);
  }
}
