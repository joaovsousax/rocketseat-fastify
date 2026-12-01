import type { VideoTranscriber } from "../../src/ai/transcriber";

/** Transcriber determinístico para testes: não faz chamadas à OpenAI. */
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
