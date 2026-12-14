import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import { createFakeChapterGenerator } from "./chapter-generator";
import {
  createInMemoryRepositories,
  type InMemoryChaptersRepository,
  type InMemoryTranscriptionsRepository,
  type InMemoryUsersRepository,
  type InMemoryVideosRepository,
} from "./in-memory-repositories";
import { createFakeTranscriber } from "./transcriber";

type InMemoryApp = {
  app: FastifyInstance;
  repositories: {
    videosRepository: InMemoryVideosRepository;
    chaptersRepository: InMemoryChaptersRepository;
    transcriptionsRepository: InMemoryTranscriptionsRepository;
    usersRepository: InMemoryUsersRepository;
  };
  transcriber: ReturnType<typeof createFakeTranscriber>;
  chapterGenerator: ReturnType<typeof createFakeChapterGenerator>;
};

type BuildInMemoryAppOptions = {
  registerDocs?: boolean;
  chapterContent?: string;
  transcriptionContent?: string;
  /**
   * Quando `false`, a aplicação não é inicializada (`ready()`), permitindo
   * registrar rotas extras antes de chamar `app.ready()` no próprio teste.
   */
  ready?: boolean;
};

/**
 * Monta a aplicação com repositórios em memória e geradores determinísticos,
 * sem banco de dados, rede ou chamadas à Groq.
 */
export async function buildInMemoryApp(
  options: BuildInMemoryAppOptions = {},
): Promise<InMemoryApp> {
  const repositories = createInMemoryRepositories();
  const transcriber = createFakeTranscriber(options.transcriptionContent);
  const chapterGenerator = createFakeChapterGenerator(options.chapterContent);

  const app = await buildApp({
    logger: false,
    registerDocs: options.registerDocs ?? false,
    ...repositories,
    transcriber: transcriber.transcriber,
    chapterGenerator: chapterGenerator.chapterGenerator,
  });

  if (options.ready ?? true) {
    await app.ready();
  }

  return { app, repositories, transcriber, chapterGenerator };
}
