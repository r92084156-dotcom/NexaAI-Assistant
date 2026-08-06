'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export function useTts() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string | null>(null)
  const [speaking, setSpeaking] = useState(false)

  const cleanup = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    setSpeaking(false)
    cleanup()
  }, [cleanup])

  const speak = useCallback(
    async (text: string) => {
      if (!text.trim()) return
      stop()
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        })
        if (!res.ok) {
          setSpeaking(false)
          return
        }
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        urlRef.current = url

        const audio = audioRef.current ?? new Audio()
        audioRef.current = audio
        audio.src = url
        audio.onended = () => {
          setSpeaking(false)
          cleanup()
        }
        audio.onerror = () => {
          setSpeaking(false)
          cleanup()
        }
        setSpeaking(true)
        await audio.play()
      } catch {
        setSpeaking(false)
        cleanup()
      }
    },
    [cleanup, stop],
  )

  useEffect(() => () => cleanup(), [cleanup])

  return { speak, stop, speaking }
}
