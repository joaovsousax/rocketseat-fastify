import { EntityNotFoundError } from "@shared/exceptions";
import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "../domain/repository";
import type {
  GetVideoByIdInputDTO,
  GetVideoByIdOutputDTO,
} from "./dtos/get-video-by-id.dto";
import { toVideoOutputDTO } from "./dtos/video.mapper";

type GetVideoByIdUseCaseDeps = {
  videosRepository: VideosRepository;
};

export class GetVideoByIdUseCase implements UseCase<
  GetVideoByIdInputDTO,
  GetVideoByIdOutputDTO
> {
  private readonly videosRepository: VideosRepository;

  constructor({ videosRepository }: GetVideoByIdUseCaseDeps) {
    this.videosRepository = videosRepository;
  }

  async execute({ id }: GetVideoByIdInputDTO): Promise<GetVideoByIdOutputDTO> {
    const video = await this.videosRepository.getVideoById(id);

    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    return toVideoOutputDTO(video);
  }
}
