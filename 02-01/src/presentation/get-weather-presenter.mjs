export const getWeatherPresenter = {
  formatHint: "Формат: /weather <город>\nНапример: /weather Минск",

  weather(weather) {
    return [
      `🌤 ${weather.city}, ${weather.country} (${weather.localTime})`,
      `${weather.description}, ${weather.temperatureC}°C (ощущается как ${weather.feelsLikeC}°C)`,
      `Ветер ${weather.windKph} км/ч, влажность ${weather.humidity}%`,
    ].join("\n");
  },

  cityMissing() {
    return `🤔 Не указан город.\n${this.formatHint}`;
  },

  cityNotFound(city) {
    return `❌ Не нашёл город «${city}».\n${this.formatHint}`;
  },

  quotaExceeded() {
    return "⚠️ Сервис погоды ограничил частоту запросов, попробуй через минуту.";
  },

  weatherUnavailable() {
    return "⚠️ Сервис погоды сейчас недоступен, попробуй позже.";
  },
};