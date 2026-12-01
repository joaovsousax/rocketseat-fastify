import { openai } from "@ai-sdk/openai";
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core/mastra";

const TRANSCRIPTION_AGENT_KEY = "videoTranscriber";

export interface VideoTranscriber {
  transcribe(videoUrl: string): Promise<string>;
}

/**
 * Cria o agente responsável pela transcrição. O Mastra gerencia o agente e
 * o modelo OpenAI utilizado por ele (gpt-4o-mini).
 */
export function createMastraTranscriber(): VideoTranscriber {
  const transcriberAgent = new Agent({
    id: "video-transcriber",
    name: "Video Transcriber",
    instructions: [
      "Você transcreve vídeos para o idioma português do Brasil (pt-BR).",
      "Ao receber a URL de um vídeo, retorne somente o texto da transcrição.",
      "Não inclua saudações, explicações, títulos ou carimbos de data/hora.",
      "Se não for possível transcrever o vídeo, retorne apenas uma mensagem explicando o motivo.",
    ].join(" "),
    model: openai("gpt-4o-mini"),
  });

  const mastra = new Mastra({
    agents: { [TRANSCRIPTION_AGENT_KEY]: transcriberAgent },
    logger: false,
  });

  return {
    async transcribe(videoUrl: string) {
      if (!process.env.OPENAI_API_KEY) {
        throw new Error("OPENAI_API_KEY is not defined.");
      }

      const agent = mastra.getAgent(TRANSCRIPTION_AGENT_KEY);
      const { text } = await agent.generate(
        `Transcreva em português do Brasil (pt-BR) o vídeo disponível nesta URL: ${videoUrl}`,
      );

      const content = text.trim();

      if (!content) {
        throw new Error("The transcription agent returned an empty transcription.");
      }

      return content;
    },
  };
}
