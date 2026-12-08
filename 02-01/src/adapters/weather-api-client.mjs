const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CURRENT_FIELDS =
  "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m";
const REQUEST_TIMEOUT_MS = 5000;

// WMO weather code -> описание на русском.
const WMO_DESCRIPTIONS = new Map([
  [0, "Ясно"],
  [1, "Преимущественно ясно"],
  [2, "Переменная облачность"],
  [3, "Пасмурно"],
  [45, "Туман"],
  [48, "Туман с изморозью"],
  [51, "Слабая морось"],
  [53, "Умеренная морось"],
  [55, "Сильная морось"],
  [56, "Слабая ледяная морось"],
  [57, "Сильная ледяная морось"],
  [61, "Слабый дождь"],
  [63, "Умеренный дождь"],
  [65, "Сильный дождь"],
  [66, "Слабый ледяной дождь"],
  [67, "Сильный ледяной дождь"],
  [71, "Слабый снегопад"],
  [73, "Умеренный снегопад"],
  [75, "Сильный снегопад"],
  [77, "Снежные зёрна"],
  [80, "Слабые ливни"],
  [81, "Умеренные ливни"],
  [82, "Сильные ливни"],
  [85, "Слабый снежный ливень"],
  [86, "Сильный снежный ливень"],
  [95, "Гроза"],
  [96, "Гроза со слабым градом"],
  [99, "Гроза с сильным градом"],
]);

export const weatherApiClient = {
  baseUrl: FORECAST_URL,

  // Returns plain weather data; throws an error with code "CITY_NOT_FOUND" when the service finds no location.
  async getCurrentWeather(city) {
    const geocodingQuery = new URLSearchParams({
      name: city,
      count: "1",
      language: "ru",
      format: "json",
    });
    const geocodingResponse = await fetch(`${GEOCODING_URL}?${geocodingQuery}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!geocodingResponse.ok) {
      throw new Error(`Geocoding responded with HTTP ${geocodingResponse.status}`);
    }

    const geocoding = await geocodingResponse.json().catch(() => null);
    const place = geocoding?.results?.[0];

    if (!place) {
      const error = new Error(`No matching location found: ${city}`);
      error.code = "CITY_NOT_FOUND";
      throw error;
    }

    const forecastQuery = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      current: CURRENT_FIELDS,
      timezone: "auto",
      wind_speed_unit: "kmh",
    });
    const forecastResponse = await fetch(`${this.baseUrl}?${forecastQuery}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!forecastResponse.ok) {
      throw new Error(`Forecast responded with HTTP ${forecastResponse.status}`);
    }

    const forecast = await forecastResponse.json().catch(() => null);
    const current = forecast?.current;

    if (!current) {
      throw new Error(
        `Forecast responded with HTTP ${forecastResponse.status} but without current weather`,
      );
    }

    return {
      city: place.name,
      country: place.country,
      localTime: String(current.time ?? "").replace("T", " "),
      description: WMO_DESCRIPTIONS.get(current.weather_code) ?? "Неизвестно",
      temperatureC: current.temperature_2m,
      feelsLikeC: current.apparent_temperature,
      windKph: current.wind_speed_10m,
      humidity: current.relative_humidity_2m,
    };
  },
};

