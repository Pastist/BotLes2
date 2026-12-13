const DOG_API_URL = "https://dog.ceo/api";
const REQUEST_TIMEOUT_MS = 5000;

// Popular breeds only; unknown words fall back to a random photo (see FR-2.5).
// Keys are normalized: lower case, "ё" replaced with "е".
const BREED_CODES = new Map([
  ["корги", "corgi"],
  ["хаски", "husky"],
  ["лабрадор", "labrador"],
  ["ретривер", "retriever"],
  ["мопс", "pug"],
  ["бигль", "beagle"],
  ["бульдог", "bulldog"],
  ["пудель", "poodle"],
  ["чихуахуа", "chihuahua"],
  ["такса", "dachshund"],
  ["ротвейлер", "rottweiler"],
  ["боксер", "boxer"],
  ["овчарка", "german"],
  ["немецкая овчарка", "german"],
  ["маламут", "malamute"],
  ["далматин", "dalmatian"],
  ["доберман", "doberman"],
  ["колли", "collie"],
]);

// The image URL carries the breed: https://images.dog.ceo/breeds/<breed>/<file>.jpg
const breedFromUrl = (url) => String(url).match(/\/breeds\/([^/]+)\//)?.[1] ?? "";

export const dogApiClient = {
  baseUrl: DOG_API_URL,

  // Maps a Russian breed name (or a Latin service code) to the service's breed code.
  resolveBreed(text) {
    const normalized = String(text ?? "").trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");

    if (!normalized) {
      return undefined;
    }

    const known = BREED_CODES.get(normalized);

    if (known) {
      return known;
    }

    return /^[a-z]+$/.test(normalized) ? normalized : undefined;
  },

  // Returns { imageUrl, breed }; throws code "BREED_NOT_FOUND" for an unknown breed.
  async getRandomDogPhoto(breed) {
    const path = breed ? `/breed/${encodeURIComponent(breed)}/images/random` : "/breeds/image/random";
    const response = await fetch(`${this.baseUrl}${path}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => null);

    if (response.status === 404 || data?.status === "error") {
      const error = new Error(`Dog CEO does not know the breed: ${data?.message ?? "404"}`);
      error.code = "BREED_NOT_FOUND";
      throw error;
    }

    if (!response.ok || data?.status !== "success" || typeof data.message !== "string") {
      throw new Error(`Dog CEO responded with HTTP ${response.status}`);
    }

    return { imageUrl: data.message, breed: breedFromUrl(data.message) };
  },
};