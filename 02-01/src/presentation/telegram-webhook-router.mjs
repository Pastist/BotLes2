import {Hono} from "hono";
import {WEBHOOK_SECRET} from "../../token.mjs";
import {startGreetingUseCase} from "../application/start-greeting-use-case.mjs";
import {convertCurrencyUseCase} from "../application/convert-currency-use-case.mjs";
import {getWeatherUseCase} from "../application/get-weather-use-case.mjs";
import {unrecognizedMessageUseCase} from "../application/unrecognized-message-use-case.mjs";
 
// Mounted under /telegram in httpApp, so this route is POST /telegram/webhook
export const telegramWebhookRouter = new Hono();
 
telegramWebhookRouter.post("/webhook", async (c) => {
    if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== WEBHOOK_SECRET) {
        return c.json({message: "Unauthorized"}, 401);
    }
 
    const update = await c.req.json().catch(() => ({}));
 
    // Edited messages, channel posts etc. are ignored without a reply
    if (update.message) {
        try {
            await routeMessage(update.message);
        } catch (error) {
            console.error("Failed to handle update:", error);
        }
    }
 
    // Always 200, otherwise Telegram redelivers the same update
    return c.json({});
});
 
async function routeMessage(message) {
    const chatId = message.chat.id;
    // "  /Convert@MyBot   100  usd eur " → command "/convert", args ["100", "usd", "eur"]
    const [firstWord = "", ...args] = (message.text ?? "").trim().split(/\s+/);
    const command = firstWord.toLowerCase().split("@")[0];
    const argsText = args.join(" ");
 
    switch (command) {
        case "/start":
            return startGreetingUseCase.execute({chatId, firstName: message.from?.first_name});
        case "/convert":
            return convertCurrencyUseCase.execute({chatId, ...parseConvertArgs(args)});
        case "/weather":
            return getWeatherUseCase.execute({chatId, city: argsText});
        default:
            return unrecognizedMessageUseCase.execute({chatId});
    }
}
 
// ["12,5", "usd", "eur"] → {amount: 12.5, from: "usd", to: "eur"}; fields that do not fit the format are left out
function parseConvertArgs(args) {
    if (args.length !== 3) {
        return {};
    }
 
    const [amountText, from, to] = args;
    const amount = /^\d+([.,]\d+)?$/.test(amountText) ? Number(amountText.replace(",", ".")) : undefined;
 
    return {amount, from, to};
}

