import { serve } from "@hono/node-server";
import { HttpApp } from "./presentation/http-app.mjs";
import { telegramApiClient } from "./adapters/telegram-api-client.mjs";
import { config } from "./config.mjs";

config.validate();

// Which bot is running: dev or prod (see .env.dev / .env.prod and AGENTS.md).
console.log(`Bot environment: ${config.BOT_ENV ?? "unknown"}`);

const port = Number(process.env.PORT || 3002);
const webhookUrl = `${config.PUBLIC_URL}/telegram/webhook`;

serve({ fetch: HttpApp.fetch, port }, async (info) => {
  console.log(`Server is listening on http://localhost:${info.port}`);
  // Printed before the call so a wrong PUBLIC_URL (e.g. a tunnel URL in production) is visible in the logs.
  console.log("Registering webhook:", webhookUrl);

  try {
    const result = await telegramApiClient.setWebhook(webhookUrl);
    console.log("setWebhook:", result);
  } catch (error) {
    // Keep the listener up: Telegram retries undelivered updates, and the next boot
    // re-registers the webhook instead of leaving the service in a restart loop.
    console.error("setWebhook failed; keeping the server up:", error.message);
  }
});

