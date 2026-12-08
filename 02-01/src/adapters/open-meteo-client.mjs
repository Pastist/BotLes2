const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CURRENT_FIELDS =
  "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m";
const REQUEST_TIMEOUT_MS = 5000;

export const openMeteoClient = {
  geocodingUrl: GEOCODING_URL,
  forecastUrl: FORECAST_URL,

  // Шаг 1: название города -> координаты и каноничное название. null — город не найден.
  async findCity(city) {
    const url =
      `${this.geocodingUrl}?name=${encodeURIComponent(city)}` +
      "&count=1&language=ru&format=json";
    const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

    if (!response.ok) {
      throw new Error(`Geocoding responded with HTTP ${response.status}`);
    }

    const data = await response.json();
    const place = data.results?.[0];

    if (!place) {
      return null;
    }

    return {
      name: place.name,
      country: place.country,
      latitude: place.latitude,
      longitude: place.longitude,
    };
  },

  // Шаг 2: координаты -> текущая погода (объект current).
  async getCurrentWeather({ latitude, longitude }) {
    const query = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: CURRENT_FIELDS,
      timezone: "auto",
      wind_speed_unit: "kmh",
    });
    const response = await fetch(`${this.forecastUrl}?${query}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Forecast responded with HTTP ${response.status}`);
    }

    const data = await response.json();

    const current = data.current;
    const requiredFields = [
      "time",
      "temperature_2m",
      "apparent_temperature",
      "weather_code",
      "wind_speed_10m",
      "relative_humidity_2m",
    ];

    if (!current || requiredFields.some((field) => current[field] == null)) {
      throw new Error("Forecast response has no complete current weather");
    }

    return current;
  },
};
