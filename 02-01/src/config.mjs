export const config = {
  // Токен бота для запросов к Telegram Bot API.
  TELEGRAM_TOKEN: process.env.TELEGRAM_TOKEN,
  // Секрет для проверки заголовка X-Telegram-Bot-Api-Secret-Token.
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET,
  // Публичный HTTPS URL без завершающего слэша; /telegram/webhook добавляется в index.mjs.
  PUBLIC_URL: process.env.PUBLIC_URL,
};
const missing = Object.entries(config)
  .filter(([, value]) => !value?.trim())
  .map(([key]) => key);
if (missing.length > 0) {
  throw new Error(`Missing config values (check environment variables, see .env.example): ${missing.join(", ")}`);
}