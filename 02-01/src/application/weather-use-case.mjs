import { openMeteoClient } from "../adapters/open-meteo-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";

const FORMAT_HINT = "Формат: /weather <город>\nНапример: /weather Минск";

// WMO weather code -> описание на русском (FR-2, 02-weather).
const WEATHER_DESCRIPTIONS = new Map([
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

const describeWeather = (code) => WEATHER_DESCRIPTIONS.get(code) ?? "Неизвестно";

export const weatherUseCase = {
  // FR-2 (02-weather): город — весь текст после команды; погода через open-meteo.
  async execute({ chatId, args }) {
    const city = args.trim();

    if (!city) {
      await telegramApiClient.sendMessage(chatId, `🤔 Не указан город.\n${FORMAT_HINT}`);
      return;
    }

    let place;
    let current;

    try {
      place = await openMeteoClient.findCity(city);

      if (!place) {
        await telegramApiClient.sendMessage(
          chatId,
          `❌ Не нашёл город «${city}».\n${FORMAT_HINT}`,
        );
        return;
      }

      current = await openMeteoClient.getCurrentWeather(place);
    } catch (error) {
      console.error("openMeteoClient failed:", error.message);
      await telegramApiClient.sendMessage(
        chatId,
        "⚠️ Сервис погоды сейчас недоступен, попробуй позже.",
      );
      return;
    }

    const placeText = place.country ? `${place.name}, ${place.country}` : place.name;
    const localTime = String(current.time ?? "").replace("T", " ");

    await telegramApiClient.sendMessage(
      chatId,
      `🌤 ${placeText} (${localTime})\n` +
        `${describeWeather(current.weather_code)}, ${current.temperature_2m}°C ` +
        `(ощущается как ${current.apparent_temperature}°C)\n` +
        `Ветер ${current.wind_speed_10m} км/ч, влажность ${current.relative_humidity_2m}%`,
    );
  },
};
