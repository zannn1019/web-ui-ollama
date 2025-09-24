export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const ollamaUrl = config.public.ollamaApiUrl
  
  const body = await readBody(event)
  
  try {
    const response = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: body.model || 'llama2',
        messages: body.messages || [],
        stream: body.stream || false,
        options: body.options || {}
      })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    // For streaming responses, we need to pipe the response through
    if (body.stream) {
      setHeader(event, 'Content-Type', 'text/plain')
      setHeader(event, 'Transfer-Encoding', 'chunked')
      return response.body
    } else {
      const data = await response.json()
      return data
    }
  } catch (error) {
    console.error('Ollama chat API error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to communicate with Ollama'
    })
  }
})