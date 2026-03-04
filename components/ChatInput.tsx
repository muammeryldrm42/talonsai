'use client'

import { useState, useRef, KeyboardEvent } from 'react'
import { Send, ImageIcon, Mic } from 'lucide-react'

interface ChatInputProps {
  onSend: (msg: string) => void
  isLoading: boolean
}

export default function ChatInput({ onSend, isLoading }: ChatInputProps) {
  const [value, setValue] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)
  const isImg = value.trimStart().toLowerCase().startsWith('/image')

  const send = () => {
    const t = value.trim()
    if (!t || isLoading) return
    onSend(t)
    setValue('')
    if (taRef.current) taRef.current.style.height = 'auto'
  }

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const onInput = () => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`
  }

  return (
    <div className="relative">
      {isImg && (
        <div className="flex items-center gap-1.5 mb-2 px-1">
          <ImageIcon size={11} className="text-[#00ffe0]" />
          <span className="text-[10px] font-mono text-[#00ffe0] tracking-widest uppercase">Image Generation Mode</span>
        </div>
      )}
      <div className={`flex items-end gap-3 p-3 rounded-2xl glass border transition-all duration-300 ${
        isImg
          ? 'border-[#00ffe033] shadow-[0_0_24px_#00ffe011]'
          : 'border-[#1a1a2e] hover:border-[#2a2a4a] focus-within:border-[#00ffe033] focus-within:shadow-[0_0_24px_#00ffe011]'
      }`}>
        <textarea
          ref={taRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={onKey}
          onInput={onInput}
          disabled={isLoading}
          placeholder={isLoading ? 'Querying AI engines...' : 'Ask anything — or /image [prompt] to generate art'}
          rows={1}
          className={`flex-1 resize-none bg-transparent outline-none text-sm leading-relaxed placeholder:text-[#2a2a4a] disabled:opacity-50 min-h-[24px] max-h-[160px] font-body ${isImg ? 'text-[#00ffe0]' : 'text-[#c8c8d8]'}`}
          style={{ fontFamily: "'IBM Plex Sans', system-ui, sans-serif" }}
        />
        <div className="flex items-center gap-2 flex-shrink-0 mb-0.5">
          <button type="button" className="p-1.5 rounded-lg text-[#2a2a4a] hover:text-[#6b6b8a] transition-colors" title="Voice (coming soon)">
            <Mic size={14} />
          </button>
          <button
            type="button"
            onClick={send}
            disabled={!value.trim() || isLoading}
            className={`flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed ${
              value.trim() && !isLoading
                ? 'bg-[#00ffe0] text-[#030308] shadow-[0_0_20px_#00ffe044] hover:shadow-[0_0_32px_#00ffe066]'
                : 'bg-[#1a1a2e] text-[#3a3a5a]'
            }`}
          >
            {isLoading
              ? <span className="flex gap-0.5"><span className="dot-1 w-1 h-1 rounded-full bg-current"/><span className="dot-2 w-1 h-1 rounded-full bg-current"/><span className="dot-3 w-1 h-1 rounded-full bg-current"/></span>
              : <Send size={13} className="translate-x-px" />
            }
          </button>
        </div>
      </div>
      <div className="flex justify-between mt-1.5 px-1">
        <span className="text-[10px] font-mono text-[#2a2a4a]">
          {isImg ? '/image [description] · Enter to generate' : 'Enter to send · Shift+Enter newline'}
        </span>
        {value.length > 0 && <span className="text-[10px] font-mono text-[#2a2a4a]">{value.length}</span>}
      </div>
    </div>
  )
}
