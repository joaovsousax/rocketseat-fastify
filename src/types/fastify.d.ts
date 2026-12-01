import "fastify";
import type { VideoTranscriber } from "../ai/transcriber";

export interface UserPayload {
  id: string;
  name: string;
  email: string;
}

declare module "fastify" {
  interface FastifyInstance {
    transcriber: VideoTranscriber;
  }

  interface FastifyRequest {
    user: UserPayload;
  }
}
