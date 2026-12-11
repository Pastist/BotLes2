export const config = {
  // Метка окружения (dev или prod) — только для логов, в validate не участвует.
  BOT_ENV: process.env.BOT_ENV,
  // Токен бота для запросов к Telegram Bot API.
  TELEGRAM_TOKEN: process.env.TELEGRAM_TOKEN,
  // Секрет для проверки заголовка X-Telegram-Bot-Api-Secret-Token.
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET,
  // Публичный HTTPS URL без завершающего слэша; /telegram/webhook добавляется в index.mjs.
  PUBLIC_URL: process.env.PUBLIC_URL,

  validate({ requirePublicUrl = true } = {}) {
    const requiredKeys = requirePublicUrl
      ? ["TELEGRAM_TOKEN", "WEBHOOK_SECRET", "PUBLIC_URL"]
      : ["TELEGRAM_TOKEN"];
    const missing = requiredKeys.filter(
      (key) => typeof config[key] !== "string" || !config[key].trim(),
    );

    if (missing.length > 0) {
      throw new Error(
        `Missing config values (check environment variables, see .env.example): ${missing.join(", ")}`,
      );
    }

    // Long polling needs only the bot token; the webhook URL checks below are webhook-only.
    if (!requirePublicUrl) {
      return;
    }

    let publicUrl;
    try {
      publicUrl = new URL(config.PUBLIC_URL);
    } catch {
      throw new Error("PUBLIC_URL must be a valid HTTPS URL");
    }

    if (publicUrl.protocol !== "https:") {
      throw new Error("PUBLIC_URL must use HTTPS");
    }

    if (config.PUBLIC_URL.endsWith("/")) {
      throw new Error("PUBLIC_URL must not end with a slash");
    }

    if (publicUrl.search || publicUrl.hash) {
      throw new Error("PUBLIC_URL must not include a query string or fragment");
    }
  },
};