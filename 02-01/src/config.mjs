import { createHash } from "node:crypto";

// Пустое или пробельное значение считаем отсутствующим: и Render, и .env-файлы
// легко дают "" вместо null.
const readEnv = (key) => {
  const value = process.env[key];
  return typeof value === "string" ? value.trim() : "";
};

// Render сам отдаёт публичный адрес сервиса (https://<service>.onrender.com),
// поэтому PUBLIC_URL нужен только чтобы его переопределить.
const publicUrl = readEnv("PUBLIC_URL") || readEnv("RENDER_EXTERNAL_URL");

// Токен бота: без него не работают ни webhook, ни long polling.
const telegramToken = readEnv("TELEGRAM_TOKEN");

// Отдельная переменная для секрета не обязательна: стабильное значение выводится
// из токена. Хеш укладывается в ограничение Telegram на secret_token
// (A-Za-z0-9_-, до 256 символов), поэтому проверка заголовка остаётся строгой (NFR-2).
const derivedWebhookSecret = telegramToken
  ? createHash("sha256").update(telegramToken).digest("hex").slice(0, 32)
  : "";

export const config = {
  // Метка окружения (dev или prod) — только для логов, в validate не участвует.
  // Render всегда выставляет RENDER=true, поэтому лог остаётся осмысленным и без BOT_ENV.
  BOT_ENV: readEnv("BOT_ENV") || (readEnv("RENDER") ? "prod" : "dev"),
  // Токен бота для запросов к Telegram Bot API.
  TELEGRAM_TOKEN: telegramToken,
  // API key for WeatherAPI.com.
  WEATHER_API_KEY: readEnv("WEATHER_API_KEY"),
  // API key for DeepSeek: translates /joke to Russian; optional, without it jokes stay in English.
  DEEPSEEK_API_KEY: readEnv("DEEPSEEK_API_KEY"),
  // Секрет для проверки заголовка X-Telegram-Bot-Api-Secret-Token.
  WEBHOOK_SECRET: readEnv("WEBHOOK_SECRET") || derivedWebhookSecret,
  // Публичный HTTPS URL без завершающего слэша; /telegram/webhook добавляется в index.mjs.
  PUBLIC_URL: publicUrl,

  // Откуда взялись значения — только для логов на старте, сами значения не раскрываются.
  PUBLIC_URL_SOURCE: readEnv("PUBLIC_URL")
    ? "PUBLIC_URL"
    : publicUrl
      ? "RENDER_EXTERNAL_URL"
      : "none",
  WEBHOOK_SECRET_SOURCE: readEnv("WEBHOOK_SECRET")
    ? "WEBHOOK_SECRET"
    : derivedWebhookSecret
      ? "derived from TELEGRAM_TOKEN"
      : "none",

  validate({ requirePublicUrl = true } = {}) {
    const requiredKeys = requirePublicUrl
      ? ["TELEGRAM_TOKEN", "PUBLIC_URL"]
      : ["TELEGRAM_TOKEN"];
    const missing = requiredKeys.filter((key) => !config[key]);

    if (missing.length > 0) {
      // PUBLIC_URL не требуется на Render: там его заменяет RENDER_EXTERNAL_URL.
      const hint = missing.includes("PUBLIC_URL")
        ? " (PUBLIC_URL is optional on Render: RENDER_EXTERNAL_URL is used automatically)"
        : "";
      throw new Error(
        `Missing config values (check environment variables, see .env.example): ${missing.join(", ")}${hint}`,
      );
    }

    // Long polling needs only the bot token; the webhook URL checks below are webhook-only.
    if (!requirePublicUrl) {
      return;
    }

    let parsedPublicUrl;
    try {
      parsedPublicUrl = new URL(config.PUBLIC_URL);
    } catch {
      throw new Error("PUBLIC_URL must be a valid HTTPS URL");
    }

    if (parsedPublicUrl.protocol !== "https:") {
      throw new Error("PUBLIC_URL must use HTTPS");
    }

    if (config.PUBLIC_URL.endsWith("/")) {
      throw new Error("PUBLIC_URL must not end with a slash");
    }

    if (parsedPublicUrl.search || parsedPublicUrl.hash) {
      throw new Error("PUBLIC_URL must not include a query string or fragment");
    }
  },
};