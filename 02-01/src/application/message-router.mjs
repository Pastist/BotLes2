import { convertCurrencyUseCase } from "./convert-currency-use-case.mjs";
import { startGreetingUseCase } from "./start-greeting-use-case.mjs";
import { unrecognizedMessageUseCase } from "./unrecognized-message-use-case.mjs";
import { getWeatherUseCase } from "./get-weather-use-case.mjs";

const ROUTES = new Map([
  ["/start", startGreetingUseCase],
  ["/convert", convertCurrencyUseCase],
  ["/weather", getWeatherUseCase],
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
    const [amountText = "", from = "", to = "", ...extra] = args.split(" ").filter(Boolean);

    if (extra.length > 0) {
      return {};
    }

    const amount = /^\d+([.,]\d+)?$/.test(amountText)
      ? Number(amountText.replace(",", "."))
      : undefined;

    return { amount, from, to };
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

