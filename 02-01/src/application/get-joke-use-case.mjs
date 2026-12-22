import { jokeApiClient } from "../adapters/joke-api-client.mjs";
import { deepseekApiClient } from "../adapters/deepseek-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { getJokePresenter } from "../presentation/get-joke-presenter.mjs";

// JokeAPI repeats jokes, so translations are cached to save calls to DeepSeek.
const translationCache = new Map();
const TRANSLATION_CACHE_LIMIT = 200;

const cachedTranslation = async (text, translate = (value) => deepseekApiClient.translate(value)) => {
  if (translationCache.has(text)) {
    return translationCache.get(text);
  }

  const translated = await translate(text);

  if (translationCache.size >= TRANSLATION_CACHE_LIMIT) {
    translationCache.delete(translationCache.keys().next().value);
  }

  translationCache.set(text, translated);
  return translated;
};

// FR-2.6: JokeAPI jokes are English, so a non-Latin search word is translated to English.
// A failed or skipped translation is not an error: the original word is searched as is (NFR-2).
const searchWordFor = async (word) => {
  if (!deepseekApiClient.enabled || /^[a-z]+$/i.test(word)) {
    return word;
  }

  try {
    return await cachedTranslation(`word: ${word}`, (value) => deepseekApiClient.translateWord(value));
  } catch (error) {
    console.error("getJokeUseCase: word translation failed:", error.message);
    return word;
  }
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
  // FR-2.5: extraWords counts the words after the first one; any extra word is a wrong format.
  async execute({ chatId, category, extraWords = 0 }) {
    if (extraWords > 0) {
      await telegramApiClient.sendMessage(chatId, getJokePresenter.invalidRequest());
      return;
    }

    const topic = String(category ?? "").trim();
    const isCategory = jokeApiClient.isCategory(topic);
    // FR-2.6: a word that is not a service category is searched in the joke text.
    const searchWord = topic && !isCategory ? await searchWordFor(topic) : undefined;

    let text;

    try {
      const joke = await jokeApiClient.getJoke(isCategory ? topic : undefined, searchWord);
      text = getJokePresenter.joke(await withTranslation(joke));
    } catch (error) {
      if (error.code === "CATEGORY_NOT_FOUND") {
        text = searchWord
          ? getJokePresenter.noJokesByWord(topic)
          : getJokePresenter.noJokes(topic);
      } else {
        console.error("getJokeUseCase: joke request failed:", error.message);
        text = getJokePresenter.jokesUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },
};