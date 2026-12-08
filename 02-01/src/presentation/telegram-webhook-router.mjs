import { Hono } from "hono";
import { WEBHOOK_SECRET } from "../../token.mjs";
import { messageRouter } from "../application/message-router.mjs";

export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post("/webhook", async (c) => {
  // NFR-2: запросы без правильного секретного токена отклоняются.
  if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== WEBHOOK_SECRET) {
    return c.json({ message: "Unauthorized" }, 401);
  }

  let update = null;

  try {
    update = await c.req.json();
  } catch (error) {
    console.error("Invalid update payload:", error.message);
  }

  // NFR-1: любая ошибка обработки не роняет бота и не возвращает Telegram ошибку.
  if (update) {
    try {
      await messageRouter.execute(update);
    } catch (error) {
      console.error("messageRouter failed:", error.message);
    }
  }

  return c.json({});
});

