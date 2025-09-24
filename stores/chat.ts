import { defineStore } from 'pinia'
import type { Conversation, Message, OllamaModel, ChatSettings } from '~/types'
import { v4 as uuidv4 } from 'uuid'

export const useChatStore = defineStore('chat', () => {
  const conversations = ref<Conversation[]>([])
  const currentConversationId = ref<string | null>(null)
  const availableModels = ref<OllamaModel[]>([])
  const isLoading = ref(false)
  const isStreaming = ref(false)
  const error = ref<string | null>(null)
  
  const settings = ref<ChatSettings>({
    model: 'llama2',
    temperature: 0.7,
    maxTokens: 2048,
    systemPrompt: 'You are a helpful AI assistant.'
  })

  // Computed properties
  const currentConversation = computed(() => 
    conversations.value.find(c => c.id === currentConversationId.value)
  )

  const sortedConversations = computed(() => 
    conversations.value
      .filter(c => !c.isArchived)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  )

  // Actions
  const createConversation = (title?: string, model?: string): string => {
    const conversation: Conversation = {
      id: uuidv4(),
      title: title || 'New Chat',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      model: model || settings.value.model,
      tags: [],
      isArchived: false
    }
    
    conversations.value.unshift(conversation)
    currentConversationId.value = conversation.id
    saveToLocalStorage()
    
    return conversation.id
  }

  const selectConversation = (id: string) => {
    currentConversationId.value = id
  }

  const updateConversationTitle = (id: string, title: string) => {
    const conversation = conversations.value.find(c => c.id === id)
    if (conversation) {
      conversation.title = title
      conversation.updatedAt = new Date()
      saveToLocalStorage()
    }
  }

  const deleteConversation = (id: string) => {
    const index = conversations.value.findIndex(c => c.id === id)
    if (index !== -1) {
      conversations.value.splice(index, 1)
      if (currentConversationId.value === id) {
        currentConversationId.value = conversations.value[0]?.id || null
      }
      saveToLocalStorage()
    }
  }

  const addMessage = (content: string, role: 'user' | 'assistant', conversationId?: string) => {
    const targetId = conversationId || currentConversationId.value
    if (!targetId) return

    const conversation = conversations.value.find(c => c.id === targetId)
    if (!conversation) return

    const message: Message = {
      id: uuidv4(),
      content,
      role,
      timestamp: new Date()
    }

    conversation.messages.push(message)
    conversation.updatedAt = new Date()
    
    // Auto-generate title from first message
    if (conversation.messages.length === 1 && role === 'user') {
      conversation.title = content.slice(0, 50) + (content.length > 50 ? '...' : '')
    }
    
    saveToLocalStorage()
    return message.id
  }

  const updateMessage = (messageId: string, content: string, conversationId?: string) => {
    const targetId = conversationId || currentConversationId.value
    if (!targetId) return

    const conversation = conversations.value.find(c => c.id === targetId)
    if (!conversation) return

    const message = conversation.messages.find(m => m.id === messageId)
    if (message) {
      message.content = content
      message.timestamp = new Date()
      conversation.updatedAt = new Date()
      saveToLocalStorage()
    }
  }

  const deleteMessage = (messageId: string, conversationId?: string) => {
    const targetId = conversationId || currentConversationId.value
    if (!targetId) return

    const conversation = conversations.value.find(c => c.id === targetId)
    if (!conversation) return

    const index = conversation.messages.findIndex(m => m.id === messageId)
    if (index !== -1) {
      conversation.messages.splice(index, 1)
      conversation.updatedAt = new Date()
      saveToLocalStorage()
    }
  }

  const toggleMessageBookmark = (messageId: string, conversationId?: string) => {
    const targetId = conversationId || currentConversationId.value
    if (!targetId) return

    const conversation = conversations.value.find(c => c.id === targetId)
    if (!conversation) return

    const message = conversation.messages.find(m => m.id === messageId)
    if (message) {
      message.isBookmarked = !message.isBookmarked
      saveToLocalStorage()
    }
  }

  const searchConversations = (query: string) => {
    if (!query.trim()) return []
    
    const results: Array<{
      conversationId: string
      messageId: string
      content: string
      timestamp: Date
      snippet: string
    }> = []

    conversations.value.forEach(conversation => {
      conversation.messages.forEach(message => {
        if (message.content.toLowerCase().includes(query.toLowerCase())) {
          const index = message.content.toLowerCase().indexOf(query.toLowerCase())
          const start = Math.max(0, index - 50)
          const end = Math.min(message.content.length, index + query.length + 50)
          const snippet = message.content.slice(start, end)

          results.push({
            conversationId: conversation.id,
            messageId: message.id,
            content: message.content,
            timestamp: message.timestamp,
            snippet: start > 0 ? '...' + snippet : snippet + (end < message.content.length ? '...' : '')
          })
        }
      })
    })

    return results.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }

  const loadFromLocalStorage = () => {
    if (typeof window === 'undefined') return
    
    try {
      const stored = localStorage.getItem('ollama-chat-conversations')
      if (stored) {
        const data = JSON.parse(stored)
        conversations.value = data.conversations.map((c: any) => ({
          ...c,
          createdAt: new Date(c.createdAt),
          updatedAt: new Date(c.updatedAt),
          messages: c.messages.map((m: any) => ({
            ...m,
            timestamp: new Date(m.timestamp)
          }))
        }))
        currentConversationId.value = data.currentConversationId
      }
      
      const storedSettings = localStorage.getItem('ollama-chat-settings')
      if (storedSettings) {
        settings.value = { ...settings.value, ...JSON.parse(storedSettings) }
      }
    } catch (error) {
      console.error('Failed to load from localStorage:', error)
    }
  }

  const saveToLocalStorage = () => {
    if (typeof window === 'undefined') return
    
    try {
      localStorage.setItem('ollama-chat-conversations', JSON.stringify({
        conversations: conversations.value,
        currentConversationId: currentConversationId.value
      }))
      
      localStorage.setItem('ollama-chat-settings', JSON.stringify(settings.value))
    } catch (error) {
      console.error('Failed to save to localStorage:', error)
    }
  }

  const clearAllData = () => {
    conversations.value = []
    currentConversationId.value = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ollama-chat-conversations')
    }
  }

  return {
    // State
    conversations,
    currentConversationId,
    availableModels,
    isLoading,
    isStreaming,
    error,
    settings,
    
    // Computed
    currentConversation,
    sortedConversations,
    
    // Actions
    createConversation,
    selectConversation,
    updateConversationTitle,
    deleteConversation,
    addMessage,
    updateMessage,
    deleteMessage,
    toggleMessageBookmark,
    searchConversations,
    loadFromLocalStorage,
    saveToLocalStorage,
    clearAllData
  }
})