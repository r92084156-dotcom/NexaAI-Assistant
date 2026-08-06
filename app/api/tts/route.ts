export const maxDuration = 30

// "Rachel" — a clear, natural default ElevenLabs voice.
const DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM'

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY
  if (!key) {
    return Response.json({ error: 'Text-to-speech is not configured.' }, { status: 501 })
  }

  const { text, voiceId } = (await req.json()) as { text?: string; voiceId?: string }
  if (!text || !text.trim()) {
    return Response.json({ error: 'No text provided.' }, { status: 400 })
  }

  const id = voiceId || DEFAULT_VOICE_ID

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${id}/stream?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': key,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: text.slice(0, 2500),
        model_id: 'eleven_turbo_v2_5',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.15,
          use_speaker_boost: true,
        },
      }),
    },
  )

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '')
    return Response.json(
      { error: 'Voice synthesis failed.', detail: detail.slice(0, 300) },
      { status: 502 },
    )
  }

  return new Response(res.body, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'no-store',
    },
  })
}
