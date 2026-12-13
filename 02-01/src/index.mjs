import { existsSync } from "node:fs";
import { serve } from "@hono/node-server";
import { HttpApp } from "./presentation/http-app.mjs";
import { telegramApiClient } from "./adapters/telegram-api-client.mjs";
import { config } from "./config.mjs";

const secretFilePath = "/etc/secrets/.env";

try {
  config.validate();
} catch (error) {
  // Render shows only this line when the deploy dies before the listener starts,
  // so it must say which value is missing instead of a stack trace.
  console.error("Startup failed:", error.message);
  process.exit(1);
}

// Local runs default to dev; Render defaults to prod (see AGENTS.md).
console.log(`Bot environment: ${config.BOT_ENV ?? "unknown"}`);
// Render Secret Files exist only at runtime and only when one was uploaded, so the log
// states what the container actually sees before the first Telegram call.
console.log(
  `Secret file ${secretFilePath}: ${existsSync(secretFilePath) ? "found" : "not found"}`,
);
// Sources only: the secret values themselves never reach the logs.
console.log(`PUBLIC_URL: ${config.PUBLIC_URL} (from ${config.PUBLIC_URL_SOURCE})`);
console.log(`WEBHOOK_SECRET: ${config.WEBHOOK_SECRET_SOURCE}`);

const port = Number(process.env.PORT || 3002);
const webhookUrl = `${config.PUBLIC_URL}/telegram/webhook`;

// Commands for the Telegram menu button and "/" autocomplete.
const BOT_COMMANDS = [
  { command: "start", description: "Приветствие и список команд" },
  { command: "convert", description: "Конвертация валют" },
  { command: "weather", description: "Погода сейчас в городе" },
  { command: "joke", description: "Шутка из JokeAPI" },
  { command: "dog", description: "Фото собаки" },
];

// Render routes public traffic only to 0.0.0.0; an explicit hostname keeps the bind predictable.
serve({ fetch: HttpApp.fetch, port, hostname: "0.0.0.0" }, async (info) => {
  console.log(`Server is listening on http://localhost:${info.port}`);
  // Printed before the call so a wrong PUBLIC_URL (e.g. a tunnel URL in production) is visible in the logs.
  console.log("Registering webhook:", webhookUrl);

  try {
    const result = await telegramApiClient.setWebhook(webhookUrl);
    console.log("setWebhook:", result);
  } catch (error) {
    // Keep the listener up: Telegram retries undelivered updates, and the next boot
    // re-registers the webhook instead of leaving the service in a restart loop.
    console.error("setWebhook failed; keeping the server up:", error.message);
  }

  // The menu is not critical for replies: log the failure and keep the old menu.
  try {
    console.log("setMyCommands:", await telegramApiClient.setMyCommands(BOT_COMMANDS));
  } catch (error) {
    console.error("setMyCommands failed; keeping the current menu:", error.message);
  }
});

