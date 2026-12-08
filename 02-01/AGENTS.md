# Architecture guidelines

These guidelines apply to `02-01` and its future development. It is intentionally a small three-layer architecture, not Clean Architecture.

## Naming

- File names are kebab-case: `telegram-api-client.mjs`, `convert-currency-use-case.mjs`.
- Exported objects stay camelCase (`telegramApiClient`, `convertCurrencyUseCase`) — they are JavaScript identifiers.

## Layers

Keep the architectural objects in their respective files:

- `presentation/telegram-http-app.mjs` — `telegramHttpApp`: HTTP application, mounts the webhook router under `/telegram` and answers JSON 404 elsewhere.
- `presentation/telegram-webhook-router.mjs` — `telegramWebhookRouter`: `POST /telegram/webhook`, secret-token check, delegation to `messageRouter`; always answers 200 (NFR-1).
- `presentation/telegram-polling-server.mjs` — `telegramPollingServer`: alternative long-polling lifecycle, update offset, delegation to `messageRouter`.
- `application/message-router.mjs` — `messageRouter`: routes the first word of the message text to a use case (FR-1) and ignores updates without a new message (FR-1.4).
- `application/start-use-case.mjs` — `startUseCase`: `/start` greeting with the profile name.
- `application/convert-currency-use-case.mjs` — `convertCurrencyUseCase`: `/convert`, cross-rate through RUB by CBR rates.
- `application/weather-use-case.mjs` — `weatherUseCase`: `/weather`, city text and WMO code description.
- `application/unrecognized-message-use-case.mjs` — `unrecognizedMessageUseCase`: reply for any other message.
- `adapters/telegram-api-client.mjs` — `telegramApiClient`: Telegram HTTP requests (`sendMessage`, `getUpdates`, `deleteWebhook`, `setWebhook`).
- `adapters/cbr-rates-client.mjs` — `cbrRatesClient`: `XML_daily.asp` → pair rate and rate date (`getRate(from, to)`).
- `adapters/open-meteo-client.mjs` — `openMeteoClient`: city geocoding and current weather.

`index.mjs` is only the entry point: `node src/index.mjs` starts the webhook HTTP server on port 3002; `node src/index.mjs polling` (or `BOT_MODE=polling`) starts long polling instead.

The dependencies are concrete and direct: presentation imports `messageRouter`, use cases import adapters, `telegramApiClient` imports `../../token.mjs`. Do not introduce dependency inversion, interfaces, dependency injection, or separate entity objects.

## Implementation rules

- Use object literals for the architectural objects; do not use classes.
- Keep each object in its corresponding layer file and export it by name.
- Put behavior in the layer responsible for it: Telegram transport in the adapter, message behavior in the use case, routing and process coordination in presentation.
- Extend the existing objects rather than adding architectural layers or abstractions.
- Keep the `.mjs` module format and use explicit relative imports.
- Copy user-visible texts (greeting, format hints, error messages, default reply) verbatim from `docs/specs/*.md`; do not paraphrase them.
- Handle external-service failures inside the use case with a user reply, not a thrown error (NFR-1, NFR-3). `cbrRatesClient` reports an unknown currency as an error with `code: "UNKNOWN_CURRENCY"` and `currency`.
- The echo reply and its 5-second delay are removed by FR-1.5; do not reintroduce them.
- Secrets (`TELEGRAM_TOKEN`, `WEBHOOK_SECRET`) live only in `token.mjs` in the project root; the file is not committed (`.gitignore`).

