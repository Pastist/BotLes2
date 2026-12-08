import { serve } from "@hono/node-server";
import { telegramHttpApp } from "./presentation/telegram-http-app.mjs";
import { telegramPollingServer } from "./presentation/telegram-polling-server.mjs";

// Штатный режим доставки — webhook (NFR-2); long polling — альтернативный запуск.
const pollingRequested = process.argv[2] === "polling" || process.env.BOT_MODE === "polling";

if (pollingRequested) {
  telegramPollingServer.start();
} else {
  const port = Number(process.env.PORT || 3002);

  serve({ fetch: telegramHttpApp.fetch, port }, (info) => {
    console.log(`Webhook server is listening on http://localhost:${info.port}/telegram/webhook`);
  });
}

