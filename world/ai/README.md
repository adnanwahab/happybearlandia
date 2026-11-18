# AI Seinfeld linked scene generation

The AI Seinfeld studio keeps its scene script local to the browser. **Change scene** opens a dialog where a player can provide a public article URL, a short direction, and a configured Claude, OpenAI, or Gemini provider. A successful response replaces the current story beats and labels the source. Existing camera, audio, and local improv controls remain available.

## Server contract

- `GET /api/ai-seinfeld/providers` reports provider IDs, model names, and configured state. It never returns API keys.
- `POST /api/ai-seinfeld/script` accepts `{ provider, link, prompt }` and returns a bounded, schema-checked `sceneTitle`, 3–8 character dialogue beats, provider/model metadata, and a sanitized source link.
- Credentials come from the normal server environment: `OPENAI_API_KEY` / `OPENAI_MODEL`, `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL`, or `GEMINI_API_KEY` / `GEMINI_MODEL`.
- The source reader accepts public HTTP(S) HTML or plain text on standard ports only. It resolves the host, pins the request to a public IPv4 address, rejects private and reserved ranges, and validates each redirect before following it. Requests time out after eight seconds, stop after three redirects, cap page bodies at 1 MiB, and send at most 12,000 extracted characters to the model.
- Page text and direction are untrusted input to the model. The provider receives the extracted title and text, not the source URL. Provider output is constrained to the four studio character IDs and validated before it can replace the current scene. No generated code is executed.
- The page discloses that article text and direction are sent to the selected AI provider. Players should not submit private or authenticated pages. Sensitive query parameters are removed from the attribution URL displayed back to the player.

## Verification

Run `bun run test:ai-seinfeld` for provider, page-fetch boundary, output validation, and screen-contract regressions. Run `bun run test:ai-seinfeld:browser` for the Chromium scene-change interaction. `bun test test/world-edit-providers.test.js` verifies the shared Claude/OpenAI/Gemini structured-output adapters.
