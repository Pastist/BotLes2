
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { unrecognizedMessagePresenter } from "../presentation/unrecognized-message-presenter.mjs";

export const unrecognizedMessageUseCase = {
  async execute({ chatId }) {
    await telegramApiClient.sendMessage(chatId, unrecognizedMessagePresenter.hint());
  },
};
