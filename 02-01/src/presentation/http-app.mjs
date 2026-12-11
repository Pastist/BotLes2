import { Hono } from "hono";
import { telegramWebhookRouter } from "./telegram-webhook-router.mjs";

export const HttpApp = new Hono();

// Liveness probe for Render health checks and keep-alive pingers; exposes no secrets.
HttpApp.get("/health", (c) => c.json({ ok: true }));
HttpApp.route("/telegram", telegramWebhookRouter);
HttpApp.notFound((c) => c.json({ message: "Not Found ☕️", code: "404" }, 404));

