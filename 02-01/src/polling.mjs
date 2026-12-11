import { telegramApiClient } from "./adapters/telegram-api-client.mjs";
import { messageRouter } from "./application/message-router.mjs";
import { config } from "./config.mjs";

// Dev-only delivery mode: long polling instead of the production webhook (see AGENTS.md).
// Polling removes the webhook, so the two modes are mutually exclusive.
config.validate({ requirePublicUrl: false });

// Which bot is running: dev or prod (see .env.dev / .env.prod and AGENTS.md).
console.log(`Bot environment: ${config.BOT_ENV ?? "unknown"}`);

const polling = {
  offset: 0,
  pollDelayMs: 1000,
  longPollTimeoutSec: 25,

  async start() {
    try {
      console.log("deleteWebhook:", await telegramApiClient.deleteWebhook());
    } catch (error) {
      console.error("deleteWebhook failed:", error.message);
    }

    console.log("Polling started");

    while (true) {
      const updates = await telegramApiClient.getUpdates(this.offset, this.longPollTimeoutSec);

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

await polling.start();
