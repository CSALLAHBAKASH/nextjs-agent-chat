import { tool } from 'ai'
import { z } from 'zod'

// Safe arithmetic evaluator (recursive descent) — intentionally avoids eval().
function safeCalculate(expression: string): number {
  const s = expression
  let i = 0
  const skip = () => {
    while (i < s.length && /\s/.test(s[i])) i++
  }
  const parseExpr = (): number => {
    let v = parseTerm()
    skip()
    while (s[i] === '+' || s[i] === '-') {
      const op = s[i++]
      const r = parseTerm()
      v = op === '+' ? v + r : v - r
      skip()
    }
    return v
  }
  const parseTerm = (): number => {
    let v = parseFactor()
    skip()
    while (s[i] === '*' || s[i] === '/') {
      const op = s[i++]
      const r = parseFactor()
      v = op === '*' ? v * r : v / r
      skip()
    }
    return v
  }
  const parseFactor = (): number => {
    skip()
    if (s[i] === '+') {
      i++
      return parseFactor()
    }
    if (s[i] === '-') {
      i++
      return -parseFactor()
    }
    if (s[i] === '(') {
      i++
      const v = parseExpr()
      skip()
      if (s[i] !== ')') throw new Error('Expected ")"')
      i++
      return v
    }
    const start = i
    while (i < s.length && /[0-9.]/.test(s[i])) i++
    if (start === i) throw new Error('Unexpected character in expression')
    const num = Number(s.slice(start, i))
    if (Number.isNaN(num)) throw new Error('Invalid number')
    return num
  }
  const result = parseExpr()
  skip()
  if (i !== s.length) throw new Error('Unexpected trailing input')
  return result
}

// Tools the agent can call. `getWeather` returns demo data; swap in a real API as needed.
export const tools = {
  getWeather: tool({
    description: 'Get the current weather for a city (demo data).',
    inputSchema: z.object({
      city: z.string().describe('The city to get the weather for'),
    }),
    execute: async ({ city }) => {
      const conditions = ['Sunny', 'Cloudy', 'Rainy', 'Windy', 'Snowy']
      const condition = conditions[Math.floor(Math.random() * conditions.length)]
      const temperatureC = Math.round(Math.random() * 35)
      return { city, condition, temperatureC }
    },
  }),
  calculator: tool({
    description: 'Evaluate a basic arithmetic expression (+ - * / and parentheses).',
    inputSchema: z.object({
      expression: z.string().describe('e.g. "(2 + 3) * 4"'),
    }),
    execute: async ({ expression }) => {
      try {
        return { expression, result: safeCalculate(expression) }
      } catch (e) {
        return { expression, error: e instanceof Error ? e.message : 'calculation failed' }
      }
    },
  }),
  getCurrentTime: tool({
    description: 'Get the current server date and time.',
    inputSchema: z.object({}),
    execute: async () => {
      const now = new Date()
      return { iso: now.toISOString(), local: now.toString() }
    },
  }),
}
