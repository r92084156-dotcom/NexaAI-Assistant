'use client'

import { useEffect, useRef } from 'react'
import type { UIMessage } from 'ai'
import { cn } from '@/lib/utils'
import { Search } from 'lucide-react'

function messageText(message: UIMessage) {
  return message.parts
    .filter((p) => p.type === 'text')
    .map((p) => (p as { text: string }).text)
    .join('')
}

function usedSearch(message: UIMessage) {
  return message.parts.some((p) => p.type === 'tool-webSearch')
}

export function NexaTranscript({
  messages,
  thinking,
  interim,
}: {
  messages: UIMessage[]
  thinking: boolean
  interim: string
}) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, thinking, interim])

  return (
    <div className="nexa-scrollbar flex h-full flex-col gap-4 overflow-y-auto px-1 py-2">
      {messages.length === 0 && !interim && (
        <p className="mt-6 text-center font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
          Transcript empty — say hello
        </p>
      )}

      {messages.map((message) => {
        const isUser = message.role === 'user'
        const text = messageText(message)
        if (!text) return null
        return (
          <div key={message.id} className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
            <div
              className={cn(
                'max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed',
                isUser
                  ? 'bg-secondary text-secondary-foreground'
                  : 'border border-primary/20 bg-card text-card-foreground',
              )}
            >
              {!isUser && usedSearch(message) && (
                <span className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-primary">
                  <Search className="size-3" />
                  Searched the web
                </span>
              )}
              <p className="text-pretty">{text}</p>
            </div>
          </div>
        )
      })}

      {interim && (
        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-xl border border-dashed border-primary/30 px-4 py-2.5 text-sm italic text-muted-foreground">
            {interim}
          </div>
        </div>
      )}

      {thinking && (
        <div className="flex justify-start">
          <div className="flex items-center gap-1.5 rounded-xl border border-primary/20 bg-card px-4 py-3">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-1.5 rounded-full bg-primary"
                style={{
                  animation: 'nexa-flicker 1s ease-in-out infinite',
                  animationDelay: `${i * 0.2}s`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  )
}
