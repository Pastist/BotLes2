import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

const GREETING =
  "Я умею конвертировать валюты и показывать погоду.\n" +
  "Попробуй, например:\n" +
  "/convert 100 USD EUR\n" +
  "/weather Минск";

export const startUseCase = {
  // FR-2 (01-currency-exchange) / FR-3 (02-weather): приветствие с именем из профиля и примерами команд.
  async execute({ chatId, userName }) {
    const greeting = userName
      ? `👋 Привет, ${userName}! ${GREETING}`
      : `👋 Привет! ${GREETING}`;

    await telegramApiClient.sendMessage(chatId, greeting);
  },
};
