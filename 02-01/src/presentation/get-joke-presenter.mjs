export const getJokePresenter = {
  formatHint: "Формат: /joke или /joke <категория>\nНапример: /joke programming",

  joke({ type, text, setup, delivery }) {
    return type === "twopart"
      ? `😄 ${setup}\n\n${delivery}`
      : `😄 ${text}`;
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