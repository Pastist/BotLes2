import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { messageRouter } from "../src/presentation/message-router.mjs";
import { config } from "../src/config.mjs";

const originalFetch = globalThis.fetch;
const originalKey = config.DEEPSEEK_API_KEY;

afterEach(() => {
  globalThis.fetch = originalFetch;
  config.DEEPSEEK_API_KEY = originalKey;
});

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

// Each test uses unique joke text: the use case caches translations by text.
const stubServices = ({ joke, translation, failTranslation = false, onDeepSeek }) => {
  let sentMessage;

  globalThis.fetch = async (url, options = {}) => {
    const requestUrl = String(url);

    if (requestUrl.startsWith("https://v2.jokeapi.dev/")) {
      return jsonResponse({ error: false, ...joke });
    }

    if (requestUrl.startsWith("https://api.deepseek.com/")) {
      onDeepSeek?.(JSON.parse(options.body));
      return failTranslation
        ? jsonResponse({ error: { message: "service unavailable" } }, 503)
        : jsonResponse({ choices: [{ message: { content: translation } }] });
    }

    if (requestUrl.endsWith("/sendMessage")) {
      sentMessage = JSON.parse(options.body);
      return jsonResponse({ ok: true, result: {} });
    }

    throw new Error(`Unexpected request: ${requestUrl}`);
  };

  return () => sentMessage;
};

test("translates a single-part joke with deepseek-flash and thinking disabled", async () => {
  config.DEEPSEEK_API_KEY = "test-key";
  let deepseekBody;
  const sent = stubServices({
    joke: { type: "single", joke: "Translation test single joke." },
    translation: "Тестовая шутка.",
    onDeepSeek: (body) => { deepseekBody = body; },
  });

  await messageRouter.execute({ message: { text: "/joke", chat: { id: 501 } } });

  assert.equal(deepseekBody.model, "deepseek-flash");
  assert.deepEqual(deepseekBody.thinking, { type: "disabled" });
  assert.match(deepseekBody.messages[0].content, /профессиональный переводчик/);
  assert.equal(deepseekBody.messages[1].content, "Translation test single joke.");
  assert.equal(sent().text, "😄 Translation test single joke.\n\n🇷🇺 Тестовая шутка.");
});

test("translates both parts of a two-part joke", async () => {
  config.DEEPSEEK_API_KEY = "test-key";
  const inputs = [];
  const sent = stubServices({
    joke: { type: "twopart", setup: "Two part setup.", delivery: "Two part delivery." },
    translation: "перевод",
    onDeepSeek: (body) => { inputs.push(body.messages[1].content); },
  });

  await messageRouter.execute({ message: { text: "/joke", chat: { id: 502 } } });

  assert.deepEqual(inputs, ["Two part setup.", "Two part delivery."]);
  assert.equal(sent().text, "😄 Two part setup.\n\nTwo part delivery.\n\n🇷🇺 перевод\n\nперевод");
});

test("sends the joke without translation when DeepSeek fails", async () => {
  config.DEEPSEEK_API_KEY = "test-key";
  const sent = stubServices({
    joke: { type: "single", joke: "Failure translation joke." },
    failTranslation: true,
  });

  await messageRouter.execute({ message: { text: "/joke", chat: { id: 503 } } });

  assert.equal(sent().text, "😄 Failure translation joke.");
});

test("skips DeepSeek when DEEPSEEK_API_KEY is missing", async () => {
  config.DEEPSEEK_API_KEY = "";
  let deepseekCalled = false;
  const sent = stubServices({
    joke: { type: "single", joke: "No key joke." },
    onDeepSeek: () => { deepseekCalled = true; },
  });

  await messageRouter.execute({ message: { text: "/joke", chat: { id: 504 } } });

  assert.equal(deepseekCalled, false);
  assert.equal(sent().text, "😄 No key joke.");
});