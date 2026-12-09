# Architecture guidelines

These guidelines apply to `02-01` and its future development. It is intentionally a small three-layer architecture, not Clean Architecture.

## Naming

- File names are kebab-case: `telegram-api-client.mjs`, `convert-currency-use-case.mjs`.
- Exported objects stay camelCase (`telegramApiClient`, `convertCurrencyUseCase`) — they are JavaScript identifiers.
- File names follow the scenario: `uc-<scenario>.puml` in `docs/use-cases/user/` → `<camelCaseScenario>UseCase` + `<camelCaseScenario>Presenter`.

## Layers

### presentation/

- `presentation/http-app.mjs` — `telegramHttpApp`: HTTP application; mounts the webhook router under `/telegram` and answers JSON 404 on other paths.
- `presentation/telegram-webhook-router.mjs` — `telegramWebhookRouter`: `POST /telegram/webhook`; checks the secret token, parses JSON, calls `messageRouter.execute(update)` and always answers 200 (NFR-1); a wrong secret gets 401 (NFR-2).
- `presentation/telegram-polling-server.mjs` — `telegramPollingServer`: alternative long-polling lifecycle (`deleteWebhook` + `getUpdates(offset)`), calls `messageRouter.execute(update)` for every update.
- `presentation/convert-currency-presenter.mjs` — `convertCurrencyPresenter`: `converted`, `unknownCurrency`, `ratesUnavailable`, `invalidRequest`.
- `presentation/get-weather-presenter.mjs` — `getWeatherPresenter`: `weather`, `cityMissing`, `cityNotFound`, `weatherUnavailable`.
- `presentation/start-greeting-presenter.mjs` — `startGreetingPresenter`: `greeting`.
- `presentation/unrecognized-message-presenter.mjs` — `unrecognizedMessagePresenter`: `hint`.

### application/

- `application/message-router.mjs` — `messageRouter`: the single routing point (FR-1); determines the command by the first word, ignores updates without a new message (FR-1.4) and maps text arguments to the use case input (`{ firstName }`, `{ amount, from, to }`, `{ city }`).
- `application/start-greeting-use-case.mjs` — `startGreetingUseCase`: `/start` greeting with the profile name.
- `application/convert-currency-use-case.mjs` — `convertCurrencyUseCase`: validates `{ amount, from, to }`, gets the rate and picks the reply.
- `application/get-weather-use-case.mjs` — `getWeatherUseCase`: validates `{ city }`, gets the weather and picks the reply.
- `application/unrecognized-message-use-case.mjs` — `unrecognizedMessageUseCase`: reply for any other message.

### adapters/

- `adapters/telegram-api-client.mjs` — `telegramApiClient`: Telegram HTTP requests (`sendMessage`, `getUpdates`, `deleteWebhook`, `setWebhook`).
- `adapters/cbr-api-client.mjs` — `cbrApiClient`: `XML_daily.asp` → `{ date, rate }` for a currency pair (`getRate(from, to)`); the `UNKNOWN_CURRENCY` error carries the rejected `currency`.
- `adapters/weather-api-client.mjs` — `weatherApiClient`: city geocoding and current weather (`getCurrentWeather(city)`); the WMO code is translated to a Russian description inside the adapter; the `CITY_NOT_FOUND` error marks an unknown city.

`index.mjs` is only the entry point: `pnpm start` (`node --env-file-if-exists=.env src/index.mjs`) starts the webhook HTTP server on port 3002; `pnpm start:polling` (or `BOT_MODE=polling`) starts long polling instead. `pnpm tunnel` (`clo publish http 3002 -n ping-pong-bot`) publishes the local port through cloudpub and prints the public HTTPS URL that must be set as the Telegram webhook.

## Dependencies

- presentation imports `messageRouter`; the webhook router and the polling server are the only entry points into the application layer.
- `messageRouter` imports use cases and calls them with plain data objects.
- use cases import adapters and their own presenter (see Dependency exception).
- `telegramApiClient` and `telegramWebhookRouter` import `../token.mjs` (`src/token.mjs`) for the bot token and the webhook secret; that file only re-exports them from `process.env` and is committed without secrets, so the app has to be started with `--env-file-if-exists=.env` (see `start`/`start:polling`) or with the variables already set in the environment.

Do not introduce dependency inversion, interfaces, dependency injection or separate entity objects.

## Presenters

- One presenter per use case: `<scenario>Presenter` in `presentation/`.
- Methods are named by the business result (`converted`, `unknownCurrency`, `ratesUnavailable`, `invalidRequest`), take plain data and return a string.
- A presenter contains no I/O and no business decisions — only turning simple data into user-visible text copied from the specs.

## Implementation rules

- Use object literals for the architectural objects; do not use classes.
- Keep each object in its corresponding layer file and export it by name.
- Put behavior in the layer responsible for it: Telegram transport in the adapter, message behavior in the use case, routing and process coordination in presentation.
- Extend the existing objects rather than adding architectural layers or abstractions.
- Keep the `.mjs` module format and use explicit relative imports.
- Copy user-visible texts (greeting, format hints, error messages, default reply) verbatim from `docs/specs/*.md`; do not paraphrase them.
- Handle external-service failures inside the use case with a user reply, not a thrown error (NFR-1, NFR-3). `cbrApiClient` reports an unknown currency as an error with `code: "UNKNOWN_CURRENCY"` and `currency`; `weatherApiClient` reports an unknown city as `code: "CITY_NOT_FOUND"`.
- The echo reply and its 5-second delay are removed by FR-1.5; do not reintroduce them.
- Secrets (`TELEGRAM_TOKEN`, `WEBHOOK_SECRET`) live only in `.env` in the project root (or in the process environment on a server); `.env` is not committed (`.gitignore`). `src/token.mjs` is committed and only re-exports them from `process.env` — it must never hold literal values. A missing secret is tolerated at startup, but the webhook route answers 500 until the secret is loaded (fail closed, NFR-2).

## Dependency exception

- `application/` must not import from `presentation/`, with one temporary exception: a use case imports **its own** presenter.
- The exception disappears when presenters become ports (see Planned evolution). Until then the presenter stays free of I/O and business decisions, so the move is mechanical.

## Planned evolution

Compromises we consciously accept now:

- **Use cases know about Telegram.** A use case receives `chatId` and calls `telegramApiClient.sendMessage` itself, so it cannot be reused from a REST endpoint without Telegram.
- **`application → presentation` exception.** Each use case imports its own presenter (see Dependency exception); formatting of user-visible text lives in `presentation/`.
- **Plan.** Declare ports in `application/` (a presenter port and a message-sender port), implement them in the infrastructure layer, and replace `chatId` with a neutral `recipientId`. After that the exception and the Telegram dependency in use cases disappear.

