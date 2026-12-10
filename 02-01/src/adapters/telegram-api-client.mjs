import { config } from "../config.mjs";

export const telegramApiClient = {
  baseUrl: `https://api.telegram.org/bot${config.TELEGRAM_TOKEN}`,

  async getUpdates(offset, timeoutSec = 25) {
    try {
      const response = await fetch(
        `${this.baseUrl}/getUpdates?offset=${offset}&timeout=${timeoutSec}`,
      );
      const data = await response.json();
      return data.ok ? data.result : [];
    } catch (error) {
      console.error("getUpdates failed:", error.message);
      return [];
    }
  },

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

  async deleteWebhook() {
    const response = await fetch(`${this.baseUrl}/deleteWebhook`);
    return response.json();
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
