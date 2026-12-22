import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { messageRouter } from "../src/presentation/message-router.mjs";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const DOG_PHOTO_URL = "https://images.dog.ceo/breeds/corgi/n02105855_2933.jpg";

// The photo is uploaded as multipart, so the caption is read from the FormData.
const stubServices = ({
  dogApi = () => jsonResponse({ status: "success", message: DOG_PHOTO_URL }),
  sendPhoto = () => jsonResponse({ ok: true, result: {} }),
}) => {
  const requests = [];
  const sentMessages = [];
  let sentCaption;
  let sentPhotoName;

  globalThis.fetch = async (url, options = {}) => {
    const requestUrl = String(url);
    requests.push(requestUrl);

    if (requestUrl.startsWith("https://dog.ceo/api/")) {
      return dogApi(requestUrl);
    }

    if (requestUrl.startsWith("https://images.dog.ceo/")) {
      return new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "Content-Type": "image/jpeg" },
      });
    }

    if (requestUrl.endsWith("/sendPhoto")) {
      sentCaption = options.body.get("caption");
      sentPhotoName = options.body.get("photo").name;
      return sendPhoto();
    }

    if (requestUrl.endsWith("/sendMessage")) {
      sentMessages.push(JSON.parse(options.body).text);
      return jsonResponse({ ok: true, result: {} });
    }

    throw new Error(`Unexpected request: ${requestUrl}`);
  };

  return {
    dogApiRequests: () => requests.filter((url) => url.startsWith("https://dog.ceo/api/")),
    sentCaption: () => sentCaption,
    sentPhotoName: () => sentPhotoName,
    sentMessages: () => sentMessages,
  };
};

test("sends a photo of the requested breed with the Russian caption", async () => {
  const { dogApiRequests, sentCaption, sentPhotoName, sentMessages } = stubServices({});

  await messageRouter.execute({ message: { text: "/dog корги", chat: { id: 701 } } });

  assert.deepEqual(dogApiRequests(), ["https://dog.ceo/api/breed/corgi/images/random"]);
  assert.equal(sentCaption(), "🐕 Корги");
  assert.equal(sentPhotoName(), "dog.jpg");
  assert.deepEqual(sentMessages(), []);
});

test("sends a random photo when the breed is not given", async () => {
  const { dogApiRequests, sentCaption } = stubServices({});

  await messageRouter.execute({ message: { text: "/dog", chat: { id: 702 } } });

  assert.deepEqual(dogApiRequests(), ["https://dog.ceo/api/breeds/image/random"]);
  assert.equal(sentCaption(), "🐕 Корги");
});

test("falls back to a random photo for an unknown breed", async () => {
  const { dogApiRequests, sentCaption, sentMessages } = stubServices({
    dogApi: (url) =>
      url.includes("/breed/zzz/")
        ? jsonResponse({ status: "error", code: 404, message: "Breed not found" }, 404)
        : jsonResponse({ status: "success", message: DOG_PHOTO_URL }),
  });

  await messageRouter.execute({ message: { text: "/dog zzz", chat: { id: 703 } } });

  assert.deepEqual(dogApiRequests(), [
    "https://dog.ceo/api/breed/zzz/images/random",
    "https://dog.ceo/api/breeds/image/random",
  ]);
  assert.equal(sentCaption(), "🐕 Корги");
  assert.deepEqual(sentMessages(), []);
});

test("reports the service as unavailable when Dog CEO fails", async () => {
  const { sentCaption, sentMessages } = stubServices({
    dogApi: () => {
      throw new Error("Dog CEO is unreachable");
    },
  });

  await messageRouter.execute({ message: { text: "/dog корги", chat: { id: 704 } } });

  assert.equal(sentCaption(), undefined);
  assert.deepEqual(sentMessages(), ["⚠️ Сервис с фото собак сейчас недоступен, попробуй позже."]);
});

test("reports a failed photo upload", async () => {
  const { sentMessages } = stubServices({
    sendPhoto: () => jsonResponse({ ok: false, description: "Bad Request: wrong file" }, 400),
  });

  await messageRouter.execute({ message: { text: "/dog корги", chat: { id: 705 } } });

  assert.deepEqual(sentMessages(), ["⚠️ Не получилось отправить фото, попробуй ещё раз."]);
});
