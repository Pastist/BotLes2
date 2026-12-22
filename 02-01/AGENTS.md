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
- `presentation/message-router.mjs` — `messageRouter`: the single routing point (FR-1); parses the command by the first word, ignores updates without a new message (FR-1.4) and maps text arguments to the use case input (`{ firstName }`, `{ amount, words }`, `{ city }`, `{ category, extraWords }`, `{ breed }`), then calls the matching use case from `application/`.
- `presentation/convert-currency-presenter.mjs` — `convertCurrencyPresenter`: `converted`, `unknownCurrency`, `ratesUnavailable`, `invalidRequest`.
- `presentation/get-weather-presenter.mjs` — `getWeatherPresenter`: `weather`, `cityMissing`, `cityNotFound`, `quotaExceeded`, `weatherUnavailable`.
- `presentation/get-joke-presenter.mjs` — `getJokePresenter`: `joke`, `noJokes`, `noJokesByWord`, `invalidRequest`, `jokesUnavailable`.
- `presentation/get-dog-presenter.mjs` — `getDogPresenter`: `dogPhoto`, `dogUnavailable`, `sendPhotoFailed`.
- `presentation/telegram-command-menu.mjs` — `telegramCommandMenu`: the shared Telegram command list used by webhook and polling startup; the file also hosts `startGreetingPresenter` (`greeting`). `/start` is intentionally not in the menu: Telegram sends it from the Start button on first entry, and `messageRouter` still routes it.
- `presentation/unrecognized-message-presenter.mjs` — `unrecognizedMessagePresenter`: `hint`.

### application/

- `application/start-greeting-use-case.mjs` — `startGreetingUseCase`: `/start` greeting with the profile name.
- `application/convert-currency-use-case.mjs` — `convertCurrencyUseCase`: validates `{ amount, words }` — splits the words into two currency codes through `cbrApiClient.resolveCurrency` (by «в» when present, otherwise by the first split where both sides resolve; Russian names, 3+ letter abbreviations and compound names are supported), gets the rate and picks the reply.
- `application/get-weather-use-case.mjs` — `getWeatherUseCase`: validates `{ city }`, gets the weather and picks the reply.
- `application/get-joke-use-case.mjs` — `getJokeUseCase`: validates `{ category, extraWords }` (any extra word is a wrong format), treats a first word that is not a service category as a search word (non-Latin words are translated to English through DeepSeek, cached; skipped without a key), gets the joke, translates it to Russian (cached; skipped without a key) and picks the reply.
- `application/get-dog-use-case.mjs` — `getDogUseCase`: resolves `{ breed }` through `dogBreeds.pathFor`, takes the caption name through `dogBreeds.nameFor`, falls back to a random photo for an unknown breed, downloads the photo through `dogApiClient.downloadPhoto` and sends it as a file with the breed caption.
- `application/dog-breeds.mjs` — `dogBreeds`: the breed dictionary and breed logic (FR-2.2, FR-2.4): Dog CEO path → Russian caption and input aliases; `pathFor(text)` turns a Russian name/synonym or a Latin code (optionally with a sub-breed) into the service path, `nameFor(code)` returns the Russian caption or keeps the service code; read only by `get-dog-use-case.mjs`.
- `application/unrecognized-message-use-case.mjs` — `unrecognizedMessageUseCase`: reply for any other message.

### adapters/

- `adapters/telegram-api-client.mjs` — `telegramApiClient`: Telegram HTTP requests (`sendMessage`, `sendPhoto`, `setWebhook`, `setMyCommands`, `getUpdates`, `deleteWebhook`; `setWebhook`, `setMyCommands` and `sendPhoto` throw on HTTP or Bot API errors; `sendPhoto` accepts a ready file `{ bytes, contentType }` sent as multipart with a 20 s timeout or a URL, every call has a request timeout).
- `adapters/cbr-api-client.mjs` — `cbrApiClient`: `XML_daily.asp` → `{ date, rate }` for a currency pair (`getRate(from, to)`); the `UNKNOWN_CURRENCY` error carries the rejected `currency`. `resolveCurrency(text)` turns an ISO code or a Russian name (declensions, 3+ letter abbreviations, compound names like «бел руб») into a currency code, and returns `undefined` when it is unknown or ambiguous.
- `adapters/weather-api-client.mjs` — `weatherApiClient`: calls WeatherAPI.com `current.json` with the city and `lang=ru`; reads the returned location and current conditions. `WEATHER_API_KEY` is required for `/weather`; API error code `1006` becomes `CITY_NOT_FOUND`, HTTP `429` becomes `WEATHER_QUOTA`.
- `adapters/joke-api-client.mjs` — `jokeApiClient`: `isCategory(text)` separates the service categories (including `any`) from a search word; `getJoke(category, searchWord)` → `{ type, text | setup, delivery }` from JokeAPI in safe mode, with the `contains` filter when a search word is given; the `CATEGORY_NOT_FOUND` error marks JokeAPI code 106 (no jokes for the category or search word), any other error code is a service failure.
- `adapters/dog-api-client.mjs` — `dogApiClient`: `getRandomDogPhoto(breedPath)` → `{ imageUrl, breed }` from Dog CEO (15 s timeout, one retry on network errors); `breedPath` is the ready path from `dogBreeds.pathFor` (`corgi`, `terrier/yorkshire`), the `BREED_NOT_FOUND` error marks an unknown breed. `downloadPhoto(imageUrl)` → `{ bytes, contentType }` downloads the image for the file upload.
- `adapters/deepseek-api-client.mjs` — `deepseekApiClient`: `translate(text)` → Russian translation through DeepSeek (`deepseek-flash`, thinking disabled) and `translateWord(word)` → English word for the JokeAPI `contains` filter; translation is skipped when `DEEPSEEK_API_KEY` is missing.

`index.mjs` is the webhook entry point: `pnpm start` loads `.env` and `.env.local` when present, starts the HTTP server on `PORT` (default 3002), and registers `${PUBLIC_URL}/telegram/webhook` and the command menu (`setMyCommands`) with Telegram; `polling.mjs` also registers the same menu before entering long polling. `PUBLIC_URL` is required locally; on Render it defaults to `RENDER_EXTERNAL_URL`. A failed `setWebhook` is logged while the listener keeps serving, and the next boot retries registration. Render starts the service with `node --env-file=/etc/secrets/.env src/index.mjs`; the Secret File mounted at `/etc/secrets/.env` is required. Render environment variables can also provide configuration and take precedence over values in the file. `pnpm polling` (`src/polling.mjs`) is the local development entry point: it calls `deleteWebhook`, then loops over `getUpdates` and passes every update to `messageRouter`; it needs only `TELEGRAM_TOKEN` to start, and the two delivery modes are mutually exclusive. Use the development bot token with polling. `pnpm tunnel` (`clo run`) exposes the local HTTP server; its public HTTPS URL must match `PUBLIC_URL`.

## Dependencies

- `messageRouter` (in `presentation/`) is the single entry point into the application layer: the webhook router (production) and `src/polling.mjs` (development) call `messageRouter.execute(update)`, and it imports use cases and calls them with plain data objects.
- use cases import adapters and their own presenter (see Dependency exception).
- `telegramApiClient`, `telegramWebhookRouter`, `deepseekApiClient`, `index.mjs` and `polling.mjs` import the single `config` object from `config.mjs` and read the properties they need. The object is populated from environment variables; `pnpm start` and `pnpm polling` load `.env` and `.env.local` when present, or values can be provided by the process environment.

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
- Secrets (`TELEGRAM_TOKEN`, `WEATHER_API_KEY`, optional `DEEPSEEK_API_KEY`, and optionally `WEBHOOK_SECRET`) are supplied through ignored env files or the process environment; env files are not committed. `src/config.mjs` exports one `config` object populated from `process.env` and must never contain literal secrets. `config.validate()` checks `TELEGRAM_TOKEN` and, for webhook mode, a valid HTTPS `PUBLIC_URL` (Render supplies `RENDER_EXTERNAL_URL` automatically). Polling calls validation with `{ requirePublicUrl: false }`, because long polling needs only `TELEGRAM_TOKEN`. `WEBHOOK_SECRET` is optional and is derived from the bot token when unset. `WEATHER_API_KEY` is not checked at startup; without it, `/weather` responds that the service is unavailable. `DEEPSEEK_API_KEY` is optional; without it, jokes are sent without translation. The webhook route answers 500 if reached without a secret (fail closed, NFR-2).

## Dependency exception

- `application/` must not import from `presentation/`, with one temporary exception: a use case imports **its own** presenter.
- The exception disappears when presenters become ports (see Planned evolution). Until then the presenter stays free of I/O and business decisions, so the move is mechanical.

## Environments (dev and prod bots)

- Use separate Telegram bots and tokens for development and production. Keep the production bot's required Secret File and environment values in Render; use the development token in local `.env.local`.
- The package scripts load `.env` and `.env.local` when present; they do not load `.env.dev` or `.env.prod`. Copy `.env.example` to `.env.local` for local work.
- `pnpm polling` runs the development bot through long polling and calls `deleteWebhook` on that token. Never use the production token with `pnpm polling` while Render is live, because it removes the production webhook.
- `pnpm start` runs a local webhook server. For local webhook testing, set `PUBLIC_URL` to the HTTPS tunnel URL. Never combine the production token with a tunnel URL while Render is live, because that would move production deliveries to the local machine.
- Render starts the production webhook from `node --env-file=/etc/secrets/.env src/index.mjs`. The required Render Secret File is mounted at `/etc/secrets/.env`; Render also provides service environment variables in Dashboard -> Environment. `RENDER_EXTERNAL_URL` supplies the public service URL unless `PUBLIC_URL` is explicitly set.
- `pnpm tunnel` runs `clo run`; the tunnel must route to the local HTTP server and its URL must match `PUBLIC_URL`.
- Entry points print `Bot environment: <BOT_ENV>`; locally it defaults to `dev`, and on Render it defaults to `prod`.

## Planned evolution

Compromises we consciously accept now:

- **Use cases know about Telegram.** A use case receives `chatId` and calls `telegramApiClient.sendMessage` itself, so it cannot be reused from a REST endpoint without Telegram.
- **`application → presentation` exception.** Each use case imports its own presenter (see Dependency exception); formatting of user-visible text lives in `presentation/`.
- **Plan.** Declare ports in `application/` (a presenter port and a message-sender port), implement them in the infrastructure layer, and replace `chatId` with a neutral `recipientId`. After that the exception and the Telegram dependency in use cases disappear.

