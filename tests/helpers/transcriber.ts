import type { VideoTranscriber } from "@features/transcriptions/infra/ia/transcriber";

/** Transcriber determinístico para testes: não busca legendas nem chama a Groq. */
export function createFakeTranscriber(content = "Transcrição de teste em pt-BR.") {
  const calls: string[] = [];

  const transcriber: VideoTranscriber = {
    async transcribe(videoUrl: string) {
      calls.push(videoUrl);

      return content;
    },
  };

  return { transcriber, calls };
}
