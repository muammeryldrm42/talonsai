'use client'

import { useState } from 'react'
import { Copy, Check, Bot, User, ImageIcon, AlertTriangle } from 'lucide-react'
import ProviderBadge from './ProviderBadge'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  provider?: string
  model?: string
  timestamp: number
  isImage?: boolean
  imageUrl?: string
  isError?: boolean
}

function parseBlocks(content: string) {
  const parts: Array<{ type: 'text' | 'code'; content: string; language?: string }> = []
  const re = /```(\w+)?\n?([\s\S]*?)```/g
  let last = 0, m: RegExpExecArray | null
  while ((m = re.exec(content)) !== null) {
    if (m.index > last) parts.push({ type: 'text', content: content.slice(last, m.index) })
    parts.push({ type: 'code', language: m[1] || 'text', content: m[2].trim() })
    last = m.index + m[0].length
  }
  if (last < content.length) parts.push({ type: 'text', content: content.slice(last) })
  return parts
}

function inlineMd(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\n\n+/g, '</p><p>')
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(code).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="my-3 rounded-xl overflow-hidden border border-[#1a1a2e]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#07070f] border-b border-[#1a1a2e]">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
          </div>
          <span className="text-[10px] font-mono text-[#3a3a5a] uppercase tracking-widest ml-2">{language}</span>
        </div>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-mono text-[#3a3a5a] hover:text-[#c8c8d8] hover:bg-[#1a1a2e] transition-all"
        >
          {copied ? <><Check size={10} className="text-[#00ffe0]" /><span className="text-[#00ffe0]">Copied</span></> : <><Copy size={10} /><span>Copy</span></>}
        </button>
      </div>
      <pre className="!border-0 !rounded-none !m-0 !p-4">
        <code className="text-[#c8c8d8] text-xs leading-relaxed whitespace-pre">{code}</code>
      </pre>
    </div>
  )
}

function ImageResult({ url, prompt }: { url: string; prompt: string }) {
  const [loaded, setLoaded] = useState(false)
  const [err, setErr] = useState(false)
  return (
    <div className="mt-2">
      <div className="flex items-center gap-1.5 mb-2">
        <ImageIcon size={11} className="text-[#00ffe0]" />
        <span className="text-[10px] font-mono text-[#00ffe0] tracking-widest uppercase">Generated Image</span>
      </div>
      {err
        ? <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400"><AlertTriangle size={14} />Image generation failed — try rephrasing the prompt.</div>
        : (
          <div className={`relative rounded-xl overflow-hidden border border-[#00ffe022] transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0 h-32'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={prompt} className="w-full max-w-md block" onLoad={() => setLoaded(true)} onError={() => setErr(true)} />
            <div className="absolute bottom-0 inset-x-0 px-3 py-2 bg-gradient-to-t from-black/70 to-transparent">
              <p className="text-[10px] text-[#c8c8d8]/60 font-mono truncate">{prompt}</p>
            </div>
          </div>
        )
      }
    </div>
  )
}

export default function MessageBubble({ message, isLatest }: { message: Message; isLatest?: boolean }) {
  const isUser = message.role === 'user'
  const isStreaming = isLatest && !isUser && !message.content && !message.isError
  const parts = parseBlocks(message.content)

  return (
    <div className={`msg-enter flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} group`}>
      {/* Avatar */}
      <div className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center border mt-0.5 ${isUser ? 'bg-[#00ffe010] border-[#00ffe030]' : 'bg-[#0f0f1a] border-[#1a1a2e]'}`}>
        {isUser ? <User size={14} className="text-[#00ffe0]" /> : <Bot size={14} className="text-[#6b6b8a]" />}
      </div>

      {/* Content */}
      <div className={`flex flex-col gap-1.5 max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Header */}
        <div className={`flex items-center gap-2 flex-wrap ${isUser ? 'flex-row-reverse' : ''}`}>
          <span className="text-[10px] font-mono text-[#3a3a5a] uppercase tracking-widest">
            {isUser ? 'You' : 'TALONS'}
          </span>
          {!isUser && message.provider && (
            <ProviderBadge provider={message.provider} model={message.model} />
          )}
          <span className="text-[10px] text-[#2a2a4a] font-mono opacity-0 group-hover:opacity-100 transition-opacity">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        {/* Bubble */}
        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
          isUser
            ? 'bg-[#00ffe00a] border border-[#00ffe020] text-[#e8e8f0] rounded-tr-sm'
            : message.isError
              ? 'bg-red-950/20 border border-red-500/20 text-red-300 rounded-tl-sm'
              : 'bg-[#0f0f1a] border border-[#1a1a2e] text-[#c8c8d8] rounded-tl-sm'
        }`}>
          {isUser && <div className="whitespace-pre-wrap break-words">{message.content}</div>}

          {!isUser && (
            <>
              {isStreaming && (
                <div className="flex items-center gap-1.5 py-1">
                  <span className="dot-1 w-1.5 h-1.5 rounded-full bg-[#00ffe0]" />
                  <span className="dot-2 w-1.5 h-1.5 rounded-full bg-[#00ffe0]" />
                  <span className="dot-3 w-1.5 h-1.5 rounded-full bg-[#00ffe0]" />
                </div>
              )}
              {message.isError && (
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} />
                  <span>{message.content || 'All AI providers failed. Please try again.'}</span>
                </div>
              )}
              {message.isImage && message.imageUrl && (
                <ImageResult url={message.imageUrl} prompt={message.content} />
              )}
              {!isStreaming && !message.isError && !message.isImage && (
                <div className="ai-prose">
                  {parts.map((p, i) =>
                    p.type === 'code'
                      ? <CodeBlock key={i} language={p.language!} code={p.content} />
                      : <div key={i} dangerouslySetInnerHTML={{ __html: `<p>${inlineMd(p.content)}</p>` }} />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
