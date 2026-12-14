const DOG_API_URL = "https://dog.ceo/api";
// Dog CEO occasionally answers slower than five seconds, and a photo is downloaded here as well.
const REQUEST_TIMEOUT_MS = 15000;

// The image URL carries the breed: https://images.dog.ceo/breeds/<breed>/<file>.jpg
const breedFromUrl = (url) => String(url).match(/\/breeds\/([^/]+)\//)?.[1] ?? "";

// One retry hides a transient network or timeout failure; HTTP errors are answered, not thrown.
const requestWithRetry = async (url) => {
  const attempt = () => fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

  try {
    return await attempt();
  } catch {
    return attempt();
  }
};

export const dogApiClient = {
  baseUrl: DOG_API_URL,

  // Returns { imageUrl, breed }; throws code "BREED_NOT_FOUND" for an unknown breed.
  // breedPath is the Dog CEO path from getDogPresenter.breedPath: "corgi" or "terrier/yorkshire".
  async getRandomDogPhoto(breedPath) {
    const path = breedPath
      ? `/breed/${breedPath.split("/").map(encodeURIComponent).join("/")}/images/random`
      : "/breeds/image/random";
    const response = await requestWithRetry(`${this.baseUrl}${path}`);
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

  // Downloads the image here so Telegram receives a ready file instead of fetching the URL (NFR-3).
  async downloadPhoto(imageUrl) {
    const response = await requestWithRetry(imageUrl);

    if (!response.ok) {
      throw new Error(`Photo download failed with HTTP ${response.status}`);
    }

    return {
      bytes: Buffer.from(await response.arrayBuffer()),
      contentType: response.headers.get("content-type") || "image/jpeg",
    };
  },
};
