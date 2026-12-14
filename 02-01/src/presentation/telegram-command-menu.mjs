// Commands for the Telegram menu button and "/" autocomplete (webhook and polling).
export const telegramCommandMenu = [
  { command: "start", description: "Приветствие и список команд" },
  { command: "convert", description: "Конвертация валют" },
  { command: "weather", description: "Погода сейчас в городе" },
  { command: "joke", description: "Шутка из JokeAPI" },
  { command: "dog", description: "Фото собаки" },
];

export const startGreetingPresenter = {
  greeting(firstName) {
    const hello = firstName ? `👋 Привет, ${firstName}!` : "👋 Привет!";

    return [
      `${hello} Я умею конвертировать валюты, показывать погоду, шутить и присылать фото собак.`,
      "Попробуй, например:",
      "/convert 100 USD EUR",
      "/weather Минск",
      "/joke programming",
      "/dog",
    ].join("\n");
  },
};
