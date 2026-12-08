import { cbrRatesClient } from "../adapters/cbr-rates-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

const FORMAT_HINT =
  "Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR";

const groupThousands = (value) => {
  const [integer, fraction] = value.split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction ? `${grouped}.${fraction}` : grouped;
};

// FR-3.1: дробная часть — через точку, разряды — через запятую, незначащие нули отбрасываются.
const formatNumber = (value, maxFractionDigits) => {
  const rounded = Number(value.toFixed(maxFractionDigits));
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  const text = normalized.toFixed(maxFractionDigits).replace(/\.?0+$/, "");
  return groupThousands(text || "0");
};

const parseAmount = (raw) => {
  if (!/^\d+(?:[.,]\d+)?$/.test(raw)) {
    return null;
  }

  const amount = Number(raw.replace(",", "."));
  return amount > 0 && Number.isFinite(amount) ? amount : null;
};

const parseCurrency = (raw) => (/^[A-Za-z]{3}$/.test(raw) ? raw.toUpperCase() : null);

export const convertCurrencyUseCase = {
  // FR-3 (01-currency-exchange): /convert <сумма> <из валюты> <в валюту> по курсам ЦБ РФ через RUB.
  async execute({ chatId, args }) {
    const [rawAmount = "", rawFrom = "", rawTo = "", ...extra] = args.split(" ").filter(Boolean);
    const amount = parseAmount(rawAmount);
    const from = parseCurrency(rawFrom);
    const to = parseCurrency(rawTo);

    if (extra.length > 0 || amount === null || !from || !to) {
      await telegramApiClient.sendMessage(chatId, `🤔 Не понял запрос.\n${FORMAT_HINT}`);
      return;
    }

    let rateResponse;

    try {
      rateResponse = await cbrRatesClient.getRate(from, to);
    } catch (error) {
      if (error.code === "UNKNOWN_CURRENCY") {
        await telegramApiClient.sendMessage(
          chatId,
          `❌ Не знаю такую валюту (${error.currency}).\n${FORMAT_HINT}`,
        );
        return;
      }

      console.error("cbrRatesClient failed:", error.message);
      await telegramApiClient.sendMessage(
        chatId,
        "⚠️ Сервис курсов сейчас недоступен, попробуй позже.",
      );
      return;
    }

    const result = amount * rateResponse.rate;

    await telegramApiClient.sendMessage(
      chatId,
      `💱 ${formatNumber(amount, 4)} ${from} = ${formatNumber(result, 4)} ${to}\n` +
        `Курс на ${rateResponse.date}: 1 ${from} = ${formatNumber(rateResponse.rate, 5)} ${to}`,
    );
  },
};
