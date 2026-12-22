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

const NO_JOKES = { error: true, internalError: false, code: 106, message: "No matching joke found" };

// Each test uses unique joke text: the use case caches translations by text.
const stubServices = ({ joke, translation = "Перевод", wordTranslation = "cat" }) => {
  const requests = [];
  let sentMessage;

  globalThis.fetch = async (url, options = {}) => {
    const requestUrl = String(url);
    requests.push(requestUrl);

    if (requestUrl.startsWith("https://v2.jokeapi.dev/")) {
      return jsonResponse(joke);
    }

    if (requestUrl.startsWith("https://api.deepseek.com/")) {
      const body = JSON.parse(options.body);
      // The word prompt asks for English, the joke prompt asks for Russian (FR-2.6).
      const isWordTranslation = body.messages[0].content.includes("на английский");
      return jsonResponse({
        choices: [{ message: { content: isWordTranslation ? wordTranslation : translation } }],
      });
    }

    if (requestUrl.endsWith("/sendMessage")) {
      sentMessage = JSON.parse(options.body);
      return jsonResponse({ ok: true, result: {} });
    }

    throw new Error(`Unexpected request: ${requestUrl}`);
  };

  return {
    requests,
    jokeApiRequest: () => requests.find((url) => url.startsWith("https://v2.jokeapi.dev/")),
    deepSeekCalls: () => requests.filter((url) => url.startsWith("https://api.deepseek.com/")).length,
    sentMessage: () => sentMessage,
  };
};

test("keeps the category request for /joke programming without a search filter", async () => {
  config.DEEPSEEK_API_KEY = "test-key";
  const { jokeApiRequest, deepSeekCalls, sentMessage } = stubServices({
    joke: { type: "single", joke: "Search category joke." },
    translation: "Перевод категории.",
  });

  await messageRouter.execute({ message: { text: "/joke programming", chat: { id: 601 } } });

  assert.equal(jokeApiRequest(), "https://v2.jokeapi.dev/joke/programming?safe-mode");
  assert.equal(deepSeekCalls(), 1);
  assert.equal(sentMessage().text, "😄 Search category joke.\n\n🇷🇺 Перевод категории.");
});

test("searches a Latin word with contains and does not translate the word", async () => {
  config.DEEPSEEK_API_KEY = "test-key";
  const { jokeApiRequest, deepSeekCalls, sentMessage } = stubServices({
    joke: { type: "single", joke: "Search Latin word joke." },
    translation: "Перевод про котов.",
  });

  await messageRouter.execute({ message: { text: "/joke cat", chat: { id: 602 } } });

  assert.equal(jokeApiRequest(), "https://v2.jokeapi.dev/joke/Any?safe-mode&contains=cat");
  assert.equal(deepSeekCalls(), 1);
  assert.equal(sentMessage().text, "😄 Search Latin word joke.\n\n🇷🇺 Перевод про котов.");
});

test("translates a Russian word to English and searches by it", async () => {
  config.DEEPSEEK_API_KEY = "test-key";
  const { jokeApiRequest, deepSeekCalls, sentMessage } = stubServices({
    joke: { type: "single", joke: "Search Russian word joke." },
    translation: "Перевод про кота.",
    wordTranslation: "cat",
  });

  await messageRouter.execute({ message: { text: "/joke кот", chat: { id: 603 } } });

  assert.equal(jokeApiRequest(), "https://v2.jokeapi.dev/joke/Any?safe-mode&contains=cat");
  assert.equal(deepSeekCalls(), 2);
  assert.equal(sentMessage().text, "😄 Search Russian word joke.\n\n🇷🇺 Перевод про кота.");
});

test("reports a search word that has no jokes", async () => {
  config.DEEPSEEK_API_KEY = "";
  const { jokeApiRequest, sentMessage } = stubServices({ joke: NO_JOKES });

  await messageRouter.execute({ message: { text: "/joke зззз", chat: { id: 604 } } });

  assert.equal(
    jokeApiRequest(),
    "https://v2.jokeapi.dev/joke/Any?safe-mode&contains=%D0%B7%D0%B7%D0%B7%D0%B7",
  );
  assert.equal(
    sentMessage().text,
    "❌ Не нашёл шуток про «зззз».\nФормат: /joke, /joke <категория> или /joke <слово>\nНапример: /joke programming или /joke кот",
  );
});

test("keeps the category reply for a category without safe jokes", async () => {
  config.DEEPSEEK_API_KEY = "";
  const { jokeApiRequest, sentMessage } = stubServices({ joke: NO_JOKES });

  await messageRouter.execute({ message: { text: "/joke dark", chat: { id: 605 } } });

  assert.equal(jokeApiRequest(), "https://v2.jokeapi.dev/joke/dark?safe-mode");
  assert.equal(
    sentMessage().text,
    "❌ Не нашёл шуток в категории «dark».\nФормат: /joke, /joke <категория> или /joke <слово>\nНапример: /joke programming или /joke кот",
  );
});

test("rejects extra words after the topic with the format hint", async () => {
  config.DEEPSEEK_API_KEY = "";
  const { jokeApiRequest, sentMessage } = stubServices({
    joke: { type: "single", joke: "Should not be requested." },
  });

  await messageRouter.execute({ message: { text: "/joke programming please", chat: { id: 606 } } });

  assert.equal(jokeApiRequest(), undefined);
  assert.equal(
    sentMessage().text,
    "🤔 Не понял запрос.\nФормат: /joke, /joke <категория> или /joke <слово>\nНапример: /joke programming или /joke кот",
  );
});

test("reports the service as unavailable for a JokeAPI error other than 106", async () => {
  config.DEEPSEEK_API_KEY = "";
  const { jokeApiRequest, sentMessage } = stubServices({
    joke: { error: true, internalError: false, code: 102, message: "Service unavailable" },
  });

  await messageRouter.execute({ message: { text: "/joke", chat: { id: 607 } } });

  assert.equal(jokeApiRequest(), "https://v2.jokeapi.dev/joke/Any?safe-mode");
  assert.equal(sentMessage().text, "⚠️ Сервис шуток сейчас недоступен, попробуй позже.");
});
