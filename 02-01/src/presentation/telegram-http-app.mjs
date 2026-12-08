import { Hono } from "hono";
import { telegramWebhookRouter } from "./telegram-webhook-router.mjs";

export const telegramHttpApp = new Hono();

telegramHttpApp.route("/telegram", telegramWebhookRouter);
telegramHttpApp.notFound((c) => c.json({ message: "Not Found ☕️", code: "404" }, 404));

