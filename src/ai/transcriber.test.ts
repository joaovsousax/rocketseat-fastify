import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { createMastraTranscriber } from "./transcriber";

const VIDEO_URL = "https://example.com/video.mp4";
const originalFetch = globalThis.fetch;
const originalApiKey = process.env.OPENAI_API_KEY;

afterEach(() => {
  globalThis.fetch = originalFetch;

  if (originalApiKey === undefined) {
    delete process.env.OPENAI_API_KEY;
  } else {
    process.env.OPENAI_API_KEY = originalApiKey;
  }
});

/** Resposta mínima no formato da API Responses da OpenAI. */
function fakeOpenAIResponse(content: string) {
  return new Response(
    JSON.stringify({
      id: "resp_test",
      object: "response",
      status: "completed",
      model: "gpt-4o-mini",
      output: [
        {
          type: "message",
          id: "msg_test",
          role: "assistant",
          status: "completed",
          content: [
            { type: "output_text", text: content, annotations: [] },
          ],
        },
      ],
      usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

describe("createMastraTranscriber", () => {
  it("asks gpt-4o-mini for a pt-BR transcription of the video URL", async () => {
    process.env.OPENAI_API_KEY = "test-key";

    let requestBody: string | undefined;

    globalThis.fetch = async (_input, init) => {
      requestBody = String(init?.body);

      return fakeOpenAIResponse("Transcrição fake.");
    };

    const content = await createMastraTranscriber().transcribe(VIDEO_URL);

    assert.equal(content, "Transcrição fake.");

    const body = JSON.parse(requestBody ?? "{}");
    const prompt = JSON.stringify(body.input);

    assert.equal(body.model, "gpt-4o-mini");
    assert.match(prompt, /pt-BR/);
    assert.match(prompt, /Você transcreve vídeos/);
    assert.match(prompt, new RegExp(VIDEO_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  });

  it("fails with a clear message when OPENAI_API_KEY is missing", async () => {
    delete process.env.OPENAI_API_KEY;

    await assert.rejects(
      () => createMastraTranscriber().transcribe(VIDEO_URL),
      /OPENAI_API_KEY is not defined\./,
    );
  });
});
