import { jokeApiClient } from "../adapters/joke-api-client.mjs";
import { deepseekApiClient } from "../adapters/deepseek-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { getJokePresenter } from "../presentation/get-joke-presenter.mjs";

// JokeAPI repeats jokes, so translations are cached to save calls to DeepSeek.
const translationCache = new Map();
const TRANSLATION_CACHE_LIMIT = 200;

const cachedTranslation = async (text) => {
  if (translationCache.has(text)) {
    return translationCache.get(text);
  }

  const translated = await deepseekApiClient.translate(text);

  if (translationCache.size >= TRANSLATION_CACHE_LIMIT) {
    translationCache.delete(translationCache.keys().next().value);
  }

  translationCache.set(text, translated);
  return translated;
};

// Adds the Russian translation to the joke; a failed translation leaves the joke in English (FR-2.4).
const withTranslation = async (joke) => {
  if (!deepseekApiClient.enabled) {
    return joke;
  }

  try {
    if (joke.type === "single") {
      return { ...joke, translation: await cachedTranslation(joke.text) };
    }

    const [setup, delivery] = await Promise.all([
      cachedTranslation(joke.setup),
      cachedTranslation(joke.delivery),
    ]);

    return { ...joke, translation: { setup, delivery } };
  } catch (error) {
    console.error("getJokeUseCase: translation failed:", error.message);
    return joke;
  }
};

export const getJokeUseCase = {
  // extraWords counts the words after the category; one extra word is ignored (FR-2.5).
  async execute({ chatId, category, extraWords = 0 }) {
    if (extraWords > 1) {
      await telegramApiClient.sendMessage(chatId, getJokePresenter.invalidRequest());
      return;
    }

    let text;

    try {
      const joke = await jokeApiClient.getJoke(category);
      text = getJokePresenter.joke(await withTranslation(joke));
    } catch (error) {
      if (error.code === "CATEGORY_NOT_FOUND") {
        text = getJokePresenter.noJokes(category);
      } else {
        console.error("getJokeUseCase: joke request failed:", error.message);
        text = getJokePresenter.jokesUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },
};