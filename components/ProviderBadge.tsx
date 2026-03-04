'use client'

const PROVIDER_META: Record<string, { label: string; emoji: string }> = {
  groq:         { label: 'Groq',         emoji: '⚡' },
  gemini:       { label: 'Gemini',       emoji: '♊' },
  mistral:      { label: 'Mistral',      emoji: '🌬️' },
  openrouter:   { label: 'OpenRouter',   emoji: '🔀' },
  cohere:       { label: 'Cohere',       emoji: '🌊' },
  together:     { label: 'Together',     emoji: '🤝' },
  cloudflare:   { label: 'Cloudflare',   emoji: '☁️' },
  huggingface:  { label: 'HuggingFace',  emoji: '🤗' },
  pollinations: { label: 'Pollinations', emoji: '🌸' },
}

export default function ProviderBadge({ provider, model }: { provider: string; model?: string }) {
  const meta = PROVIDER_META[provider] ?? { label: provider, emoji: '🤖' }
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border badge-${provider} uppercase tracking-wider`}
    >
      <span>{meta.emoji}</span>
      <span>{meta.label}</span>
      {model && <span className="opacity-50">· {model.split('/').pop()?.split(':')[0]}</span>}
    </span>
  )
}
