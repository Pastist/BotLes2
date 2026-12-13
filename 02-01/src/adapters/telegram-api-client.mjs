import { config } from "../config.mjs";

// A hung Bot API request must not stall the webhook handler or the polling loop.
const REQUEST_TIMEOUT_MS = 5000;

export const telegramApiClient = {
  baseUrl: `https://api.telegram.org/bot${config.TELEGRAM_TOKEN}`,

  async getUpdates(offset, timeoutSec = 25) {
    try {
      const response = await fetch(
        `${this.baseUrl}/getUpdates?offset=${offset}&timeout=${timeoutSec}`,
        // Long polling itself waits timeoutSec, so the request timeout must be larger.
        { signal: AbortSignal.timeout((timeoutSec + 5) * 1000) },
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
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        console.error(`sendMessage failed: HTTP ${response.status}`);
      }
    } catch (error) {
      console.error("sendMessage failed:", error.message);
    }
  },

  // Sends a photo by URL with a caption; throws so the use case can reply with a hint.
  async sendPhoto(chatId, photoUrl, caption) {
    const response = await fetch(`${this.baseUrl}/sendPhoto`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, photo: photoUrl, caption }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const result = await response.json().catch(() => null);
    // Telegram can return HTTP 200 with an API-level error in `ok`.
    if (!response.ok || !result?.ok) {
      throw new Error(`Telegram sendPhoto failed: ${result?.description || `HTTP ${response.status}`}`);
    }

    return result;
  },

  async deleteWebhook() {
    const response = await fetch(`${this.baseUrl}/deleteWebhook`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return response.json();
  },

  // Registers the command list for the Telegram menu button and "/" autocomplete.
  async setMyCommands(commands) {
    const response = await fetch(`${this.baseUrl}/setMyCommands`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commands }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const result = await response.json();
    // Telegram can return HTTP 200 with an API-level error in `ok`.
    if (!response.ok || !result.ok) {
      throw new Error(`Telegram setMyCommands failed: ${result.description || `HTTP ${response.status}`}`);
    }

    return result;
  },

  async setWebhook(url) {
    const response = await fetch(`${this.baseUrl}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, secret_token: config.WEBHOOK_SECRET }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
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
