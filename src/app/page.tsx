'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useEffect, useState, type FormEvent } from 'react'
import type { ChatMessage } from '@/app/api/chat/route'
import { Weather } from '@/components/weather'

const KEY_STORAGE = 'nextjs-agent-chat:openai-key'

export default function Home() {
  const [input, setInput] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const { messages, sendMessage, status, error } = useChat<ChatMessage>({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
    onError: (err) => console.error('Chat error:', err),
  })
  const busy = status === 'submitted' || status === 'streaming'

  // Load any saved key from the browser (client-only, avoids SSR/hydration issues).
  useEffect(() => {
    const saved = localStorage.getItem(KEY_STORAGE)
    if (saved) setApiKey(saved)
  }, [])

  const saveKey = (value: string) => {
    setApiKey(value)
    if (value) localStorage.setItem(KEY_STORAGE, value)
    else localStorage.removeItem(KEY_STORAGE)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    // Send the optional user key with the request; the server falls back to its env key.
    sendMessage({ text }, { body: { apiKey: apiKey.trim() } })
    setInput('')
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-1 flex-col px-4">
      <header className="py-6">
        <h1 className="text-2xl font-semibold">Next.js Agent Chat</h1>
        <p className="text-sm text-zinc-500">
          Server-side agent · Vercel AI SDK · multi-step tool calling
        </p>
      </header>

      <div className="mb-3 flex gap-2">
        <input
          type={showKey ? 'text' : 'password'}
          value={apiKey}
          onChange={(e) => saveKey(e.target.value)}
          placeholder="OpenAI API key (optional — overrides the server key)"
          autoComplete="off"
          spellCheck={false}
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="button"
          onClick={() => setShowKey((v) => !v)}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700"
        >
          {showKey ? 'Hide' : 'Show'}
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto pb-4">
        {messages.length === 0 && (
          <p className="text-zinc-500">
            Ask me something. Try: What is the weather in Paris, and what is 42 * 7?
          </p>
        )}

        {messages.map((message) => (
          <div key={message.id} className="space-y-2">
            <div className="text-xs font-medium uppercase tracking-wide text-zinc-400">
              {message.role === 'user' ? 'You' : 'Assistant'}
            </div>

            {message.parts.map((part, i) => {
              switch (part.type) {
                case 'text':
                  return (
                    <div key={i} className="whitespace-pre-wrap leading-relaxed">
                      {part.text}
                    </div>
                  )
                case 'tool-getWeather':
                  if (part.state === 'output-available') {
                    return <Weather key={i} {...part.output} />
                  }
                  return (
                    <div key={i} className="text-sm text-zinc-400">
                      Getting weather…
                    </div>
                  )
                case 'tool-calculator':
                  return (
                    <div
                      key={i}
                      className="rounded-md bg-zinc-100 p-2 font-mono text-sm dark:bg-zinc-800"
                    >
                      🧮{' '}
                      {part.state === 'output-available'
                        ? JSON.stringify(part.output)
                        : 'calculating…'}
                    </div>
                  )
                case 'tool-getCurrentTime':
                  return (
                    <div
                      key={i}
                      className="rounded-md bg-zinc-100 p-2 font-mono text-sm dark:bg-zinc-800"
                    >
                      🕒{' '}
                      {part.state === 'output-available'
                        ? JSON.stringify(part.output)
                        : 'checking time…'}
                    </div>
                  )
                default:
                  return null
              }
            })}
          </div>
        ))}

        {status === 'submitted' && (
          <div className="text-sm text-zinc-400">Thinking…</div>
        )}
      </div>

      {error && (
        <div className="mb-2 rounded-md border border-red-300 bg-red-50 p-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error.message || 'Something went wrong.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="sticky bottom-0 flex gap-2 bg-background py-4">
        <input
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
          value={input}
          placeholder="Type a message…"
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {busy ? '…' : 'Send'}
        </button>
      </form>
    </div>
  )
}
