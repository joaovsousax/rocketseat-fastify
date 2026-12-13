import type { VideoChapterGenerator } from "@features/chapters/infra/ia/chapter-generator";

const DEFAULT_CONTENT = "00:00 Introdução\n02:00 Conteúdo principal";

/** Gerador determinístico para testes: não busca legendas nem chama a Groq. */
export function createFakeChapterGenerator(content = DEFAULT_CONTENT) {
  const calls: string[] = [];

  const chapterGenerator: VideoChapterGenerator = {
    async generate(videoUrl: string) {
      calls.push(videoUrl);

      return content;
    },
  };

  return { chapterGenerator, calls };
}
