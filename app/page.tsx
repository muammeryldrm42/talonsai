'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Plus, Trash2, ChevronLeft, MessageSquare,
  Menu, Zap, Activity, Github, Settings,
  LayoutGrid, X,
} from 'lucide-react'
import ChatInput from '@/components/ChatInput'
import MessageBubble, { type Message } from '@/components/MessageBubble'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Chat {
  id: string
  title: string
  messages: Message[]
  createdAt: number
}

interface ProviderStatus {
  name: string
  configured: boolean
}

// ─── Constants ────────────────────────────────────────────────────────────────

const QUICK_PROMPTS = [
  { icon: '⚡', text: 'Explain how neural networks learn' },
  { icon: '🐍', text: 'Write a Python async web scraper' },
  { icon: '🎨', text: '/image a bioluminescent deep sea city' },
  { icon: '🔐', text: 'Explain public key cryptography simply' },
  { icon: '⚛️', text: 'Debug my React useEffect hook' },
  { icon: '📊', text: 'SQL query to find top 10 customers by revenue' },
]

const PROVIDER_COLORS: Record<string, string> = {
  groq: '#f97316', gemini: '#4285f4', mistral: '#ff6b35',
  openrouter: '#a78bfa', cohere: '#39d353', together: '#f43f5e',
  cloudflare: '#f6821f', huggingface: '#ffd21e', pollinations: '#00ffe0',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
const STORAGE_KEY = 'talons-v2-chats'
const ACTIVE_KEY  = 'talons-v2-active'

function newChat(): Chat {
  return { id: genId(), title: 'New conversation', messages: [], createdAt: Date.now() }
}

function titleFrom(s: string) {
  const c = s.replace(/^\/image\s*/i, '').trim()
  return c.length > 44 ? c.slice(0, 44) + '…' : c
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Home() {
  const [chats, setChats]                   = useState<Chat[]>([])
  const [activeChatId, setActiveChatId]     = useState<string | null>(null)
  const [loading, setLoading]               = useState(false)
  const [sidebarOpen, setSidebarOpen]       = useState(true)
  const [mobileSidebar, setMobileSidebar]   = useState(false)
  const [mounted, setMounted]               = useState(false)
  const [providerStatus, setProviderStatus] = useState<ProviderStatus[]>([])
  const [lastProvider, setLastProvider]     = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // ── Mount & persistence ───────────────────────────────────────────────────

  useEffect(() => {
    setMounted(true)
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const aid = localStorage.getItem(ACTIVE_KEY)
      if (raw) {
        const parsed: Chat[] = JSON.parse(raw)
        setChats(parsed)
        const found = aid && parsed.find(c => c.id === aid)
        setActiveChatId(found ? aid : parsed[0]?.id ?? null)
      }
    } catch { /* ignore */ }

    // Load provider status
    fetch('/api/chat').then(r => r.json()).then(d => setProviderStatus(d.providers ?? [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!mounted) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats))
      if (activeChatId) localStorage.setItem(ACTIVE_KEY, activeChatId)
    } catch { /* ignore */ }
  }, [chats, activeChatId, mounted])

  // ── Scroll ────────────────────────────────────────────────────────────────

  const activeChat = chats.find(c => c.id === activeChatId) ?? null
  const msgs       = activeChat?.messages ?? []

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length])

  // ── Chat management ───────────────────────────────────────────────────────

  const createChat = useCallback(() => {
    const c = newChat()
    setChats(prev => [c, ...prev])
    setActiveChatId(c.id)
    setMobileSidebar(false)
  }, [])

  const deleteChat = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setChats(prev => {
      const next = prev.filter(c => c.id !== id)
      if (activeChatId === id) setActiveChatId(next[0]?.id ?? null)
      return next
    })
  }, [activeChatId])

  // ── Send ──────────────────────────────────────────────────────────────────

  const handleSend = useCallback(async (content: string) => {
    if (!content.trim() || loading) return
    const isImg = content.trimStart().toLowerCase().startsWith('/image')

    // Ensure active chat
    let cid = activeChatId
    if (!cid) {
      const c = newChat()
      setChats(prev => [c, ...prev])
      setActiveChatId(c.id)
      cid = c.id
    }

    const userMsg: Message = { id: genId(), role: 'user', content, timestamp: Date.now() }
    const aiMsg: Message   = { id: genId(), role: 'assistant', content: '', timestamp: Date.now() }

    setChats(prev => prev.map(c => {
      if (c.id !== cid) return c
      return {
        ...c,
        messages: [...c.messages, userMsg, aiMsg],
        title: c.messages.length === 0 ? titleFrom(content) : c.title,
      }
    }))

    setLoading(true)
    setLastProvider(null)

    try {
      if (isImg) {
        const prompt  = content.replace(/^\/image\s*/i, '').trim()
        const encoded = encodeURIComponent(prompt)
        const url     = `https://image.pollinations.ai/prompt/${encoded}?width=800&height=528&seed=${Math.floor(Math.random() * 9999)}&nologo=true`
        setChats(prev => prev.map(c => {
          if (c.id !== cid) return c
          return { ...c, messages: c.messages.map(m => m.id === aiMsg.id ? { ...m, content: prompt, isImage: true, imageUrl: url, provider: 'pollinations', model: 'stable-diffusion' } : m) }
        }))
      } else {
        const history = (activeChat?.messages ?? []).map(m => ({ role: m.role, content: m.content }))
        const res  = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [...history, { role: 'user', content }] }),
        })
        const data = await res.json()
        if (!res.ok || data.error) throw new Error(data.error ?? `HTTP ${res.status}`)

        setLastProvider(data.provider ?? null)
        setChats(prev => prev.map(c => {
          if (c.id !== cid) return c
          return { ...c, messages: c.messages.map(m => m.id === aiMsg.id ? { ...m, content: data.content, provider: data.provider, model: data.model } : m) }
        }))
      }
    } catch (err) {
      setChats(prev => prev.map(c => {
        if (c.id !== cid) return c
        return { ...c, messages: c.messages.map(m => m.id === aiMsg.id ? { ...m, content: String(err), isError: true } : m) }
      }))
    } finally {
      setLoading(false)
    }
  }, [activeChatId, loading, activeChat])

  if (!mounted) return null

  const activeCount = providerStatus.filter(p => p.configured).length

  // ─── Sidebar ───────────────────────────────────────────────────────────────

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between p-4">
        <div>
          <h1 className="font-display font-extrabold text-sm tracking-[0.25em] uppercase text-[#e8e8f0]"
              style={{ fontFamily: "'Syne', system-ui, sans-serif" }}>
            TALONS<span className="text-[#00ffe0] neon-text"> AI</span>
            <span className="blink text-[#00ffe0]">_</span>
          </h1>
          <p className="text-[9px] font-mono text-[#2a2a4a] tracking-widest uppercase mt-0.5">
            9-Engine · Always Responding
          </p>
        </div>
        <button onClick={() => setMobileSidebar(false)} className="lg:hidden p-1.5 rounded-lg text-[#3a3a5a] hover:text-[#c8c8d8] hover:bg-[#1a1a2e] transition-all">
          <X size={15} />
        </button>
      </div>

      {/* Provider status bar */}
      <div className="mx-3 mb-3 p-3 rounded-xl border border-[#1a1a2e] bg-[#07070f]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Activity size={11} className="text-[#00ffe0]" />
            <span className="text-[9px] font-mono text-[#3a3a5a] uppercase tracking-widest">Engines Active</span>
          </div>
          <span className="text-[10px] font-mono text-[#00ffe0]">{activeCount}/9</span>
        </div>
        {/* Dot grid */}
        <div className="flex flex-wrap gap-1.5">
          {providerStatus.map(p => (
            <div
              key={p.name}
              title={`${p.name} — ${p.configured ? 'active' : 'no key'}`}
              className={`w-2 h-2 rounded-full transition-all ${p.configured ? 'opacity-100' : 'opacity-20 bg-[#2a2a4a]'}`}
              style={p.configured ? { backgroundColor: PROVIDER_COLORS[p.name] ?? '#fff', boxShadow: `0 0 6px ${PROVIDER_COLORS[p.name] ?? '#fff'}66` } : {}}
            />
          ))}
          {providerStatus.length === 0 && Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="w-2 h-2 rounded-full bg-[#1a1a2e]" />
          ))}
        </div>
        {lastProvider && (
          <p className="text-[9px] font-mono text-[#3a3a5a] mt-2 truncate">
            Last: <span style={{ color: PROVIDER_COLORS[lastProvider] }}>{lastProvider}</span>
          </p>
        )}
      </div>

      {/* New chat */}
      <div className="px-3 mb-3">
        <button
          onClick={createChat}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#00ffe022] bg-[#00ffe008] hover:bg-[#00ffe014] hover:border-[#00ffe044] transition-all text-sm text-[#c8c8d8] hover:text-[#e8e8f0] group"
        >
          <Plus size={14} className="text-[#00ffe0] group-hover:rotate-90 transition-transform duration-300" />
          <span style={{ fontFamily: "'IBM Plex Sans', system-ui, sans-serif" }}>New conversation</span>
        </button>
      </div>

      {/* Divider */}
      <div className="mx-3 border-t border-[#1a1a2e] mb-3" />

      {/* History */}
      <div className="flex-1 overflow-y-auto px-3 space-y-0.5 min-h-0">
        <p className="text-[9px] font-mono text-[#2a2a4a] uppercase tracking-widest mb-2 px-1">History</p>
        {chats.length === 0
          ? <p className="text-xs text-[#2a2a4a] text-center py-8 font-mono">No conversations yet</p>
          : chats.map(chat => (
            <button
              key={chat.id}
              onClick={() => { setActiveChatId(chat.id); setMobileSidebar(false) }}
              className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-xs transition-all group ${
                activeChatId === chat.id
                  ? 'bg-[#0f0f1a] border border-[#1a1a2e] text-[#c8c8d8]'
                  : 'border border-transparent text-[#3a3a5a] hover:text-[#c8c8d8] hover:bg-[#0f0f1a]'
              }`}
            >
              <MessageSquare size={11} className="flex-shrink-0 opacity-50" />
              <span className="truncate flex-1">{chat.title}</span>
              <button
                onClick={e => deleteChat(chat.id, e)}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-red-400 transition-all flex-shrink-0"
              >
                <Trash2 size={10} />
              </button>
            </button>
          ))
        }
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-[#1a1a2e]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap size={10} className="text-[#00ffe0]" />
            <span className="text-[9px] font-mono text-[#2a2a4a] uppercase tracking-wider">Pollinations fallback always on</span>
          </div>
          <div className="flex gap-1.5">
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg text-[#2a2a4a] hover:text-[#c8c8d8] hover:bg-[#1a1a2e] transition-all">
              <Github size={12} />
            </a>
            <button className="p-1.5 rounded-lg text-[#2a2a4a] hover:text-[#c8c8d8] hover:bg-[#1a1a2e] transition-all">
              <Settings size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen bg-void grid-bg overflow-hidden">

      {/* Desktop sidebar */}
      <div className={`hidden lg:flex flex-col flex-shrink-0 glass border-r border-[#1a1a2e] transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden border-0'}`}>
        <Sidebar />
      </div>

      {/* Mobile sidebar */}
      {mobileSidebar && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileSidebar(false)} />
          <div className="relative z-10 w-72 h-full glass border-r border-[#1a1a2e] flex flex-col">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">

        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-[#1a1a2e] glass flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => { setSidebarOpen(p => !p); setMobileSidebar(p => !p) }}
              className="p-2 rounded-xl text-[#3a3a5a] hover:text-[#c8c8d8] hover:bg-[#0f0f1a] transition-all"
            >
              {(sidebarOpen || mobileSidebar) ? <ChevronLeft size={15} /> : <Menu size={15} />}
            </button>
            <div className="lg:hidden">
              <span className="text-sm font-display font-extrabold tracking-widest uppercase text-[#e8e8f0]"
                    style={{ fontFamily: "'Syne', system-ui, sans-serif" }}>
                TALONS<span className="text-[#00ffe0]"> AI</span>
              </span>
            </div>
            {activeChat && (
              <span className="hidden lg:block text-xs text-[#3a3a5a] truncate max-w-[240px] font-mono">
                / {activeChat.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Engine count badge */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#1a1a2e] bg-[#0f0f1a]">
              <LayoutGrid size={11} className="text-[#00ffe0]" />
              <span className="text-[10px] font-mono text-[#00ffe0]">{activeCount || '?'} engines</span>
            </div>
            {loading && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#00ffe022] bg-[#00ffe008]">
                <span className="dot-1 w-1.5 h-1.5 rounded-full bg-[#00ffe0]" />
                <span className="text-[10px] font-mono text-[#00ffe0]">Querying…</span>
              </div>
            )}
          </div>
        </header>

        {/* Messages */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-3xl mx-auto space-y-6">

            {msgs.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[52vh] text-center space-y-10">
                {/* Hero */}
                <div className="space-y-4">
                  <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl border border-[#00ffe033] bg-[#00ffe008] neon-glow">
                    <Zap size={28} className="text-[#00ffe0]" />
                    <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#00ffe0] border-2 border-void animate-pulse" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-display font-extrabold tracking-widest uppercase text-[#e8e8f0]"
                        style={{ fontFamily: "'Syne', system-ui, sans-serif" }}>
                      TALONS<span className="text-[#00ffe0] neon-text"> AI</span>
                      <span className="blink text-[#00ffe0]">_</span>
                    </h2>
                    <p className="text-xs text-[#3a3a5a] font-mono mt-1 tracking-wider">
                      9 FREE ENGINES · AUTO FALLBACK · ALWAYS ONLINE
                    </p>
                  </div>
                  {/* Provider dots legend */}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {['groq','gemini','mistral','openrouter','cohere','together','cloudflare','huggingface','pollinations'].map(p => (
                      <div key={p} className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: PROVIDER_COLORS[p], boxShadow: `0 0 5px ${PROVIDER_COLORS[p]}88` }} />
                        <span className="text-[9px] font-mono text-[#2a2a4a] uppercase">{p}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick prompts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                  {QUICK_PROMPTS.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(p.text)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[#1a1a2e] bg-[#0f0f1a] hover:border-[#00ffe022] hover:bg-[#00ffe008] transition-all group text-left"
                    >
                      <span className="text-base leading-none">{p.icon}</span>
                      <span className="text-[11px] text-[#3a3a5a] group-hover:text-[#c8c8d8] transition-colors font-mono">{p.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {msgs.map((msg, i) => (
              <MessageBubble key={msg.id} message={msg} isLatest={i === msgs.length - 1} />
            ))}
            <div ref={bottomRef} />
          </div>
        </main>

        {/* Input */}
        <div className="flex-shrink-0 px-4 py-4 border-t border-[#1a1a2e] glass">
          <div className="max-w-3xl mx-auto">
            <ChatInput onSend={handleSend} isLoading={loading} />
          </div>
          <p className="text-center text-[9px] font-mono text-[#2a2a4a] mt-3 tracking-widest uppercase">
            TALONS AI · 9 free providers · automatic fallback · no data stored server-side
          </p>
        </div>
      </div>
    </div>
  )
}
