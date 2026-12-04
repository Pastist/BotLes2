import { telegramApiClient } from "../adapters/telegramApiClient.mjs";
import { echoMessageUseCase } from "../application/echoMessageUseCase.mjs";

export const telegramPollingServer = {
  offset: 0,
  pollDelayMs: 1000,
  longPollTimeoutSec: 25,

  async start() {
    try {
      const result = await telegramApiClient.deleteWebhook();
      console.log("deleteWebhook:", result);
    } catch (error) {
      console.error("deleteWebhook failed:", error.message);
    }

    console.log("Polling started");

    while (true) {
      const updates = await telegramApiClient.getUpdates(
        this.offset,
        this.longPollTimeoutSec,
      );

      for (const update of updates) {
        this.offset = update.update_id + 1;
        console.log("Update received:", update.update_id);

        const message = update.message;

        if (message && typeof message.text === "string") {
          await echoMessageUseCase.execute({
            chatId: message.chat.id,
            text: message.text,
          });
        }
      }

      if (updates.length === 0) {
        await new Promise((resolve) => setTimeout(resolve, this.pollDelayMs));
      }
    }
  },
};
