# Architecture guidelines

These guidelines apply to `02-01` and its future development. It is intentionally a small three-layer architecture, not Clean Architecture.

## Layers

Keep the three architectural objects in their respective files:

- `presentation/telegramPollingServer.mjs` — `telegramPollingServer`: polling lifecycle, update offset, logging received updates, and delegation.
- `adapters/telegramApiClient.mjs` — `telegramApiClient`: Telegram HTTP requests and Telegram response handling.
- `application/echoMessageUseCase.mjs` — `echoMessageUseCase`: message handling and echo behavior.

`index.mjs` is only the entry point; it imports and starts `telegramPollingServer`.

The dependencies are concrete and direct: the polling server imports the API client and use case, and the use case imports the API client. Do not introduce dependency inversion, interfaces, dependency injection, or separate entity objects.

## Implementation rules

- Use object literals for the three architectural objects; do not use classes.
- Keep each object in its corresponding layer file and export it by name.
- Put behavior in the layer responsible for it: Telegram transport in the adapter, message behavior in the use case, and polling and process coordination in presentation.
- Extend the existing objects for this example rather than adding architectural layers or abstractions.
- Keep the `.mjs` module format and use explicit relative imports.
- Keep polling and reply delays in the objects that currently own them: `telegramPollingServer` and `echoMessageUseCase`.
