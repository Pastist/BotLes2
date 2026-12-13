import { jokeApiClient } from "../adapters/joke-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { getJokePresenter } from "../presentation/get-joke-presenter.mjs";

export const getJokeUseCase = {
  // extraWords counts the words after the category; one extra word is ignored (FR-2.5).
  async execute({ chatId, category, extraWords = 0 }) {
    if (extraWords > 1) {
      await telegramApiClient.sendMessage(chatId, getJokePresenter.invalidRequest());
      return;
    }

    let text;

    try {
      text = getJokePresenter.joke(await jokeApiClient.getJoke(category));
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