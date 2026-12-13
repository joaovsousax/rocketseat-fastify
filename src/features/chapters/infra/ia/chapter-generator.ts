import { isValidationError } from "@mastra/core/tools";
import { createGroq } from "@ai-sdk/groq";
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core/mastra";
import {
  createYoutubeTranscriptTool,
  formatTimestamp,
  type TranscriptFetcher,
} from "@shared/infra/ia/youtube-transcript";

const CHAPTER_GENERATOR_AGENT_KEY = "videoChapterGenerator";
const CHAPTER_MODEL = "openai/gpt-oss-20b";

const CHAPTER_LINE_PATTERN =
  /^\[?(\d{1,2}):(\d{2})(?::(\d{2}))?\]?\s+(.+)$/;

export interface VideoChapterGenerator {
  generate(videoUrl: string): Promise<string>;
}

export interface CreateMastraChapterGeneratorOptions {
  /** Permite injetar a busca da legenda (útil em testes). */
  fetchTranscript?: TranscriptFetcher;
}

interface ParsedChapter {
  startTime: number;
  title: string;
}

function parseChapterLine(line: string): ParsedChapter | undefined {
  const cleaned = line
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/^[-*•]\s+/, "")
    .replace(/^#+\s+/, "")
    .trim();
  const match = cleaned.match(CHAPTER_LINE_PATTERN);

  if (!match) {
    return undefined;
  }

  const [, first, second, third, rawTitle] = match;

  if (
    first === undefined ||
    second === undefined ||
    rawTitle === undefined
  ) {
    return undefined;
  }

  let hours = 0;
  let minutes = Number(first);
  let seconds = Number(second);

  if (third !== undefined) {
    // Formato HH:MM:SS.
    hours = Number(first);
    minutes = Number(second);
    seconds = Number(third);
  }

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return undefined;
  }

  if (!Number.isFinite(seconds) || seconds >= 60) {
    return undefined;
  }

  if (third !== undefined && minutes >= 60) {
    return undefined;
  }

  // Aceita MM:SS com mais de 59 minutos e normaliza para HH:MM:SS.
  if (third === undefined && minutes >= 60) {
    hours = Math.floor(minutes / 60);
    minutes %= 60;
  }

  const title = rawTitle.replace(/^[-–—:|]\s*/, "").trim();

  if (!title) {
    return undefined;
  }

  return {
    startTime: hours * 3600 + minutes * 60 + seconds,
    title,
  };
}

/**
 * Converte a resposta do modelo em texto puro no padrão de capítulos do
 * YouTube: uma linha por capítulo, com `MM:SS Título` ou `HH:MM:SS Título`.
 */
export function normalizeChapterContent(rawContent: string): string {
  const seenStartTimes = new Set<number>();

  const chapters = rawContent
    .replace(/```[a-zA-Z]*\s*/g, "")
    .replace(/```/g, "")
    .split(/\r?\n/)
    .map(parseChapterLine)
    .filter((chapter): chapter is ParsedChapter => chapter !== undefined)
    .sort((left, right) => left.startTime - right.startTime)
    .filter((chapter) => {
      if (seenStartTimes.has(chapter.startTime)) {
        return false;
      }

      seenStartTimes.add(chapter.startTime);

      return true;
    });

  if (chapters.length === 0) {
    return "";
  }

  // O primeiro capítulo deve representar o início da reprodução.
  const firstChapter = chapters[0]!;

  if (firstChapter.startTime !== 0) {
    firstChapter.startTime = 0;
  }

  return chapters
    .map((chapter) => `${formatTimestamp(chapter.startTime)} ${chapter.title}`)
    .join("\n");
}

/**
 * Cria o agente responsável por gerar capítulos a partir da legenda com
 * marcações de tempo. A legenda bruta é obtida pela tool do YouTube e enviada
 * pronta ao modelo da Groq.
 */
export function createMastraChapterGenerator(
  options: CreateMastraChapterGeneratorOptions = {},
): VideoChapterGenerator {
  const groq = createGroq({
    apiKey: () => process.env.GROQ_API_KEY ?? "",
  });

  const youtubeTranscriptTool = createYoutubeTranscriptTool(
    options.fetchTranscript,
  );

  const chapterGeneratorAgent = new Agent({
    id: "video-chapter-generator",
    name: "Video Chapter Generator",
    instructions: [
      "Você recebe a transcrição de um vídeo do YouTube com marcações de tempo entre colchetes.",
      "Gere os capítulos do vídeo em texto puro, uma linha por capítulo, no formato `MM:SS Título` ou `HH:MM:SS Título`.",
      "Use sempre dois dígitos nos minutos e segundos e inclua as horas apenas quando o vídeo tiver uma hora ou mais.",
      "Siga o tempo de reprodução do vídeo, como os capítulos do YouTube: os tempos devem estar em ordem crescente.",
      "O primeiro capítulo deve começar obrigatoriamente em `00:00`.",
      "Cada título deve ser curto e objetivo, em português do Brasil.",
      "Use apenas tempos presentes na transcrição e não invente assuntos que não estejam nela.",
      "Retorne de 3 a 15 capítulos, conforme a duração e os temas abordados.",
      "Não use Markdown, listas, bullets, numeração, blocos de código, explicações ou saudações.",
      "Retorne somente as linhas dos capítulos.",
    ].join(" "),
    model: groq(CHAPTER_MODEL),
  });

  const mastra = new Mastra({
    agents: { [CHAPTER_GENERATOR_AGENT_KEY]: chapterGeneratorAgent },
    logger: false,
  });

  return {
    async generate(videoUrl: string) {
      if (!process.env.GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY is not defined.");
      }

      const result = await youtubeTranscriptTool.execute?.({ videoUrl });

      if (!result || isValidationError(result)) {
        throw new Error("The YouTube transcript tool returned no transcript.");
      }

      const { text } = await chapterGeneratorAgent.generate(
        [
          "Gere os capítulos do vídeo a partir da transcrição com tempos abaixo.",
          "",
          "Transcrição com tempos:",
          result.timedTranscript || result.transcript,
        ].join("\n"),
      );

      const content = normalizeChapterContent(text);

      if (!content) {
        throw new Error("The chapter generator returned no valid chapters.");
      }

      return content;
    },
  };
}
