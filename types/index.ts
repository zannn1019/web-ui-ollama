export interface Message {
  id: string
  content: string
  role: 'user' | 'assistant'
  timestamp: Date
  isStreaming?: boolean
  isEditing?: boolean
  isBookmarked?: boolean
  reactions?: string[]
  model?: string
}

export interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
  model: string
  tags: string[]
  isArchived: boolean
  shareId?: string
}

export interface OllamaModel {
  name: string
  size: number
  digest: string
  modified_at: string
}

export interface ChatSettings {
  model: string
  temperature: number
  maxTokens: number
  systemPrompt: string
}

export interface Theme {
  mode: 'light' | 'dark'
  primaryColor: string
}

export interface ExportOptions {
  format: 'json' | 'markdown' | 'pdf'
  includeTimestamps: boolean
  includeSystemMessages: boolean
}

export interface SearchResult {
  conversationId: string
  messageId: string
  content: string
  timestamp: Date
  snippet: string
}