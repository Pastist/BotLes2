import { weatherApiClient } from "../adapters/weather-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { getWeatherPresenter } from "../presentation/get-weather-presenter.mjs";


export const getWeatherUseCase = {
  async execute({ chatId, city }) {
    if (!city) {
      await telegramApiClient.sendMessage(chatId, getWeatherPresenter.cityMissing());
      return;
    }

    let text;
    try {
      const weather = await weatherApiClient.getCurrentWeather(city);
      text = getWeatherPresenter.weather(weather);
    } catch (error) {
      if (error.code === "CITY_NOT_FOUND") {
        text = getWeatherPresenter.cityNotFound(city);
      } else if (error.code === "WEATHER_QUOTA") {
        text = getWeatherPresenter.quotaExceeded();
      } else {
        console.error("getWeatherUseCase: weather request failed:", error.message);
        text = getWeatherPresenter.weatherUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },
};
