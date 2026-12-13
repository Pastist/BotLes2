const JOKE_API_URL = "https://v2.jokeapi.dev/joke/";
const REQUEST_TIMEOUT_MS = 5000;
const ANY_CATEGORY = "Any";

export const jokeApiClient = {
  baseUrl: JOKE_API_URL,

  // Returns { type: "single", text } or { type: "twopart", setup, delivery }.
  async getJoke(category) {
    const path = category ? encodeURIComponent(category) : ANY_CATEGORY;
    const response = await fetch(`${this.baseUrl}${path}?safe-mode`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => null);

    // The service reports an unknown category and "no safe jokes" the same way.
    if (data?.error) {
      const error = new Error(`JokeAPI returned an error: ${data.message ?? "unknown"}`);
      error.code = "CATEGORY_NOT_FOUND";
      throw error;
    }

    if (!response.ok) {
      throw new Error(`JokeAPI responded with HTTP ${response.status}`);
    }

    if (data?.type === "single" && typeof data.joke === "string") {
      return { type: "single", text: data.joke };
    }

    if (data?.type === "twopart" && data.setup && data.delivery) {
      return { type: "twopart", setup: data.setup, delivery: data.delivery };
    }

    throw new Error("JokeAPI returned an unexpected response");
  },
};