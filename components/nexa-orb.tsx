'use client'

import { cn } from '@/lib/utils'

export type NexaState = 'idle' | 'listening' | 'thinking' | 'speaking'

const STATE_LABEL: Record<NexaState, string> = {
  idle: 'Standing by',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
}

export function NexaOrb({ state }: { state: NexaState }) {
  const active = state !== 'idle'

  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Expanding pulse rings */}
      {(state === 'listening' || state === 'speaking') && (
        <>
          <span className="nexa-pulse-ring absolute size-40 rounded-full border border-primary/40" />
          <span
            className="nexa-pulse-ring absolute size-40 rounded-full border border-primary/30"
            style={{ animationDelay: '1.1s' }}
          />
        </>
      )}

      {/* Rotating HUD rings */}
      <div className="relative flex size-52 items-center justify-center sm:size-56">
        <div
          className={cn(
            'absolute inset-0 rounded-full border border-dashed border-primary/25',
            'nexa-spin-slow',
          )}
        />
        <div
          className={cn(
            'absolute inset-4 rounded-full border border-primary/15',
            'nexa-spin-reverse',
          )}
        />

        {/* Core orb */}
        <div
          className={cn(
            'nexa-float relative flex size-36 items-center justify-center rounded-full sm:size-40',
            'transition-all duration-500',
          )}
          style={{
            background:
              'radial-gradient(circle at 35% 30%, oklch(0.9 0.12 200 / 0.95), oklch(0.55 0.16 220 / 0.85) 45%, oklch(0.28 0.08 250 / 0.9) 100%)',
            boxShadow: active
              ? '0 0 60px 6px oklch(0.72 0.15 200 / 0.55), inset 0 0 40px oklch(0.95 0.1 200 / 0.4)'
              : '0 0 30px 2px oklch(0.6 0.12 220 / 0.3), inset 0 0 30px oklch(0.9 0.08 210 / 0.25)',
          }}
        >
          {/* inner glossy highlight */}
          <div
            className="absolute left-1/2 top-6 h-10 w-16 -translate-x-1/2 rounded-full blur-md"
            style={{ background: 'oklch(1 0 0 / 0.4)' }}
            aria-hidden
          />

          {/* Thinking = orbiting dot */}
          {state === 'thinking' && (
            <div className="nexa-spin-slow absolute inset-0" style={{ animationDuration: '2.4s' }}>
              <span className="absolute left-1/2 top-1 size-2.5 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_10px_2px_oklch(0.8_0.15_200)]" />
            </div>
          )}

          {/* Speaking = mini waveform */}
          {state === 'speaking' && (
            <div className="flex items-end gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-primary-foreground/90"
                  style={{
                    height: 10 + ((i % 3) + 1) * 8,
                    animation: 'nexa-flicker 0.6s ease-in-out infinite',
                    animationDelay: `${i * 0.09}s`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Listening = concentric dot */}
          {state === 'listening' && (
            <span className="size-4 rounded-full bg-primary-foreground/90 shadow-[0_0_14px_4px_oklch(0.9_0.1_200)]" />
          )}
        </div>
      </div>

      <p
        className={cn(
          'mt-6 font-mono text-xs uppercase tracking-[0.35em]',
          active ? 'text-primary' : 'text-muted-foreground',
        )}
      >
        {STATE_LABEL[state]}
      </p>
    </div>
  )
}
