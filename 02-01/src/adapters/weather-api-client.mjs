
const CITY_NOT_FOUND_CODE = 1006;

export const weatherApiClient = {
  baseUrl: "https://api.open-meteo.com/v1/forecast",

  // Returns plain weather data; throws an error with code "CITY_NOT_FOUND" when the service finds no location.
  // Error messages never contain the request URL, so the API key does not end up in logs.
  async getCurrentWeather(city) {
    const params = new URLSearchParams({q: city, lang: "ru" });
    const response = await fetch(`${this.baseUrl}/current.json?${params}`);
    const data = await response.json().catch(() => null);

    if (response.status === 400 && data?.error?.code === CITY_NOT_FOUND_CODE) {
      const error = new Error("No matching location found");
      error.code = "CITY_NOT_FOUND";
      throw error;
    }
    if (!response.ok || !data?.location || !data?.current) {
      throw new Error(`Forecast responded with HTTP ${response.status}, error code ${data?.error?.code}`);
    }

    return {
      city: data.location.name,
      country: data.location.country,
      localTime: data.location.localtime,
      description: data.current.condition.text,
      temperatureC: data.current.temp_c,
      feelsLikeC: data.current.feelslike_c,
      windKph: data.current.wind_kph,
      humidity: data.current.humidity,
    };
  },
};
