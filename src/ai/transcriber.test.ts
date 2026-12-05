import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { createMastraTranscriber } from "./transcriber";

const VIDEO_URL = "https://example.com/video.mp4";
const TRANSCRIPTION_MODEL = "openai/gpt-oss-20b";
const RAW_TRANSCRIPT = "Primeira parte da legenda. Segunda parte da legenda.";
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
      model: TRANSCRIPTION_MODEL,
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

describe("createMastraTranscriber", () => {
  it("sends the YouTube tool transcript to Groq for structuring", async () => {
    process.env.GROQ_API_KEY = "test-key";

    let fetchedVideoUrl: string | undefined;
    let requestBody: string | undefined;

    const markdown = "# Transcrição\n\n## Tópico\n\n- Item.";

    globalThis.fetch = async (_input, init) => {
      requestBody = String(init?.body);

      return fakeGroqResponse(markdown);
    };

    const content = await createMastraTranscriber({
      fetchTranscript: async (videoUrl) => {
        fetchedVideoUrl = videoUrl;

        return [{ text: RAW_TRANSCRIPT, lang: "pt" }];
      },
    }).transcribe(VIDEO_URL);

    assert.equal(content, markdown);
    assert.equal(fetchedVideoUrl, VIDEO_URL);

    const body = JSON.parse(requestBody ?? "{}");
    const messages = JSON.stringify(body.messages);

    assert.equal(body.model, TRANSCRIPTION_MODEL);
    assert.match(messages, /Transcrição bruta/);
    assert.match(messages, /objetiva e clara/);
    assert.match(messages, /Markdown/);
    assert.match(messages, new RegExp(RAW_TRANSCRIPT.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  });

  it("fails with a clear message when GROQ_API_KEY is missing", async () => {
    delete process.env.GROQ_API_KEY;

    await assert.rejects(
      () => createMastraTranscriber().transcribe(VIDEO_URL),
      /GROQ_API_KEY is not defined\./,
    );
  });
});
