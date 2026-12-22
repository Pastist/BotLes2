# Telegram-бот «02-01»

Telegram-бот на Node.js (ESM): команды `/start`, `/convert`, `/weather`, `/joke`, `/dog` и подсказка команд на любое другое сообщение. В production работает через webhook на Render.com, локально — через long polling.

## Команды

| Команда | Что делает | Внешний сервис |
|---|---|---|
| `/start` | Приветствие с именем из профиля (или без него) и примерами команд | — |
| `/convert <сумма> <из валюты> <в валюту>` | Пересчёт по курсу ЦБ РФ; валюты — коды ISO или русские названия, между валютами допускается «в» (`/convert 100 долларов в евро`) | ЦБ РФ, `cbr.ru/scripts/XML_daily.asp` |
| `/weather <город>` | Текущая погода: город, страна, местное время, описание на русском, температура, ощущаемая температура, ветер, влажность | WeatherAPI.com, `api.weatherapi.com/v1/current.json` |
| `/joke [категория или слово]` | Безопасная шутка из JokeAPI; категории `programming`, `misc`, `dark`, `pun`, `spooky`, `christmas`, `any`, другое слово ищется в тексте шуток (фильтр `contains`); перевод на русский — если задан `DEEPSEEK_API_KEY` | JokeAPI, `v2.jokeapi.dev`; DeepSeek, `api.deepseek.com` |
| `/dog [порода]` | Фото собаки файлом с подписью породы; порода — латиницей (`corgi`) или по-русски (`корги`) | Dog CEO, `dog.ceo/api` |
| любое другое сообщение | «Рад буду помочь, выбери команду:» и список команд | — |

Команды понимают регистр и суффикс `@имя_бота`; тексты ответов и правила — в спецификациях `02-01/docs/specs/`.

## Архитектура

Три слоя в `02-01/src/`, правила — в [`02-01/AGENTS.md`](02-01/AGENTS.md):

- `presentation/` — HTTP-приложение (`http-app.mjs`), webhook-роутер, разбор команды и маршрутизация (`message-router.mjs`), презентеры текстов, меню команд;
- `application/` — use case'ы сценариев и словарь пород (`dog-breeds.mjs`);
- `adapters/` — клиенты Telegram Bot API, ЦБ РФ, WeatherAPI.com, JokeAPI, Dog CEO, DeepSeek; `config.mjs` читает переменные окружения.

```text
02-01/
├── docs/
│   ├── c4/               C4-диаграммы (контекст, контейнер, компоненты, деплой)
│   ├── specs/            спецификации: 01-currency-exchange, 02-weather, 03-joke, 04-dog
│   └── use-cases/user/   пользовательские сценарии (uc-*.puml)
├── src/                  код бота: presentation/, application/, adapters/, index.mjs, polling.mjs, config.mjs
└── test/                 тесты (node --test)
```

## Требования

- Node.js 24 (на Render зафиксирован `NODE_VERSION=24.24.0`).
- pnpm 12.18.0 — зафиксирован в `package.json` (`packageManager`), ставится через corepack.

## Быстрый старт (локально)

```powershell
cd 02-01
Copy-Item .env.example .env.local   # заполнить TELEGRAM_TOKEN (бот для разработки) и WEATHER_API_KEY
pnpm install
pnpm polling                        # long polling: deleteWebhook + getUpdates
```

`pnpm polling` нужен только `TELEGRAM_TOKEN` и вызывает `deleteWebhook` — не запускайте его с токеном production-бота, пока Render обслуживает webhook.

### Локальный webhook (по желанию)

```powershell
pnpm tunnel   # clo run: HTTPS-туннель на локальный сервер
# PUBLIC_URL в .env.local = URL туннеля (https, без слэша в конце)
pnpm start    # HTTP-сервер на PORT (по умолчанию 3002) + setWebhook + setMyCommands
```

`pnpm start` и `pnpm polling` читают `.env` и `.env.local`, если они есть. Режимы доставки взаимоисключающие: webhook (production) и long polling (разработка).

## Переменные окружения

| Переменная | Обязательна | Назначение |
|---|---|---|
| `TELEGRAM_TOKEN` | да | токен бота; без него не стартует ни polling, ни webhook |
| `WEATHER_API_KEY` | для `/weather` | ключ WeatherAPI.com; без ключа `/weather` отвечает «Сервис погоды сейчас недоступен, попробуй позже.» |
| `DEEPSEEK_API_KEY` | нет | перевод шуток и слова-темы на русский; без ключа шутки приходят на английском |
| `WEBHOOK_SECRET` | нет | секрет заголовка `X-Telegram-Bot-Api-Secret-Token`; без него выводится из `TELEGRAM_TOKEN` |
| `PUBLIC_URL` | для локального webhook | публичный HTTPS-адрес без слэша в конце; на Render не обязателен — берётся `RENDER_EXTERNAL_URL` |
| `PORT` | нет | порт HTTP-сервера (читается в `index.mjs`), по умолчанию 3002 |
| `BOT_ENV` | нет | метка окружения для логов: локально `dev`, на Render `prod` (Render выставляет `RENDER=true`) |

Секреты в репозиторий не коммитятся: `.env`, `.env.local`, `.env.*` перечислены в `.gitignore`; пример — [`.env.example`](02-01/.env.example).

## HTTP-эндпоинты

- `GET /health` → `200 {"ok":true}` — health-check Render и keep-alive пингеры, секретов не раскрывает.
- `POST /telegram/webhook` → обработка обновления Telegram: проверка секретного заголовка (`401` при неверном, `500` если секрет не настроен), дедупликация `update_id` за 10 минут, ответ всегда `200`, чтобы Telegram не повторял доставку.
- Остальные пути → `404 {"message":"Not Found ☕️","code":"404"}`.

## Тесты

```powershell
cd 02-01
pnpm test    # node --test: test/joke-search.test.mjs, joke-translation.test.mjs, dog-photo.test.mjs
```

Тесты подменяют `globalThis.fetch` и проверяют тексты ответов и запросы к внешним сервисам.

## Деплой на Render.com

Blueprint — [`render.yaml`](render.yaml) в корне репозитория:

- web-сервис `botles2` (`https://botles2.onrender.com`), `rootDir: 02-01`, план free, `healthCheckPath: /health`;
- сборка `pnpm install --frozen-lockfile`, запуск `node --env-file=/etc/secrets/.env src/index.mjs`;
- Secret File `.env` монтируется в `/etc/secrets/.env` (в нём `TELEGRAM_TOKEN`); остальные переменные (`WEATHER_API_KEY`, при желании `DEEPSEEK_API_KEY`, `WEBHOOK_SECRET`, `PUBLIC_URL`) задаются в Dashboard → Environment;
- `RENDER_EXTERNAL_URL` Render задаёт сам; `PUBLIC_URL` нужен только для переопределения;
- изменения в `02-01/docs/**` и `02-01/AGENTS.md` не запускают автодеплой (`buildFilter.ignoredPaths`).

Free-инстанс засыпает без трафика: первый запрос после простоя может получить 503 или подождать холодный старт, а Telegram повторит доставку апдейта.

## Документация

- спецификации: [`01-currency-exchange.md`](02-01/docs/specs/01-currency-exchange.md), [`02-weather.md`](02-01/docs/specs/02-weather.md), [`03-joke.md`](02-01/docs/specs/03-joke.md), [`04-dog.md`](02-01/docs/specs/04-dog.md);
- пользовательские сценарии: [`docs/use-cases/user/`](02-01/docs/use-cases/user/);
- C4-диаграммы (PlantUML): [`docs/c4/`](02-01/docs/c4/);
- правила архитектуры и слоёв: [`AGENTS.md`](02-01/AGENTS.md);
- инфраструктура: [`render.yaml`](render.yaml), [`.env.example`](02-01/.env.example).

