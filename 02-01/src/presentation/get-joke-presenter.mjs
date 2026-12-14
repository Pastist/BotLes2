export const getJokePresenter = {
  formatHint:
    "Формат: /joke, /joke <категория> или /joke <слово>\nНапример: /joke programming или /joke кот",

  // The original English joke goes first, the Russian translation (when available) below it.
  joke({ type, text, setup, delivery, translation }) {
    if (type === "twopart") {
      const original = `😄 ${setup}\n\n${delivery}`;

      return translation
        ? `${original}\n\n🇷🇺 ${translation.setup}\n\n${translation.delivery}`
        : original;
    }

    return translation ? `😄 ${text}\n\n🇷🇺 ${translation}` : `😄 ${text}`;
  },

  noJokes(category) {
    return `❌ Не нашёл шуток в категории «${category}».\n${this.formatHint}`;
  },

  // FR-2.6: the word is a search filter, so the joke text simply has no such word.
  noJokesByWord(word) {
    return `❌ Не нашёл шуток про «${word}».\n${this.formatHint}`;
  },

  invalidRequest() {
    return `🤔 Не понял запрос.\n${this.formatHint}`;
  },

  jokesUnavailable() {
    return "⚠️ Сервис шуток сейчас недоступен, попробуй позже.";
  },
};