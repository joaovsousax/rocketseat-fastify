import { isValidationError } from "@mastra/core/tools";
import { createGroq } from "@ai-sdk/groq";
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core/mastra";
import {
  createYoutubeTranscriptTool,
  type TranscriptFetcher,
} from "@shared/infra/ia/youtube-transcript";

const TRANSCRIPTION_AGENT_KEY = "videoTranscriber";
const TRANSCRIPTION_MODEL = "openai/gpt-oss-20b";

export interface VideoTranscriber {
  transcribe(videoUrl: string): Promise<string>;
}

export interface CreateMastraTranscriberOptions {
  /** Permite injetar a busca da legenda (útil em testes). */
  fetchTranscript?: TranscriptFetcher;
}

/**
 * Cria o agente responsável por estruturar a transcrição. A legenda bruta é
 * obtida pela tool do YouTube e enviada pronta ao modelo da Groq.
 */
export function createMastraTranscriber(
  options: CreateMastraTranscriberOptions = {},
): VideoTranscriber {
  const groq = createGroq({
    apiKey: () => process.env.GROQ_API_KEY ?? "",
  });

  const youtubeTranscriptTool = createYoutubeTranscriptTool(
    options.fetchTranscript,
  );

  const transcriberAgent = new Agent({
    id: "video-transcriber",
    name: "Video Transcriber",
    instructions: [
      "Você recebe a transcrição bruta de um vídeo do YouTube.",
      "Reescreva essa transcrição em português do Brasil (pt-BR), de forma objetiva e clara.",
      "Organize o conteúdo em seções com títulos curtos e tópicos, preservando a ordem das ideias.",
      "Corrija apenas pontuação, repetições e erros óbvios, sem inventar informações.",
      "Não inclua saudações, explicações sobre o processo, carimbos de data/hora ou links.",
      "Retorne somente Markdown válido, sem envolvê-lo em um bloco de código.",
      "Use um título com '#', seções com '##' e tópicos com '-'.",
    ].join(" "),
    model: groq(TRANSCRIPTION_MODEL),
  });

  const mastra = new Mastra({
    agents: { [TRANSCRIPTION_AGENT_KEY]: transcriberAgent },
    logger: false,
  });

  return {
    async transcribe(videoUrl: string) {
      if (!process.env.GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY is not defined.");
      }

      const result = await youtubeTranscriptTool.execute?.({ videoUrl });

      if (!result || isValidationError(result)) {
        throw new Error("The YouTube transcript tool returned no transcript.");
      }

      const { text } = await transcriberAgent.generate(
        [
          "Estruture a transcrição bruta abaixo em pt-BR, de forma objetiva e clara, no formato Markdown.",
          "",
          "Transcrição bruta:",
          result.transcript,
        ].join("\n"),
      );

      const content = text.trim();

      if (!content) {
        throw new Error("The transcription agent returned an empty transcription.");
      }

      return content;
    },
  };
}
