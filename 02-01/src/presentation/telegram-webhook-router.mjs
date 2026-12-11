import { Hono } from "hono";
import { config } from "../config.mjs";
import { messageRouter } from "../application/message-router.mjs";

// Mounted under /telegram in httpApp, so this route is POST /telegram/webhook
export const telegramWebhookRouter = new Hono();

// Telegram redelivers an update when a previous attempt looks failed to it (time-out,
// cold start), so the same update_id may arrive twice: remembering recent ids keeps a
// retried delivery from producing a second reply.
const processedUpdateIds = new Map();
const PROCESSED_UPDATE_TTL_MS = 10 * 60 * 1000;

const isRedeliveredUpdate = (updateId) => {
  const now = Date.now();

  for (const [id, processedAt] of processedUpdateIds) {
    if (now - processedAt > PROCESSED_UPDATE_TTL_MS) {
      processedUpdateIds.delete(id);
    }
  }

  if (processedUpdateIds.has(updateId)) {
    return true;
  }

  processedUpdateIds.set(updateId, now);
  return false;
};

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

  // A redelivered update is acknowledged again, but handled only once
  if (typeof update.update_id === "number" && isRedeliveredUpdate(update.update_id)) {
    return c.json({});
  }

  // Edited messages, channel posts etc. are ignored by messageRouter without a reply
  try {
    await messageRouter.execute(update);
  } catch (error) {
    console.error("Failed to handle update:", error);
  }

  // Always 200, otherwise Telegram redelivers the same update
  return c.json({});
});
