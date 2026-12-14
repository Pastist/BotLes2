import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { startGreetingPresenter } from "../presentation/telegram-command-menu.mjs";

export const startGreetingUseCase = {
  async execute({ chatId, firstName }) {
    await telegramApiClient.sendMessage(chatId, startGreetingPresenter.greeting(firstName));
  },
};
