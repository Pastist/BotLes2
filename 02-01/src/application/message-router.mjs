import { convertCurrencyUseCase } from "./convert-currency-use-case.mjs";
import { startUseCase } from "./start-greeting-use-case.mjs";
import { unrecognizedMessageUseCase } from "./unrecognized-message-use-case.mjs";
import { weatherUseCase } from "./get-weather-use-case.mjs";

const ROUTES = new Map([
  ["/start", startUseCase],
  ["/convert", convertCurrencyUseCase],
  ["/weather", weatherUseCase],
]);

// FR-1.1–FR-1.3: команда определяется по первому слову, регистр и суффикс @имя_бота не важны.
const parseCommand = (text) => {
  const [command = "", ...args] = text.trim().split(/\s+/);
  return {
    command: command.toLowerCase().replace(/@.+$/, ""),
    args: args.join(" "),
  };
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
      userName: message.from?.first_name,
      text,
      args,
    });
  },
};
