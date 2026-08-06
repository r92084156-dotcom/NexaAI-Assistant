'use client'

import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { Mic, MicOff, Send, Square, Volume2, VolumeX } from 'lucide-react'
import { NexaOrb, type NexaState } from '@/components/nexa-orb'
import { NexaTranscript } from '@/components/nexa-transcript'
import { useSpeechRecognition } from '@/hooks/use-speech-recognition'
import { useTts } from '@/hooks/use-tts'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

function messageText(message: UIMessage) {
  return message.parts
    .filter((p) => p.type === 'text')
    .map((p) => (p as { text: string }).text)
    .join('')
}

export function NexaAssistant() {
  const [input, setInput] = useState('')
  const [voiceReply, setVoiceReply] = useState(true)
  const { speak, stop: stopSpeaking, speaking } = useTts()

  const { messages, sendMessage, status, stop, error } = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
    onFinish: ({ message }) => {
      if (voiceReply && message.role === 'assistant') {
        const text = messageText(message)
        if (text) speak(text)
      }
    },
  })

  const submitText = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || status === 'streaming' || status === 'submitted') return
      stopSpeaking()
      sendMessage({ text: trimmed })
    },
    [sendMessage, status, stopSpeaking],
  )

  const { supported, listening, interim, start, stop: stopListening } = useSpeechRecognition({
    onFinalResult: submitText,
  })

  const thinking = status === 'submitted' || status === 'streaming'

  const state: NexaState = useMemo(() => {
    if (listening) return 'listening'
    if (thinking) return 'thinking'
    if (speaking) return 'speaking'
    return 'idle'
  }, [listening, thinking, speaking])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    submitText(input)
    setInput('')
  }

  const toggleMic = () => {
    if (listening) {
      stopListening()
    } else {
      stopSpeaking()
      start()
    }
  }

  return (
    <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-2xl flex-col px-4 py-5">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="size-2 rounded-full bg-primary shadow-[0_0_10px_2px_oklch(0.78_0.15_200)]" />
          <div className="leading-none">
            <h1 className="font-mono text-sm font-semibold uppercase tracking-[0.4em] text-foreground">
              Nexa
            </h1>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Voice Intelligence
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (speaking) stopSpeaking()
            setVoiceReply((v) => !v)
          }}
          className="gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
        >
          {voiceReply ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
          Voice {voiceReply ? 'On' : 'Off'}
        </Button>
      </header>

      {/* Orb */}
      <div className="flex shrink-0 items-center justify-center py-6">
        <NexaOrb state={state} />
      </div>

      {/* Transcript */}
      <div className="min-h-0 flex-1 rounded-2xl border border-border bg-card/40 p-3 backdrop-blur-sm">
        <NexaTranscript messages={messages} thinking={thinking && !speaking} interim={interim} />
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          Nexa could not respond. This usually means the OpenAI account has no remaining credits —
          add billing at platform.openai.com, then try again.
        </p>
      )}

      {/* Controls */}
      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
        <Button
          type="button"
          size="icon"
          onClick={toggleMic}
          disabled={!supported}
          title={supported ? 'Toggle voice input' : 'Voice input not supported in this browser'}
          className={cn(
            'size-11 shrink-0 rounded-full transition-colors',
            listening
              ? 'bg-primary text-primary-foreground hover:bg-primary/90'
              : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
          )}
        >
          {supported ? (
            listening ? (
              <Mic className="size-5" />
            ) : (
              <Mic className="size-5" />
            )
          ) : (
            <MicOff className="size-5" />
          )}
        </Button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && (e as any).keyCode !== 229) {
              handleSubmit(e)
            }
          }}
          placeholder={listening ? 'Listening…' : 'Type or speak to Nexa'}
          className="h-11 flex-1 rounded-full border border-input bg-input/40 px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/60 focus:ring-1 focus:ring-primary/40"
        />

        {thinking || speaking ? (
          <Button
            type="button"
            size="icon"
            onClick={() => {
              stop()
              stopSpeaking()
            }}
            className="size-11 shrink-0 rounded-full bg-destructive text-white hover:bg-destructive/90"
            title="Stop"
          >
            <Square className="size-4" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim()}
            className="size-11 shrink-0 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
            title="Send"
          >
            <Send className="size-5" />
          </Button>
        )}
      </form>
    </div>
  )
}
