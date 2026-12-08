import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

// FR-4 (02-weather): обязательная фраза и список команд; /start в подсказку не входит.
const REPLY =
  "Рад буду помочь, выбери команду:\n" +
  "/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR\n" +
  "/weather <город> — погода сейчас, например /weather Минск";

export const unrecognizedMessageUseCase = {
  // Обычный текст, неизвестная команда и сообщение без текста.
  async execute({ chatId }) {
    await telegramApiClient.sendMessage(chatId, REPLY);
  },
};
