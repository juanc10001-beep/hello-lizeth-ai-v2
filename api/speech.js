export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return response.status(405).json({ error: 'Method not allowed' })
  }

  if (!process.env.OPENAI_API_KEY) {
    return response.status(501).json({ error: 'OpenAI voice is not configured yet.' })
  }

  try {
    const { text } = request.body || {}

    if (!text || typeof text !== 'string') {
      return response.status(400).json({ error: 'Text is required.' })
    }

    const speechResponse = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini-tts',
        voice: 'coral',
        input: text.slice(0, 900),
        instructions:
          'Speak slowly and warmly, like a friendly Latina teacher helping a young beginner learn English. Use a gentle neutral accent, clear pronunciation, and encouraging intonation.',
        response_format: 'mp3',
      }),
    })

    if (!speechResponse.ok) {
      const errorText = await speechResponse.text()
      return response.status(speechResponse.status).json({ error: errorText })
    }

    const audioBuffer = Buffer.from(await speechResponse.arrayBuffer())
    response.setHeader('Content-Type', 'audio/mpeg')
    response.setHeader('Cache-Control', 'public, max-age=86400')
    return response.status(200).send(audioBuffer)
  } catch (error) {
    return response.status(500).json({ error: error.message })
  }
}
