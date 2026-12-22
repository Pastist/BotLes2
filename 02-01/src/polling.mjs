import { telegramApiClient } from "./adapters/telegram-api-client.mjs";
import { messageRouter } from "./presentation/message-router.mjs";
import { config } from "./config.mjs";
import { telegramCommandMenu } from "./presentation/telegram-command-menu.mjs";

// Dev-only delivery mode: long polling instead of the production webhook (see AGENTS.md).
// Polling removes the webhook, so the two modes are mutually exclusive.
config.validate({ requirePublicUrl: false });

// Local runs default to dev; use the development bot token (see AGENTS.md).
console.log(`Bot environment: ${config.BOT_ENV ?? "unknown"}`);
console.log(`DEEPSEEK_API_KEY: ${config.DEEPSEEK_API_KEY ? "set" : "not set"}`);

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

    try {
      console.log("setMyCommands:", await telegramApiClient.setMyCommands(telegramCommandMenu));
    } catch (error) {
      console.error("setMyCommands failed; keeping the current menu:", error.message);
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
