<template>
  <div class="h-screen flex bg-gray-50 dark:bg-gray-900">
    <!-- Sidebar -->
    <div class="w-64 flex-shrink-0">
      <ChatSidebar />
    </div>

    <!-- Main Chat Area -->
    <div class="flex-1 flex flex-col">
      <!-- Header -->
      <header class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-xl font-semibold text-gray-900 dark:text-gray-100">
              {{ currentConversation?.title || 'Ollama Chat' }}
            </h1>
            <p v-if="currentConversation" class="text-sm text-gray-500 dark:text-gray-400">
              {{ currentConversation.messages.length }} messages • {{ currentConversation.model }}
            </p>
          </div>

          <div class="flex items-center gap-4">
            <!-- Export Menu -->
            <Menu as="div" class="relative" v-if="currentConversation">
              <MenuButton class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <ArrowDownTrayIcon class="w-5 h-5" />
              </MenuButton>
              <MenuItems class="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-md shadow-lg z-10">
                <MenuItem v-slot="{ active }">
                  <button
                    @click="exportAs('json')"
                    class="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Export as JSON
                  </button>
                </MenuItem>
                <MenuItem v-slot="{ active }">
                  <button
                    @click="exportAs('markdown')"
                    class="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Export as Markdown
                  </button>
                </MenuItem>
                <MenuItem v-slot="{ active }">
                  <button
                    @click="exportAs('pdf')"
                    class="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Export as PDF
                  </button>
                </MenuItem>
              </MenuItems>
            </Menu>
          </div>
        </div>
      </header>

      <!-- Messages Area -->
      <div class="flex-1 overflow-y-auto" ref="messagesContainer">
        <div v-if="!currentConversation || currentConversation.messages.length === 0" 
             class="h-full flex items-center justify-center">
          <div class="text-center">
            <ChatBubbleLeftIcon class="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 class="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Start a new conversation
            </h2>
            <p class="text-gray-500 dark:text-gray-400 mb-6">
              Choose a model and send a message to get started
            </p>
          </div>
        </div>

        <div v-else>
          <ChatMessage 
            v-for="message in currentConversation.messages" 
            :key="message.id"
            :message="message"
          />
        </div>

        <!-- Scroll to bottom marker -->
        <div ref="bottomMarker"></div>
      </div>

      <!-- Input Area -->
      <ChatInput />
    </div>

    <!-- Loading Overlay -->
    <div v-if="chatStore.isLoading" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 p-6 rounded-lg">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
        <p class="mt-2 text-gray-700 dark:text-gray-300">Loading...</p>
      </div>
    </div>

    <!-- Error Toast -->
    <div v-if="chatStore.error" class="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-lg shadow-lg z-50 animate-slide-up">
      <div class="flex items-center gap-2">
        <ExclamationCircleIcon class="w-5 h-5" />
        <span>{{ chatStore.error }}</span>
        <button @click="chatStore.error = null" class="ml-2">
          <XMarkIcon class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/vue'
import {
  ChatBubbleLeftIcon,
  ArrowDownTrayIcon,
  ExclamationCircleIcon,
  XMarkIcon
} from '@heroicons/vue/24/outline'
import type { ExportOptions } from '~/types'

const chatStore = useChatStore()
const themeStore = useThemeStore()
const { fetchModels } = useOllama()
const { exportConversation } = useExport()
const { registerShortcuts, unregisterShortcuts } = useKeyboardShortcuts()

const messagesContainer = ref<HTMLElement>()
const bottomMarker = ref<HTMLElement>()

const currentConversation = computed(() => chatStore.currentConversation)

const scrollToBottom = () => {
  nextTick(() => {
    bottomMarker.value?.scrollIntoView({ behavior: 'smooth' })
  })
}

const exportAs = async (format: 'json' | 'markdown' | 'pdf') => {
  if (!currentConversation.value) return
  
  const options: ExportOptions = {
    format,
    includeTimestamps: true,
    includeSystemMessages: false
  }
  
  await exportConversation(currentConversation.value, options)
}

// Watch for new messages and scroll to bottom
watch(() => currentConversation.value?.messages.length, () => {
  scrollToBottom()
})

// Watch for streaming state changes
watch(() => chatStore.isStreaming, (isStreaming) => {
  if (!isStreaming) {
    scrollToBottom()
  }
})

onMounted(async () => {
  // Load stored data
  chatStore.loadFromLocalStorage()
  themeStore.loadTheme()
  
  // Register keyboard shortcuts
  registerShortcuts()
  
  // Fetch available models
  await fetchModels()
  
  // Create initial conversation if none exists
  if (chatStore.conversations.length === 0) {
    chatStore.createConversation()
  } else if (!chatStore.currentConversationId && chatStore.conversations.length > 0) {
    chatStore.selectConversation(chatStore.conversations[0].id)
  }
})

onUnmounted(() => {
  unregisterShortcuts()
})

// Set page title
useHead({
  title: 'Ollama Chat - AI Assistant',
  meta: [
    { name: 'description', content: 'ChatGPT-like interface for Ollama AI models' }
  ]
})
</script>