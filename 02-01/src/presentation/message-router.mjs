import { convertCurrencyUseCase } from "../application/convert-currency-use-case.mjs";
import { startGreetingUseCase } from "../application/start-greeting-use-case.mjs";
import { unrecognizedMessageUseCase } from "../application/unrecognized-message-use-case.mjs";
import { getWeatherUseCase } from "../application/get-weather-use-case.mjs";
import { getJokeUseCase } from "../application/get-joke-use-case.mjs";
import { getDogUseCase } from "../application/get-dog-use-case.mjs";

const ROUTES = new Map([
  ["/start", startGreetingUseCase],
  ["/convert", convertCurrencyUseCase],
  ["/weather", getWeatherUseCase],
  ["/joke", getJokeUseCase],
  ["/dog", getDogUseCase],
]);

// FR-1.1–FR-1.3: команда определяется по первому слову, регистр и суффикс @имя_бота не важны.
const parseCommand = (text) => {
  const [command = "", ...args] = text.trim().split(/\s+/);
  return {
    command: command.toLowerCase().replace(/@.+$/, ""),
    args: args.join(" "),
  };
};

// Приводит текст команды к тем же полям, что передаёт webhook-роутер.
const parsePayload = (command, args) => {
  if (command === "/weather") {
    return { city: args };
  }

  if (command === "/convert") {
    // FR-3.4: the words after the amount hold both currencies, including compound names.
    const [amountText = "", ...words] = args.split(" ").filter(Boolean);
    const amount = /^\d+([.,]\d+)?$/.test(amountText)
      ? Number(amountText.replace(",", "."))
      : undefined;

    return { amount, words };
  }

  if (command === "/joke") {
    // FR-2.1/FR-2.5: the topic is the first word; extraWords counts the rest for the format hint.
    const words = args.split(" ").filter(Boolean);
    return { category: words[0], extraWords: Math.max(words.length - 1, 0) };
  }

  if (command === "/dog") {
    return { breed: args };
  }

  return {};
};

export const messageRouter = {
  // FR-1.4: обновления без нового сообщения игнорируются без ответа.
  async execute(update) {
    const message = update?.message;

    if (!message) {
      return;
    }

    const text = typeof message.text === "string" ? message.text : "";
    const { command, args } = parseCommand(text);
    const useCase = ROUTES.get(command) ?? unrecognizedMessageUseCase;

    await useCase.execute({
      chatId: message.chat?.id,
      firstName: message.from?.first_name,
      ...parsePayload(command, args),
    });
  },
};

