import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "../../repository";
import type { CreateVideoBody } from "../../schema";
import { extractVideoId } from "../../youtube";

type VideoParams = { id: string };

type CreateVideoRequest = FastifyRequest<{ Body: CreateVideoBody }>;
type GetVideoRequest = FastifyRequest<{ Params: VideoParams }>;

export class VideosController {
  constructor(private readonly videosRepository: VideosRepository) {}

  async listLegacy() {
    return this.videosRepository.getLegacyVideos();
  }

  async getLegacyById(request: GetVideoRequest, reply: FastifyReply) {
    const { id } = request.params;
    const video = await this.videosRepository.getLegacyVideoById(id);

    if (!video) {
      return reply.status(404).send({ message: "Video not found." });
    }

    return video;
  }

  async createLegacy(request: CreateVideoRequest, reply: FastifyReply) {
    const { url } = request.body;
    const videoId = extractVideoId(url);

    const video = await this.videosRepository.createVideo(
      url,
      videoId,
      request.user.id,
    );

    return reply.status(201).send({
      id: video.id,
      createdBy: video.createdBy,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt,
      youtubeUrl: video.youtubeUrl,
      youtubeId: video.youtubeId,
    });
  }

  async list() {
    return this.videosRepository.getVideos();
  }

  async getById(request: GetVideoRequest, reply: FastifyReply) {
    const { id } = request.params;
    const video = await this.videosRepository.getVideoById(id);

    if (!video) {
      return reply.status(404).send({ message: "Video not found." });
    }

    return video;
  }

  async create(request: CreateVideoRequest, reply: FastifyReply) {
    const { url } = request.body;
    const videoId = extractVideoId(url);

    const video = await this.videosRepository.createVideo(
      url,
      videoId,
      request.user.id,
    );

    return reply.status(201).send({
      id: video.id,
      createdBy: video.createdBy,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt,
      videoUrl: video.videoUrl,
      videoId: video.videoId,
    });
  }
}
