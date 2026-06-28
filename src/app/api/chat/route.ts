import { createOpenAI } from '@ai-sdk/openai'
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  type InferUITools,
  type UIDataTypes,
  type UIMessage,
} from 'ai'
import { tools } from '@/ai/tools'

// Allow streaming responses up to 30 seconds.
export const maxDuration = 30

// Typed UI message so the client knows about our tool parts (tool-getWeather, …).
export type ChatTools = InferUITools<typeof tools>
export type ChatMessage = UIMessage<never, UIDataTypes, ChatTools>

export async function POST(req: Request) {
  const { messages, apiKey }: { messages: ChatMessage[]; apiKey?: string } =
    await req.json()

  // Prefer a user-supplied key (from the UI); fall back to the server env key.
  const key = apiKey?.trim() || process.env.OPENAI_API_KEY
  if (!key) {
    return new Response(JSON.stringify({ error: 'Missing OpenAI API key.' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }

  // The key goes into the Authorization header, which only allows byte values 0-255.
  // Reject non-ASCII characters (a common copy-paste artifact) with a clear message.
  if ([...key].some((ch) => ch.charCodeAt(0) > 127)) {
    return new Response(
      JSON.stringify({
        error:
          'Your OpenAI API key contains invalid (non-ASCII) characters — likely a copy-paste artifact. Clear the field and re-copy the key.',
      }),
      { status: 400, headers: { 'content-type': 'application/json' } },
    )
  }

  const openai = createOpenAI({ apiKey: key })

  const result = streamText({
    model: openai('gpt-4o-mini'),
    system:
      'You are a helpful assistant. Use the available tools (getWeather, calculator, getCurrentTime) when they help you answer accurately. Briefly summarize tool results in your reply.',
    messages: await convertToModelMessages(messages),
    // Multi-step agent: keep going (tool call -> result -> next step) up to 5 steps.
    stopWhen: stepCountIs(5),
    tools,
  })

  return result.toUIMessageStreamResponse({
    // Surface the real error text to the client (otherwise it is masked as generic).
    onError: (error) => (error instanceof Error ? error.message : String(error)),
  })
}
