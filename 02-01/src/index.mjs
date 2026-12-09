import { serve } from "@hono/node-server";
import { HttpApp } from "./presentation/http-app.mjs";
import { telegramApiClient } from "./adapters/telegram-api-client.mjs";
import { config } from "./config.mjs";

config.validate();

const port = Number(process.env.PORT || 3002);
const webhookUrl = `${config.PUBLIC_URL}/telegram/webhook`;

const server = serve({ fetch: HttpApp.fetch, port }, async (info) => {
  console.log(`Server is listening on http://localhost:${info.port}`);

  try {
    const result = await telegramApiClient.setWebhook(webhookUrl);
    console.log("setWebhook:", result);
  } catch (error) {
    console.error("setWebhook failed; stopping the server:", error.message);
    process.exitCode = 1;

    // Don't leave a listener running when Telegram cannot deliver updates.
    server.close((closeError) => {
      if (closeError) {
        console.error("Failed to close the HTTP server:", closeError.message);
      }
    });
  }
});

