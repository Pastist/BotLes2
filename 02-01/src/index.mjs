import { serve } from "@hono/node-server";
import { HttpApp } from "./presentation/http-app.mjs";
import { telegramApiClient } from "./adapters/telegram-api-client.mjs";
import { config } from "./config.mjs";

const port = Number(process.env.PORT || 3002);
const webhookUrl = `${config.PUBLIC_URL.replace(/\/+$/, "")}/telegram/webhook`;

serve({ fetch: HttpApp.fetch, port }, async (info) => {
  console.log(`Server is listening on http://localhost:${info.port}`);

  try {
    const result = await telegramApiClient.setWebhook(webhookUrl);
    console.log("setWebhook:", result);

    if (!result.ok) {
      console.error("setWebhook was rejected by Telegram:", result.description);
    }
  } catch (error) {
    console.error("setWebhook failed:", error.message);
  }
});

