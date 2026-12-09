import { config } from "../config.mjs";

export const telegramApiClient = {
  baseUrl: `https://api.telegram.org/bot${config.TELEGRAM_TOKEN}`,

  async sendMessage(chatId, text) {
    try {
      const response = await fetch(`${this.baseUrl}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      });

      if (!response.ok) {
        console.error(`sendMessage failed: HTTP ${response.status}`);
      }
    } catch (error) {
      console.error("sendMessage failed:", error.message);
    }
  },

  async setWebhook(url) {
    const response = await fetch(`${this.baseUrl}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, secret_token: config.WEBHOOK_SECRET }),
    });

    // Check HTTP status before parsing the Bot API response.
    if (!response.ok) {
      throw new Error(`Telegram setWebhook failed with HTTP ${response.status}`);
    }

    const result = await response.json();
    // Telegram can return HTTP 200 with an API-level error in `ok`.
    if (!result.ok) {
      throw new Error(`Telegram rejected setWebhook: ${result.description || "unknown error"}`);
    }

    return result;
  },
};
