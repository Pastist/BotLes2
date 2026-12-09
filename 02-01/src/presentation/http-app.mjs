import { Hono } from "hono";
import { telegramWebhookRouter } from "./telegram-webhook-router.mjs";

export const HttpApp = new Hono();

HttpApp.route("/telegram", telegramWebhookRouter);
HttpApp.notFound((c) => c.json({ message: "Not Found ☕️", code: "404" }, 404));

