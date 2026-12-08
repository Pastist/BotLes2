export const convertCurrencyPresenter = {
  formatHint: "Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR",

  converted({ amount, from, to, result, rate, date }) {
    return [
      `💱 ${this.formatNumber(amount)} ${from} = ${this.formatNumber(result)} ${to}`,
      `Курс на ${date}: 1 ${from} = ${this.formatNumber(rate, 8, false)} ${to}`,
    ].join("\n");
  },

  invalidRequest() {
    return `🤔 Не понял запрос.\n${this.formatHint}`;
  },

  // currency is the code the service rejected; may be missing, then both requested codes are named
  unknownCurrency({ currency, from, to }) {
    return `❌ Не знаю такую валюту (${currency ?? `${from} или ${to}`}).\n${this.formatHint}`;
  },

  ratesUnavailable() {
    return "⚠️ Сервис курсов сейчас недоступен, попробуй позже.";
  },

  // By default up to 4 decimals with a thousands separator: 1152.375 → "1,152.375"
  formatNumber(value, maximumFractionDigits = 4, useGrouping = true) {
    return value.toLocaleString("en-US", { maximumFractionDigits, useGrouping });
  },
};