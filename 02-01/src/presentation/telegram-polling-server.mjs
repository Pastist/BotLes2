import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { messageRouter } from "../application/message-router.mjs";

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

        try {
          await messageRouter.execute(update);
        } catch (error) {
          console.error("messageRouter failed:", error.message);
        }
      }

      if (updates.length === 0) {
        await new Promise((resolve) => setTimeout(resolve, this.pollDelayMs));
      }
    }
  },
};

