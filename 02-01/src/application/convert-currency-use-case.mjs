import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { frankfurterApiClient } from "../adapters/frankfurter-api-client.mjs";
import { convertCurrencyPresenter } from "../presentation/convert-currency-presenter.mjs";

export const convertCurrencyUseCase = {
  // amount is a number, from/to are currency codes; whatever the caller could not provide stays undefined
  async execute({ chatId, amount, from, to }) {
    if (!this.isValid({ amount, from, to })) {
      await telegramApiClient.sendMessage(chatId, convertCurrencyPresenter.invalidRequest());
      return;
    }

    from = from.toUpperCase();
    to = to.toUpperCase();
    let text;
    try {
      const { date, rate } = await frankfurterApiClient.getRate(from, to);
      text = convertCurrencyPresenter.converted({ amount, from, to, result: amount * rate, rate, date });
    } catch (error) {
      if (error.code === "UNKNOWN_CURRENCY") {
        text = convertCurrencyPresenter.unknownCurrency({ currency: error.currency, from, to });
      } else {
        console.error("convertCurrencyUseCase: rate request failed:", error.message);
        text = convertCurrencyPresenter.ratesUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },

  isValid({ amount, from, to }) {
    const currencyPattern = /^[a-z]{3}$/i;
    return Number.isFinite(amount) && amount > 0
      && currencyPattern.test(from) && currencyPattern.test(to);
  },
};