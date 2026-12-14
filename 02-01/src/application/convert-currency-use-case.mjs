import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { cbrApiClient } from "../adapters/cbr-api-client.mjs";
import { convertCurrencyPresenter } from "../presentation/convert-currency-presenter.mjs";

const SEPARATOR_WORD = /^(в|во)$/i;

// FR-3.4: the words after the amount are split into two currencies — by "в" when present,
// otherwise by the first split where both sides are recognised.
const resolvePair = (words) => {
  const separator = words.findIndex(
    (word, index) => index > 0 && index < words.length - 1 && SEPARATOR_WORD.test(word),
  );
  const pairs = separator > 0
    ? [[words.slice(0, separator), words.slice(separator + 1)]]
    : words.slice(1).map((_, index) => [words.slice(0, index + 1), words.slice(index + 1)]);

  for (const [fromWords, toWords] of pairs) {
    const from = cbrApiClient.resolveCurrency(fromWords.join(" "));
    const to = cbrApiClient.resolveCurrency(toWords.join(" "));

    if (from && to) {
      return { from, to };
    }
  }

  return undefined;
};

export const convertCurrencyUseCase = {
  // amount is a number, words are the words after the amount; whatever was not parsed stays undefined
  async execute({ chatId, amount, words = [] }) {
    const pair = Number.isFinite(amount) && amount > 0 ? resolvePair(words) : undefined;

    if (!pair) {
      await telegramApiClient.sendMessage(chatId, convertCurrencyPresenter.invalidRequest());
      return;
    }

    const { from: fromCode, to: toCode } = pair;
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
