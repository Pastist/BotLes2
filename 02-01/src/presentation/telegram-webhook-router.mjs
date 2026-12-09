import { Hono } from "hono";
import { config } from "../config.mjs";
import { messageRouter } from "../application/message-router.mjs";

// Mounted under /telegram in httpApp, so this route is POST /telegram/webhook
export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post("/webhook", async (c) => {
  // NFR-2: без секрета проверка пропускала бы запросы без заголовка, поэтому отказываем целиком
  if (!config.WEBHOOK_SECRET) {
    console.error("WEBHOOK_SECRET is not set; webhook requests are rejected");
    return c.json({ message: "Webhook secret is not configured" }, 500);
  }

  if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== config.WEBHOOK_SECRET) {
    return c.json({ message: "Unauthorized" }, 401);
  }

  const update = await c.req.json().catch(() => ({}));

  // Edited messages, channel posts etc. are ignored by messageRouter without a reply
  try {
    await messageRouter.execute(update);
  } catch (error) {
    console.error("Failed to handle update:", error);
  }

  // Always 200, otherwise Telegram redelivers the same update
  return c.json({});
});
