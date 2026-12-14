export const getJokePresenter = {
  formatHint: "Формат: /joke или /joke <категория>\nНапример: /joke programming",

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

  invalidRequest() {
    return `🤔 Не понял запрос.\n${this.formatHint}`;
  },

  jokesUnavailable() {
    return "⚠️ Сервис шуток сейчас недоступен, попробуй позже.";
  },
};