# Architecture guidelines

These guidelines apply to `02-01` and its future development. It is intentionally a small three-layer architecture, not Clean Architecture.

## Naming

- File names are kebab-case: `telegram-api-client.mjs`, `convert-currency-use-case.mjs`.
- Exported objects stay camelCase (`telegramApiClient`, `convertCurrencyUseCase`) — they are JavaScript identifiers.
- File names follow the scenario: `uc-<scenario>.puml` in `docs/use-cases/user/` → `<camelCaseScenario>UseCase` + `<camelCaseScenario>Presenter`.

## Layers

### presentation/

- `presentation/http-app.mjs` — `HttpApp`: HTTP application; answers `GET /health` with `{ ok: true }` (liveness probe for Render and keep-alive pingers, no secrets), mounts the webhook router under `/telegram` and answers JSON 404 on other paths.
- `presentation/telegram-webhook-router.mjs` — `telegramWebhookRouter`: `POST /telegram/webhook`; checks the secret token, parses JSON, acknowledges without handling an `update_id` already seen in the last 10 minutes (Telegram redelivers an update when an earlier attempt times out), calls `messageRouter.execute(update)` and always answers 200 (NFR-1); a wrong secret gets 401 (NFR-2).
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

- `adapters/telegram-api-client.mjs` — `telegramApiClient`: Telegram HTTP requests (`sendMessage`, `setWebhook`, `getUpdates`, `deleteWebhook`; `setWebhook` throws on HTTP or Bot API errors).
- `adapters/cbr-api-client.mjs` — `cbrApiClient`: `XML_daily.asp` → `{ date, rate }` for a currency pair (`getRate(from, to)`); the `UNKNOWN_CURRENCY` error carries the rejected `currency`.
- `adapters/weather-api-client.mjs` — `weatherApiClient`: city geocoding and current weather (`getCurrentWeather(city)`); the WMO code is translated to a Russian description inside the adapter; the `CITY_NOT_FOUND` error marks an unknown city.

`index.mjs` is the webhook entry point: `pnpm start` loads `.env.dev`, starts the HTTP server on `PORT` (default 3002) and registers `${PUBLIC_URL}/telegram/webhook` with Telegram; a failed `setWebhook` is only logged and the listener keeps serving, because Telegram retries undelivered updates and the next boot re-registers the webhook (on Render the start command is `node src/index.mjs`: there are no `.env` files there and the variables come from the service environment). `pnpm dev` (`src/polling.mjs`) is the development entry point: it calls `deleteWebhook`, then loops over `getUpdates` and passes every update to `messageRouter`; it needs only `TELEGRAM_TOKEN`, and the two delivery modes are mutually exclusive. `pnpm tunnel` (`clo run`) starts the cloudpub agent for the already registered HTTP service; its public HTTPS URL has to match `PUBLIC_URL`.

## Dependencies

- presentation imports `messageRouter`; the webhook router (production) and `src/polling.mjs` (development) are the entry points into the application layer.
- `messageRouter` imports use cases and calls them with plain data objects.
- use cases import adapters and their own presenter (see Dependency exception).
- `telegramApiClient`, `telegramWebhookRouter`, `index.mjs` and `polling.mjs` import the single `config` object from `config.mjs` and read the properties they need. The object is populated from environment variables; `pnpm start` and `pnpm dev` load `.env.dev`, `pnpm start:prod` and `pnpm poll:prod` load `.env.prod` (see Environments), or the variables can be provided by the process environment.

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
- Secrets (`TELEGRAM_TOKEN`, `WEBHOOK_SECRET`) are supplied through `.env.dev` / `.env.prod` or the process environment; env files are not committed (`.gitignore`). `src/config.mjs` exports one `config` object populated from `process.env` and must never contain literal secrets. `config.validate()` checks the required values and ensures `PUBLIC_URL` is a valid HTTPS base URL before the server starts; the polling entry calls it with `{ requirePublicUrl: false }`, because long polling needs only `TELEGRAM_TOKEN`. The webhook route also answers 500 if reached without a secret (fail closed, NFR-2).

## Dependency exception

- `application/` must not import from `presentation/`, with one temporary exception: a use case imports **its own** presenter.
- The exception disappears when presenters become ports (see Planned evolution). Until then the presenter stays free of I/O and business decisions, so the move is mechanical.

## Environments (dev and prod bots)

- Two bots with different tokens: a development bot and a production bot. Their updates and webhooks are independent, so a local run of one never steals updates from the other.
- `.env.dev` (development bot): `pnpm dev` runs long polling locally and needs only `TELEGRAM_TOKEN`; `pnpm start` serves the webhook locally with the tunnel `PUBLIC_URL` and its `WEBHOOK_SECRET`.
- `.env.prod` (production bot): `PUBLIC_URL` is the Render service URL, so `pnpm start:prod` is a local smoke test that leaves the Render webhook in place. **Never** run `pnpm poll:prod`, and never run `pnpm start:prod` with a tunnel `PUBLIC_URL`, while the Render service is live: polling calls `deleteWebhook`, and a tunnel URL moves the deliveries to the local machine, silencing the bot.
- Render reads the same values from the service environment (Dashboard -> Environment), not from these files.
- Every entry point prints `Bot environment: <BOT_ENV>` from `config.BOT_ENV`, so the loaded file is visible in the console.

## Planned evolution

Compromises we consciously accept now:

- **Use cases know about Telegram.** A use case receives `chatId` and calls `telegramApiClient.sendMessage` itself, so it cannot be reused from a REST endpoint without Telegram.
- **`application → presentation` exception.** Each use case imports its own presenter (see Dependency exception); formatting of user-visible text lives in `presentation/`.
- **Plan.** Declare ports in `application/` (a presenter port and a message-sender port), implement them in the infrastructure layer, and replace `chatId` with a neutral `recipientId`. After that the exception and the Telegram dependency in use cases disappear.

