import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import {
  fetchTranscript as fetchYoutubeTranscript,
  type TranscriptResponse,
} from "youtube-transcript";

/**
 * Segmento de legenda aceito pela tool. `offset` e `duration` são opcionais
 * para permitir injetar legendas prontas em testes.
 */
export type TranscriptSegment = Pick<TranscriptResponse, "text" | "lang"> &
  Partial<Pick<TranscriptResponse, "offset" | "duration">>;

export type TranscriptFetcher = (
  videoUrl: string,
) => Promise<TranscriptSegment[]>;

export const youtubeTranscriptInputSchema = z.object({
  videoUrl: z.string().min(1).describe("URL ou ID do vídeo no YouTube."),
});

export const youtubeTranscriptOutputSchema = z.object({
  transcript: z.string(),
  timedTranscript: z.string(),
  language: z.string().optional(),
});

/**
 * A biblioteca devolve `offset`/`duration` em milissegundos no formato srv3 e
 * em segundos no formato clássico. A duração é usada para detectar a unidade.
 */
function offsetsAreInMilliseconds(segments: TranscriptSegment[]) {
  return segments.some(
    (segment) =>
      (segment.duration !== undefined && segment.duration > 1000) ||
      (segment.offset !== undefined && segment.offset > 86_400),
  );
}

/** Formata segundos como `mm:ss` ou `hh:mm:ss`. */
export function formatTimestamp(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(remainingSeconds).padStart(2, "0");

  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${mm}:${ss}`
    : `${mm}:${ss}`;
}

/**
 * Tool que busca a legenda já pronta de um vídeo do YouTube. Ela não chama o
 * modelo: apenas devolve o texto bruto para que o agente o estruture depois.
 */
export function createYoutubeTranscriptTool(
  fetchTranscript: TranscriptFetcher = fetchYoutubeTranscript,
) {
  return createTool({
    id: "fetch-youtube-transcript",
    description:
      "Busca a transcrição/legenda pronta de um vídeo do YouTube a partir da URL ou do ID.",
    inputSchema: youtubeTranscriptInputSchema,
    outputSchema: youtubeTranscriptOutputSchema,
    execute: async ({ videoUrl }) => {
      let segments: TranscriptSegment[];

      try {
        segments = await fetchTranscript(videoUrl);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);

        throw new Error(`Failed to fetch the YouTube transcript: ${reason}`);
      }

      const usableSegments = segments
        .map((segment) => ({ ...segment, text: segment.text.trim() }))
        .filter((segment) => segment.text);

      const transcript = usableSegments
        .map((segment) => segment.text)
        .join(" ");

      if (!transcript) {
        throw new Error("The YouTube video has no available transcript.");
      }

      const offsetsInMilliseconds = offsetsAreInMilliseconds(usableSegments);

      const timedTranscript = usableSegments
        .map((segment) => {
          if (segment.offset === undefined) {
            return segment.text;
          }

          const offset = offsetsInMilliseconds
            ? segment.offset / 1000
            : segment.offset;

          return `[${formatTimestamp(offset)}] ${segment.text}`;
        })
        .join("\n");

      return {
        transcript,
        timedTranscript,
        language: segments.find((segment) => segment.lang)?.lang,
      };
    },
  });
}
