import { Hono } from "hono";
import { telegramWebhookRouter } from "./telegramWebhookRouter.mjs";

export const HttpApp = new Hono();

HttpApp.route("/telegram", telegramWebhookRouter);
HttpApp.notFound((c) => c.json({ message: "Not Found ☕️", code: "404" }, 404));
