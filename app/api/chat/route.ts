import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'edge'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

interface ProviderResult {
  content: string
  provider: string
  model: string
  error?: string
}

// ─────────────────────────────────────────────────────────────────────────────
// System prompt
// ─────────────────────────────────────────────────────────────────────────────

const SYSTEM = `You are TALONS AI — a sharp, intelligent assistant. 
Format code with triple backticks and language name. Be direct and thorough.`

// ─────────────────────────────────────────────────────────────────────────────
// Provider 1 — Groq (fastest, 14400 req/day free)
// Key: GROQ_API_KEY
// ─────────────────────────────────────────────────────────────────────────────

async function tryGroq(messages: ChatMessage[], preferredModel: string): Promise<ProviderResult> {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new Error('No GROQ_API_KEY')

  const modelMap: Record<string, string> = {
    'llama-3':  'llama3-8b-8192',
    'mixtral':  'mixtral-8x7b-32768',
    'gemma':    'gemma-7b-it',
    'default':  'llama3-8b-8192',
  }
  const model = modelMap[preferredModel] ?? modelMap['default']

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: SYSTEM }, ...messages],
      max_tokens: 2048,
    }),
  })

  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return {
    content: data.choices[0].message.content,
    provider: 'groq',
    model,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 2 — Google Gemini (1000 req/day free)
// Key: GEMINI_API_KEY
// ─────────────────────────────────────────────────────────────────────────────

async function tryGemini(messages: ChatMessage[]): Promise<ProviderResult> {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('No GEMINI_API_KEY')

  const model = 'gemini-1.5-flash'
  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM }] },
        contents,
        generationConfig: { maxOutputTokens: 2048 },
      }),
    }
  )

  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`)
  const data = await res.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini: empty response')
  return { content: text, provider: 'gemini', model }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 3 — Mistral AI (1B tokens/month free)
// Key: MISTRAL_API_KEY
// ─────────────────────────────────────────────────────────────────────────────

async function tryMistral(messages: ChatMessage[]): Promise<ProviderResult> {
  const key = process.env.MISTRAL_API_KEY
  if (!key) throw new Error('No MISTRAL_API_KEY')

  const model = 'mistral-small-latest'
  const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: SYSTEM }, ...messages],
      max_tokens: 2048,
    }),
  })

  if (!res.ok) throw new Error(`Mistral ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return {
    content: data.choices[0].message.content,
    provider: 'mistral',
    model,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 4 — OpenRouter (30+ free models)
// Key: OPENROUTER_API_KEY
// ─────────────────────────────────────────────────────────────────────────────

async function tryOpenRouter(messages: ChatMessage[]): Promise<ProviderResult> {
  const key = process.env.OPENROUTER_API_KEY
  if (!key) throw new Error('No OPENROUTER_API_KEY')

  const model = 'meta-llama/llama-3-8b-instruct:free'
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'HTTP-Referer': 'https://talons-ai.vercel.app',
      'X-Title': 'TALONS AI',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: SYSTEM }, ...messages],
    }),
  })

  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return {
    content: data.choices[0].message.content,
    provider: 'openrouter',
    model,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 5 — Cohere (1000 req/month free)
// Key: COHERE_API_KEY
// ─────────────────────────────────────────────────────────────────────────────

async function tryCohere(messages: ChatMessage[]): Promise<ProviderResult> {
  const key = process.env.COHERE_API_KEY
  if (!key) throw new Error('No COHERE_API_KEY')

  const model = 'command-r'
  // Cohere uses a different format: preamble + chat_history + message
  const history = messages.slice(0, -1).map(m => ({
    role: m.role === 'user' ? 'USER' : 'CHATBOT',
    message: m.content,
  }))
  const lastMessage = messages[messages.length - 1]?.content ?? ''

  const res = await fetch('https://api.cohere.com/v1/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      preamble: SYSTEM,
      chat_history: history,
      message: lastMessage,
      max_tokens: 2048,
    }),
  })

  if (!res.ok) throw new Error(`Cohere ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return {
    content: data.text,
    provider: 'cohere',
    model,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 6 — Together AI ($25 free credit)
// Key: TOGETHER_API_KEY
// ─────────────────────────────────────────────────────────────────────────────

async function tryTogether(messages: ChatMessage[]): Promise<ProviderResult> {
  const key = process.env.TOGETHER_API_KEY
  if (!key) throw new Error('No TOGETHER_API_KEY')

  const model = 'meta-llama/Llama-3-8b-chat-hf'
  const res = await fetch('https://api.together.xyz/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: SYSTEM }, ...messages],
      max_tokens: 2048,
    }),
  })

  if (!res.ok) throw new Error(`Together ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return {
    content: data.choices[0].message.content,
    provider: 'together',
    model,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 7 — Cloudflare Workers AI (free tier)
// Keys: CF_ACCOUNT_ID + CF_API_TOKEN
// ─────────────────────────────────────────────────────────────────────────────

async function tryCloudflare(messages: ChatMessage[]): Promise<ProviderResult> {
  const accountId = process.env.CF_ACCOUNT_ID
  const token = process.env.CF_API_TOKEN
  if (!accountId || !token) throw new Error('No CF credentials')

  const model = '@cf/meta/llama-3-8b-instruct'
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        messages: [{ role: 'system', content: SYSTEM }, ...messages],
        max_tokens: 2048,
      }),
    }
  )

  if (!res.ok) throw new Error(`Cloudflare ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return {
    content: data.result?.response ?? '',
    provider: 'cloudflare',
    model,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 8 — HuggingFace Inference API (free tier)
// Key: HF_API_KEY
// ─────────────────────────────────────────────────────────────────────────────

async function tryHuggingFace(messages: ChatMessage[]): Promise<ProviderResult> {
  const key = process.env.HF_API_KEY
  if (!key) throw new Error('No HF_API_KEY')

  const model = 'mistralai/Mistral-7B-Instruct-v0.3'
  const prompt = messages
    .map(m => (m.role === 'user' ? `[INST] ${m.content} [/INST]` : m.content))
    .join('\n')

  const res = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      inputs: `${SYSTEM}\n\n${prompt}`,
      parameters: { max_new_tokens: 1024, return_full_text: false },
    }),
  })

  if (!res.ok) throw new Error(`HuggingFace ${res.status}: ${await res.text()}`)
  const data = await res.json()
  const text = Array.isArray(data) ? data[0]?.generated_text : data?.generated_text
  if (!text) throw new Error('HuggingFace: empty response')
  return { content: text, provider: 'huggingface', model }
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider 9 — Pollinations (no key, unlimited, last resort)
// ─────────────────────────────────────────────────────────────────────────────

async function tryPollinations(messages: ChatMessage[]): Promise<ProviderResult> {
  const res = await fetch('https://text.pollinations.ai/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'system', content: SYSTEM }, ...messages],
      model: 'openai',
      seed: Math.floor(Math.random() * 9999),
    }),
  })

  if (!res.ok) throw new Error(`Pollinations ${res.status}`)
  const text = await res.text()
  if (!text) throw new Error('Pollinations: empty response')
  return { content: text, provider: 'pollinations', model: 'gpt-4o' }
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback Chain — tries all providers in priority order
// ─────────────────────────────────────────────────────────────────────────────

const PROVIDERS = [
  { name: 'groq',         fn: (m: ChatMessage[], model: string) => tryGroq(m, model) },
  { name: 'gemini',       fn: (m: ChatMessage[]) => tryGemini(m) },
  { name: 'mistral',      fn: (m: ChatMessage[]) => tryMistral(m) },
  { name: 'openrouter',   fn: (m: ChatMessage[]) => tryOpenRouter(m) },
  { name: 'cohere',       fn: (m: ChatMessage[]) => tryCohere(m) },
  { name: 'together',     fn: (m: ChatMessage[]) => tryTogether(m) },
  { name: 'cloudflare',   fn: (m: ChatMessage[]) => tryCloudflare(m) },
  { name: 'huggingface',  fn: (m: ChatMessage[]) => tryHuggingFace(m) },
  { name: 'pollinations', fn: (m: ChatMessage[]) => tryPollinations(m) },
]

// ─────────────────────────────────────────────────────────────────────────────
// Route handler
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const { messages, preferredModel = 'default' } = await req.json() as {
      messages: ChatMessage[]
      preferredModel?: string
    }

    if (!messages?.length) {
      return NextResponse.json({ error: 'messages required' }, { status: 400 })
    }

    const errors: string[] = []

    for (const provider of PROVIDERS) {
      try {
        const result = await provider.fn(messages, preferredModel)
        if (result.content?.trim()) {
          return NextResponse.json(result)
        }
        errors.push(`${provider.name}: empty response`)
      } catch (err) {
        errors.push(`${provider.name}: ${err instanceof Error ? err.message : String(err)}`)
        // continue to next provider
      }
    }

    // All providers failed
    return NextResponse.json(
      { error: 'All providers failed', details: errors },
      { status: 502 }
    )
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Status endpoint — shows which providers are configured
// ─────────────────────────────────────────────────────────────────────────────

export async function GET() {
  return NextResponse.json({
    providers: [
      { name: 'groq',         configured: !!process.env.GROQ_API_KEY },
      { name: 'gemini',       configured: !!process.env.GEMINI_API_KEY },
      { name: 'mistral',      configured: !!process.env.MISTRAL_API_KEY },
      { name: 'openrouter',   configured: !!process.env.OPENROUTER_API_KEY },
      { name: 'cohere',       configured: !!process.env.COHERE_API_KEY },
      { name: 'together',     configured: !!process.env.TOGETHER_API_KEY },
      { name: 'cloudflare',   configured: !!process.env.CF_ACCOUNT_ID && !!process.env.CF_API_TOKEN },
      { name: 'huggingface',  configured: !!process.env.HF_API_KEY },
      { name: 'pollinations', configured: true },
    ],
  })
}
