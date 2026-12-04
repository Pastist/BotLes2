import { serve } from "@hono/node-server";
import { HttpApp } from "./presentation/telegramHttpApp.mjs";
import { telegramApiClient } from "./adapters/telegramApiClient.mjs";

const PORT = Number(process.env.PORT ?? 3002);

serve({ fetch: HttpApp.fetch, port: PORT }, async (info) => {
  console.log(`Server is running on http://localhost:${info.port}`);

  const webhookUrl = "https://cheerily-convincing-tattler.cloudpub.ru:443" + "/telegram/webhook";
  const result = await telegramApiClient.setWebhook(webhookUrl)
  console.log("setWebhook:", result);
});
