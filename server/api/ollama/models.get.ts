export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const ollamaUrl = config.public.ollamaApiUrl

  try {
    const response = await fetch(`${ollamaUrl}/api/tags`)
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Ollama models API error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch models from Ollama'
    })
  }
})