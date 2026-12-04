# C4-диаграммы — 02-01

Диаграммы построены по текущему состоянию кода `02-01` (трёхслойная архитектура из `AGENTS.md`: `presentation/`, `adapters/`, `application/` + entry point `index.mjs`).

## Файлы

| Файл | Уровень C4 | Что показывает |
|---|---|---|
| `01-context.puml` | System Context | Пользователь Telegram, сам бот и внешние системы (Telegram Platform, CloudPub) |
| `02-container.puml` | Container | HTTP API (Hono), long-polling worker и конфигурация `token.mjs` внутри одного Node.js-процесса |
| `03-component.puml` | Component | Файлы/объекты проекта и реальные зависимости между ними |
| `04-deployment.puml` | Deployment | Рабочая станция разработчика, Node.js-процесс на порту 3002, CloudPub CLI и Telegram Cloud |

## Соответствие коду

- **Container / Component**
  - `presentation/telegramHttpApp.mjs` — корневой Hono app: `route('/telegram', telegramWebhookRouter)` + `notFound()`;
  - `presentation/telegramWebhookRouter.mjs` — `POST /telegram/webhook`, проверка `X-Telegram-Bot-Api-Secret-Token`;
  - `presentation/telegramPollingServer.mjs` — объект `telegramPollingServer` (offset, `setInterval`, `getUpdates`);
  - `application/echoMessageUseCase.mjs` — эхо-ответ с задержкой 5 секунд;
  - `adapters/telegramApiClient.mjs` — `setWebhook(url)`, `getUpdates(offset)`, `sendMessage(chatId, text)`;
  - `token.mjs` — `TELEGRAM_TOKEN` и `WEBHOOK_SECRET` (лежит в корне репозитория, в git не хранится).
- **Deployment**
  - `package.json`: `pnpm start` (`node src/index.mjs`), `prestart` освобождает порт 3002, `pnpm run tunnel` (`clo run`);
  - приложение слушает порт 3002, наружу ходит в `https://api.telegram.org`.

## Текущее состояние (важно для чтения диаграмм)

1. Работает **long polling**: `index.mjs` при старте вызывает `deleteWebhook`, затем в цикле `getUpdates?timeout=25` и `echoMessageUseCase.execute(...)`.
2. Маршрут `POST /telegram/webhook` реализован, но `setWebhook` в адаптере **нигде не вызывается**, поэтому CloudPub-туннель фактически не задействован.
3. `telegramPollingServer.mjs` существует, но `index.mjs` его **не запускает** — polling продублирован inline.
4. `deleteWebhook` и `getUpdates` в `index.mjs` вызываются напрямую через `fetch`, минуя `telegramApiClient` (отмечено note на component-диаграмме).
5. Webhook и `getUpdates` несовместимы: при активном webhook Telegram отвечает `409 Conflict`.

## Use-case диаграммы

Сценарии использования по ТЗ из `specs/` — в папке `use-cases/`:

| Файл | ТЗ | Что показывает |
|---|---|---|
| `use-cases/00-overview-usecase.puml` | оба | Обзор всех команд бота и внешних сервисов |
| `use-cases/01-currency-exchange-usecase.puml` | `specs/01-currency-exchange.md` | Приветствие, конвертация валют, ответ по умолчанию, ошибки |
| `use-cases/02-weather-usecase.puml` | `specs/02-weather.md` | Погода по городу, ошибки, WeatherAPI |

## Как отрендерить

### VS Code
Установить расширение **PlantUML** (`jebbs.plantuml`), открыть `.puml` и нажать `Alt+D` (preview) или выполнить `PlantUML: Export Current Diagram` для PNG/SVG.

### CLI
```bash
java -jar plantuml.jar -tsvg docs/c4/*.puml
```

Диаграммы используют встроенную библиотеку C4: `!include <C4/C4_Context>` и т.п., поэтому интернет при рендеринге не нужен. Если локальный PlantUML старый и не знает `SHOW_LEGEND()`, замените include на удалённый вариант и уберите/замените `SHOW_LEGEND()`:

```plantuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Context.puml
```
