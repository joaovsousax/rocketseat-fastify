import { isValidationError } from "@mastra/core/tools";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createYoutubeTranscriptTool } from "./youtube-transcript";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("createYoutubeTranscriptTool", () => {
  it("joins the ready transcript segments into a single text", async () => {
    const tool = createYoutubeTranscriptTool(async () => [
      { text: "  Primeira parte. ", lang: "pt" },
      { text: "Segunda parte.", lang: "pt" },
      { text: "   " },
    ]);

    const result = await tool.execute?.({ videoUrl: VIDEO_URL });

    assert.ok(result);
    assert.ok(!isValidationError(result));
    assert.equal(result.transcript, "Primeira parte. Segunda parte.");
    assert.equal(result.language, "pt");
  });

  it("fails clearly when the video has no transcript", async () => {
    const tool = createYoutubeTranscriptTool(async () => []);

    await assert.rejects(async () => {
      await tool.execute?.({ videoUrl: VIDEO_URL });
    }, /The YouTube video has no available transcript\./);
  });

  it("wraps errors from the transcript provider", async () => {
    const tool = createYoutubeTranscriptTool(async () => {
      throw new Error("captcha");
    });

    await assert.rejects(async () => {
      await tool.execute?.({ videoUrl: VIDEO_URL });
    }, /Failed to fetch the YouTube transcript: captcha/);
  });

  it("builds a timed transcript from millisecond offsets", async () => {
    const tool = createYoutubeTranscriptTool(async () => [
      { text: "Introdução", offset: 0, duration: 2000, lang: "pt" },
      { text: "Conteúdo", offset: 65_000, duration: 3000, lang: "pt" },
      { text: "Fechamento", offset: 3_725_000, duration: 4000, lang: "pt" },
    ]);

    const result = await tool.execute?.({ videoUrl: VIDEO_URL });

    assert.ok(result);
    assert.ok(!isValidationError(result));
    assert.equal(
      result.timedTranscript,
      [
        "[00:00] Introdução",
        "[01:05] Conteúdo",
        "[01:02:05] Fechamento",
      ].join("\n"),
    );
  });

  it("builds a timed transcript from second offsets", async () => {
    const tool = createYoutubeTranscriptTool(async () => [
      { text: "Primeira parte. ", offset: 0, duration: 4, lang: "pt" },
      { text: "Segunda parte.", offset: 125, duration: 3, lang: "pt" },
    ]);

    const result = await tool.execute?.({ videoUrl: VIDEO_URL });

    assert.ok(result);
    assert.ok(!isValidationError(result));
    assert.equal(
      result.timedTranscript,
      ["[00:00] Primeira parte.", "[02:05] Segunda parte."].join("\n"),
    );
  });
});
