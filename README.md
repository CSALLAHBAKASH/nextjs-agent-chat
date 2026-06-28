# Next.js Agent Chat (App Router + Vercel AI SDK)

A **server-side agentic chat** app built with the Next.js App Router and the
[Vercel AI SDK](https://ai-sdk.dev). By default the API key stays on the server (you can
optionally enter your own key in the UI instead), the assistant streams its responses, and
it can call **tools** across multiple steps (a real agent loop) — including a **generative
UI** weather card rendered from a tool result.

## Features
- 🔒 Server-side key: `OPENAI_API_KEY` lives in `.env.local`, never shipped to the browser.
- ⚡ Streaming chat via `streamText` + `useChat`.
- 🛠 Multi-step tool calling (`stopWhen: stepCountIs(5)`) with three tools:
  - `getWeather` — demo weather, rendered as a **Weather card** (generative UI).
  - `calculator` — safe arithmetic (no `eval`).
  - `getCurrentTime` — current server time.
- 🎨 Tailwind CSS v4.

## Prerequisites
- Node.js 18+ (developed on Node 26).
- An OpenAI API key: https://platform.openai.com/api-keys

## Steps to run
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Provide an OpenAI API key** (either option works):
   - **Server-side (recommended):** create `.env.local` and add your key:
     ```bash
     cp .env.example .env.local
     # then edit .env.local:  OPENAI_API_KEY=sk-...
     ```
   - **In the browser:** skip the file and paste your key into the key field at the top of
     the app. It is sent per request and remembered in your browser's `localStorage`.
3. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 and chat. Try:
   *"What is the weather in Paris, and what is 42 * 7?"* — the agent calls `getWeather`
   (shown as a card) and `calculator`, then summarizes.
4. **Production build / start:**
   ```bash
   npm run build
   npm start
   ```

## How it works
- `src/app/api/chat/route.ts` — the agent. `streamText` runs the model with `tools` and
  `stopWhen: stepCountIs(5)`, so the model can call a tool, read its result, and continue
  for up to 5 steps. The response is returned via `toUIMessageStreamResponse()`.
- `src/ai/tools.ts` — tool definitions (`tool({ description, inputSchema, execute })`)
  validated with `zod`.
- `src/app/page.tsx` — a Client Component using `useChat` (with `DefaultChatTransport`).
  It renders each message's `parts`: text plus typed tool parts (`tool-getWeather`,
  `tool-calculator`, `tool-getCurrentTime`) across their states.
- `src/components/weather.tsx` — the card rendered when `getWeather` returns a result.

## Project structure
```
nextjs-agent-chat/
├── src/
│   ├── app/
│   │   ├── api/chat/route.ts   # Agent route handler (streamText + tools)
│   │   ├── layout.tsx
│   │   ├── page.tsx            # Chat UI (useChat) + tool part rendering
│   │   └── globals.css         # Tailwind v4
│   ├── ai/
│   │   └── tools.ts            # getWeather / calculator / getCurrentTime
│   └── components/
│       └── weather.tsx         # Generative UI card
├── .env.example
└── package.json
```

## Notes & troubleshooting
- **Use your own key from the UI** — the optional key field overrides the server key for
  your browser. It is sent with each request and used only for that request (not stored on
  the server); it is remembered in your browser's `localStorage`.
- **Missing key** — if no UI key is entered and `OPENAI_API_KEY` is unset, `/api/chat`
  returns a 400; set the key in `.env.local` (then restart `npm run dev`) or paste one in the UI.
- **Switching models** — change `openai('gpt-4o-mini')` in `route.ts`.
- **Add tools** — add entries to `src/ai/tools.ts`; typed tool parts (`tool-<name>`) are
  automatically available on the client via `useChat<ChatMessage>`.
- The key is server-only because Next.js does not expose non-`NEXT_PUBLIC_` env vars to
  the browser.

## Resolved issues during development
Problems hit while building this app and how each was fixed — handy if you adapt the code
or run into the same errors.
- **Build type error: `convertToModelMessages` returns a `Promise`.** It is async in this
  AI SDK version. Fix: `await convertToModelMessages(messages)` in `src/app/api/chat/route.ts`.
- **Blank assistant message / no response text.** The first UI had no error or loading
  state, so failed requests rendered nothing. Fix: added a red **error banner**, a
  **"Thinking…"** indicator, and `toUIMessageStreamResponse({ onError })` so the server
  returns the real error text instead of a masked generic one.
- **No API key input in the UI.** The app was server-key only. Fix: added an optional key
  field; the client sends it with `sendMessage(..., { body: { apiKey } })` and the route uses
  `createOpenAI({ apiKey })`, falling back to `process.env.OPENAI_API_KEY`.
- **`Cannot convert argument to a ByteString … value 9650 is greater than 255`.** A pasted
  key contained a non-ASCII character (`▲`). API keys are placed in the `Authorization`
  header, which only allows byte values 0–255. Fix: the route rejects non-ASCII keys with a
  clear message — re-copy the key from a plain-text source to resolve.
- **`Another next dev server is already running`.** Next.js 16 allows one dev server per
  project directory. Stop the existing one first (it prints its PID; or `pkill -f "next dev"`),
  or start with a different `PORT` (e.g. `PORT=3210 npm run dev`).
