import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  createMastraChapterGenerator,
  normalizeChapterContent,
} from "./chapter-generator";

const VIDEO_URL = "https://example.com/video.mp4";
const CHAPTER_MODEL = "openai/gpt-oss-20b";
const originalFetch = globalThis.fetch;
const originalApiKey = process.env.GROQ_API_KEY;

afterEach(() => {
  globalThis.fetch = originalFetch;

  if (originalApiKey === undefined) {
    delete process.env.GROQ_API_KEY;
  } else {
    process.env.GROQ_API_KEY = originalApiKey;
  }
});

/** Resposta mínima no formato Chat Completions da Groq. */
function fakeGroqResponse(content: string) {
  return new Response(
    JSON.stringify({
      id: "chatcmpl_test",
      created: 1,
      model: CHAPTER_MODEL,
      choices: [
        {
          index: 0,
          finish_reason: "stop",
          message: {
            role: "assistant",
            content,
          },
        },
      ],
      usage: {
        prompt_tokens: 1,
        completion_tokens: 1,
        total_tokens: 2,
      },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

describe("normalizeChapterContent", () => {
  it("keeps plain text chapters ordered by video time", () => {
    assert.equal(
      normalizeChapterContent(
        ["00:00 Introdução", "15:00 Novo tópico", "25:00 Encerramento"].join(
          "\n",
        ),
      ),
      "00:00 Introdução\n15:00 Novo tópico\n25:00 Encerramento",
    );
  });

  it("removes Markdown, sorts the lines and normalizes timestamps", () => {
    assert.equal(
      normalizeChapterContent(
        [
          "Aqui estão os capítulos:",
          "",
          "```text",
          "- [15:00] Novo tópico",
          "- **0:00 Introdução**",
          "- 1:02:05 Encerramento",
          "```",
        ].join("\n"),
      ),
      "00:00 Introdução\n15:00 Novo tópico\n01:02:05 Encerramento",
    );
  });

  it("forces the first chapter to start at 00:00", () => {
    assert.equal(
      normalizeChapterContent("05:00 Começo\n10:00 Fim"),
      "00:00 Começo\n10:00 Fim",
    );
  });

  it("normalizes more than 59 minutes to HH:MM:SS", () => {
    assert.equal(
      normalizeChapterContent("00:00 Introdução\n90:00 Encerramento"),
      "00:00 Introdução\n01:30:00 Encerramento",
    );
  });

  it("returns an empty string when there are no valid chapter lines", () => {
    assert.equal(normalizeChapterContent("Sem capítulos aqui."), "");
  });
});

describe("createMastraChapterGenerator", () => {
  it("sends the timed YouTube transcript to Groq and returns text chapters", async () => {
    process.env.GROQ_API_KEY = "test-key";

    let fetchedVideoUrl: string | undefined;
    let requestBody: string | undefined;

    const chapters = "00:00 Introdução\n15:00 Detalhes da implementação";

    globalThis.fetch = async (_input, init) => {
      requestBody = String(init?.body);

      return fakeGroqResponse(chapters);
    };

    const content = await createMastraChapterGenerator({
      fetchTranscript: async (videoUrl) => {
        fetchedVideoUrl = videoUrl;

        return [
          { text: "Bem-vindos ao vídeo.", offset: 0, duration: 3000, lang: "pt" },
          {
            text: "Hoje vamos falar sobre a implementação.",
            offset: 15 * 60 * 1000,
            duration: 4000,
            lang: "pt",
          },
        ];
      },
    }).generate(VIDEO_URL);

    assert.equal(content, chapters);
    assert.equal(fetchedVideoUrl, VIDEO_URL);

    const body = JSON.parse(requestBody ?? "{}");
    const messages = JSON.stringify(body.messages);

    assert.equal(body.model, CHAPTER_MODEL);
    assert.match(messages, /Transcrição com tempos/);
    assert.match(messages, /\[00:00\] Bem-vindos ao vídeo\./);
    assert.match(
      messages,
      /\[15:00\] Hoje vamos falar sobre a implementação\./,
    );
    assert.match(messages, /uma linha por capítulo/);
  });

  it("fails with a clear message when GROQ_API_KEY is missing", async () => {
    delete process.env.GROQ_API_KEY;

    await assert.rejects(
      () => createMastraChapterGenerator().generate(VIDEO_URL),
      /GROQ_API_KEY is not defined\./,
    );
  });
});
