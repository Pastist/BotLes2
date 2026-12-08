import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { cbrApiClient } from "../adapters/cbr-api-client.mjs";
import { convertCurrencyPresenter } from "../presentation/convert-currency-presenter.mjs";

const CURRENCY_PATTERN = /^[a-z]{3}$/i;

const isValidRequest = ({ amount, from, to }) =>
  Number.isFinite(amount)
  && amount > 0
  && CURRENCY_PATTERN.test(from)
  && CURRENCY_PATTERN.test(to);

export const convertCurrencyUseCase = {
  // amount is a number, from/to are currency codes; whatever the caller could not provide stays undefined
  async execute({ chatId, amount, from, to }) {
    if (!isValidRequest({ amount, from, to })) {
      await telegramApiClient.sendMessage(chatId, convertCurrencyPresenter.invalidRequest());
      return;
    }

    const fromCode = from.toUpperCase();
    const toCode = to.toUpperCase();
    let text;
    try {
      const { date, rate } = await cbrApiClient.getRate(fromCode, toCode);
      text = convertCurrencyPresenter.converted({
        amount,
        from: fromCode,
        to: toCode,
        result: amount * rate,
        rate,
        date,
      });
    } catch (error) {
      if (error.code === "UNKNOWN_CURRENCY") {
        text = convertCurrencyPresenter.unknownCurrency({
          currency: error.currency,
          from: fromCode,
          to: toCode,
        });
      } else {
        console.error("convertCurrencyUseCase: rate request failed:", error.message);
        text = convertCurrencyPresenter.ratesUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },
};
